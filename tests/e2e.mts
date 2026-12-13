/**
 * End-to-end API test against a running dev server and a throwaway database.
 *   pnpm dev:e2e     (terminal 1)
 *   pnpm test:e2e    (terminal 2)
 * Both run on the "<db>_e2e" database derived from MONGODB_URI, which is DROPPED first.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { MongoClient } from "mongodb";
import { e2eUri } from "../lib/mongo-uri.ts";
import { totpAt } from "../lib/totp.ts";
import { addDays, toLocal, weekday } from "../lib/time.ts";

const BASE = process.env.E2E_BASE_URL ?? "http://localhost:3100";
const { MONGODB_URI } = process.env;
if (!MONGODB_URI) throw new Error("MONGODB_URI is required");
// e2eUri() always appends "_e2e", so the drop below can never reach real data.
const uri = e2eUri(MONGODB_URI);

const mongo = await new MongoClient(uri).connect();
await mongo.db().dropDatabase();
// The server may already hold index promises, so recreate the guard indexes it relies on.
execFileSync(process.execPath, ["scripts/seed.mts"], { env: { ...process.env, MONGODB_URI: uri }, stdio: "inherit" });

class Client {
  cookies = new Map<string, string>();
  token = "";
  async req(path: string, body?: unknown, method = body === undefined ? "GET" : "POST") {
    const res = await fetch(`${BASE}/api/${path}`, {
      method,
      headers: {
        origin: BASE,
        ...(body === undefined ? {} : { "content-type": "application/json" }),
        ...(this.token ? { authorization: `Bearer ${this.token}` } : {}),
        cookie: [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; "),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    for (const c of res.headers.getSetCookie()) {
      const [pair] = c.split(";");
      const i = pair!.indexOf("=");
      this.cookies.set(pair!.slice(0, i), pair!.slice(i + 1));
    }
    return { status: res.status, data: (await res.json().catch(() => ({}))) as any }; // eslint-disable-line @typescript-eslint/no-explicit-any
  }
  async ok(path: string, body?: unknown, method?: string) {
    const r = await this.req(path, body, method);
    assert.equal(r.status, 200, `${path}: ${r.status} ${JSON.stringify(r.data)}`);
    return r.data;
  }
}

const step = (name: string) => console.log(`✓ ${name}`);
const guest = new Client();

async function customer(phone: string) {
  const c = new Client();
  const ch = await c.ok("public/captcha");
  const [a, b] = ch.question.split(" + ").map(Number);
  const sent = await c.ok("auth/otp/request", { phone, captcha: { token: ch.token, answer: String(a + b) } });
  c.token = (await c.ok("auth/otp/verify", { phone, code: sent.devCode, name: "Test Client" })).accessToken;
  return c;
}

// ── public catalogue & availability
const shop = await guest.ok("public");
const colour = shop.services.find((s: { deposit: number }) => s.deposit > 0);
const cut = shop.services.find((s: { name: string }) => s.name.startsWith("Haircut"));
let date = addDays(toLocal(new Date()).date, 5);
while (weekday(date) === 5) date = addDays(date, 1);
const slots = (await guest.ok(`public/availability?date=${date}&serviceIds=${cut.id}&stylistId=any`)).slots as number[];
assert.ok(slots.includes(600) && slots.length > 10);
assert.equal((await guest.ok(`public/availability?date=${addDays(date, (5 - weekday(date) + 7) % 7)}&serviceIds=${cut.id}`)).slots.length, 0);
step("catalogue, availability, Friday closed");

// ── no double booking under concurrency
const stylist = shop.stylists[0].id;
const race = await Promise.all(Array.from({ length: 8 }, () => guest.req("public/hold", { date, startMin: 600, serviceIds: [cut.id], stylistId: stylist })));
assert.equal(race.filter((r) => r.status === 200).length, 1, JSON.stringify(race.map((r) => r.status)));
assert.equal(race.filter((r) => r.status === 409).length, 7);
step("8 concurrent holds on one slot → exactly 1 wins");
const held = race.find((r) => r.status === 200)!.data;
await guest.ok("public/hold", { holdId: held.holdId, secret: held.secret }, "DELETE");

// ── OTP + booking with deposit
const client = await customer("01711111111");
const captchaless = await guest.req("auth/otp/request", { phone: "01799999999", captcha: { token: "x", answer: "1" } });
assert.equal(captchaless.status, 400);
const hold = await guest.ok("public/hold", { date, startMin: 900, serviceIds: [colour.id], stylistId: stylist });
const body = { holdId: hold.holdId, secret: hold.secret, notes: "patch test please", idempotencyKey: "e2e-key-0001" };
const booked = await client.ok("me/appointments", body);
assert.equal(booked.status, "pending");
assert.equal((await client.ok("me/appointments", body)).id, booked.id);
assert.equal((await client.ok("me/appointments")).length, 1);
assert.equal((await guest.req("public/hold", { date, startMin: 915, serviceIds: [cut.id], stylistId: stylist })).status, 409);
step("OTP login, CAPTCHA, deposit booking pending, idempotent, slot taken");

// ── admin with mandatory 2FA
const admin = new Client();
const setup = await admin.ok("auth/setup-status");
assert.equal(setup.setupRequired, true, "first boot must expose temporary credentials");
const login = await admin.ok("auth/admin-login", { email: setup.tempEmail, password: setup.tempPassword });
assert.ok(login.enroll.secret);
assert.equal((await admin.req("admin/dashboard")).status, 401);
const code = totpAt(login.enroll.secret, Math.floor(Date.now() / 30_000));
admin.token = (await admin.ok("auth/admin-2fa", { challenge: login.challenge, code })).accessToken;
assert.equal((await new Client().req("auth/admin-2fa", { challenge: login.challenge, code })).status, 401);
assert.equal((await client.req("admin/dashboard")).status, 401);
step("admin 2FA enrolment, code replay refused, customers locked out");

const act = (id: string, b: object) => admin.ok(`admin/appointments/${id}`, b);
const pay = { action: "payment", amount: booked.deposit, method: "bkash", trxId: "TX123", key: "pay-key-0001" };
const confirmed = await act(booked.id, pay);
assert.equal(confirmed.status, "confirmed");
assert.equal((await act(booked.id, pay)).totals.paid, booked.deposit);
step("deposit recorded once → confirmed");

// ── manage link: quote, reschedule, cancel without login
const manage = `manage/${booked.token}`;
assert.equal((await guest.req(`manage/${booked.token.slice(0, -2)}xx`)).status, 404);
assert.equal((await guest.ok(manage)).cancel.refund, booked.deposit);
const moved = await guest.ok(manage, { action: "reschedule", date, startMin: 930 });
assert.equal(moved.reschedule.left, 1);
const brow = shop.services.find((s: { name: string }) => s.name === "Threading");
// The vacated 15:00–15:30 is bookable again; the new time is not.
assert.equal((await guest.req("public/hold", { date, startMin: 900, serviceIds: [brow.id], stylistId: stylist })).status, 200);
assert.equal((await guest.req("public/hold", { date, startMin: 945, serviceIds: [brow.id], stylistId: stylist })).status, 409);
const cancelled = await guest.ok(manage, { action: "cancel", expectedRefund: booked.deposit });
assert.equal(cancelled.totals.refundDue, booked.deposit);
const due = (await admin.ok(`admin/appointments/${booked.id}`)).payments.find((p: { status: string }) => p.status === "due");
assert.equal((await act(booked.id, { action: "refund", paymentId: due.id, method: "cash" })).totals.refunded, booked.deposit);
step("SMS link: overlap reschedule, early cancel refunds deposit, refund settled");

// ── walk-in, block, statuses, invoice, reports
const walkin = await admin.ok("admin/appointments", { phone: "01822222222", name: "Walk In", source: "walkin", serviceIds: [cut.id], stylistId: stylist, date, startMin: 1080, idempotencyKey: "walk-key-01" });
const block = { stylistId: stylist, date, startMin: 1080, endMin: 1140, reason: "Leave" };
assert.equal((await admin.req("admin/blocks", block)).status, 409);
await admin.ok("admin/blocks", { ...block, startMin: 1140, endMin: 1200 });
await act(walkin.id, { action: "adjust", discount: 5000, tip: 1000 });
for (const status of ["checked_in", "in_progress"]) await act(walkin.id, { action: "status", status });
const paid = await act(walkin.id, { action: "payment", amount: cut.price - 4000, method: "cash", key: "pay-key-0002" });
assert.equal(paid.totals.balance, 0);
const done = await act(walkin.id, { action: "status", status: "completed" });
// created, invoice adjustment, checked-in, in-progress, completed
assert.equal(done.history.length, 5);
const report = await admin.ok(`admin/reports`);
assert.equal(report.cash.find((c: { method: string }) => c.method === "cash").net, cut.price - 4000 - booked.deposit);
assert.equal((await admin.ok("admin/clients?q=01822222222"))[0].visits, 1);
step("walk-in, block guard, status history, invoice, cash closing, client record");

// ── salon cancel & override
const next = await admin.ok("admin/appointments", { phone: "01833333333", name: "Late One", source: "phone", serviceIds: [colour.id], stylistId: stylist, date, startMin: 600, idempotencyKey: "walk-key-02" });
await act(next.id, { action: "payment", amount: colour.deposit, method: "cash", key: "pay-key-0003" });
assert.equal((await admin.req(`admin/appointments/${next.id}`, { action: "cancel", by: "salon", reason: "" })).status, 400);
assert.equal((await act(next.id, { action: "cancel", by: "salon", reason: "Stylist ill" })).totals.refundDue, colour.deposit);
step("salon cancellation needs a reason and refunds in full");

// ── roles & permissions
const roles = await admin.ok("admin/roles");
await admin.ok("admin/users", { action: "create", name: "Desk", email: "desk@salon.test", password: "desk-password-1", roleKey: "reception" });
const desk = new Client();
const d = await desk.ok("auth/admin-login", { email: "desk@salon.test", password: "desk-password-1" });
desk.token = (await desk.ok("auth/admin-2fa", { challenge: d.challenge, code: totpAt(d.enroll.secret, Math.floor(Date.now() / 30_000)) })).accessToken;
await desk.ok("admin/appointments");
assert.equal((await desk.req("admin/reports")).status, 403);
assert.equal((await desk.req("admin/users")).status, 403);
assert.equal((await desk.req("admin/providers")).status, 403);
const accounts = (await admin.ok("admin/users")).accounts;
const owner = accounts.find((a: { roleKey: string }) => a.roleKey === "super_admin");
assert.equal((await admin.req("admin/users", { action: "suspend", id: owner.id })).status, 409);
assert.equal((await admin.req(`admin/roles?id=${roles.find((r: { key: string }) => r.key === "super_admin").id}`, undefined, "DELETE")).status, 403);
await admin.ok("admin/users", { action: "logout", id: accounts.find((a: { email: string }) => a.email === "desk@salon.test").id });
assert.equal((await desk.req("admin/appointments")).status, 401);
step("server-side permissions, last Super-Admin kept, force logout immediate");

// ── stylist sign-in: own schedule only, own earnings, no money or edits
const otherStylist = shop.stylists.find((x: { id: string }) => x.id !== stylist);
const theirs = await admin.ok("admin/appointments", { phone: "01844444444", name: "Other Client", source: "walkin", serviceIds: [brow.id], stylistId: otherStylist.id, date, startMin: 720, idempotencyKey: "walk-key-03" });
await admin.ok("admin/users", { action: "create", name: "Farhana Login", email: "stylist@salon.test", password: "stylist-pass-1", roleKey: "stylist", stylistId: stylist });
assert.equal((await admin.req("admin/users", { action: "create", name: "Twin", email: "twin@salon.test", password: "stylist-pass-2", roleKey: "stylist", stylistId: stylist })).status, 409);
const sty = new Client();
const s1 = await sty.ok("auth/admin-login", { email: "stylist@salon.test", password: "stylist-pass-1" });
sty.token = (await sty.ok("auth/admin-2fa", { challenge: s1.challenge, code: totpAt(s1.enroll.secret, Math.floor(Date.now() / 30_000)) })).accessToken;
assert.equal((await sty.ok("admin/me")).stylist.id, stylist);
const mine = await sty.ok(`admin/appointments?from=${date}&to=${date}`);
assert.ok(mine.length > 0 && mine.every((a: { stylistId: string }) => a.stylistId === stylist));
assert.equal((await sty.req("admin/appointments?stylistId=" + otherStylist.id)).data.every((a: { stylistId: string }) => a.stylistId === stylist), true);
assert.equal((await sty.req(`admin/appointments/${theirs.id}`)).status, 404);
assert.equal((await sty.req(`admin/appointments/${theirs.id}`, { action: "status", status: "checked_in" })).status, 404);
assert.equal((await sty.req(`admin/appointments/${walkin.id}`, { action: "cancel", by: "salon", reason: "No thanks" })).status, 403);
assert.equal((await sty.req("admin/appointments", { phone: "01855555555", name: "X Y", source: "walkin", serviceIds: [cut.id], stylistId: stylist, date, startMin: 660, idempotencyKey: "walk-key-04" })).status, 403);
assert.equal((await sty.ok("admin/dashboard")).scoped, true);
assert.equal((await sty.req("admin/blocks", { ...block, stylistId: otherStylist.id, startMin: 780, endMin: 810 })).status, 403);
await sty.ok("admin/blocks", { ...block, startMin: 780, endMin: 810, reason: "Lunch" });
assert.equal((await sty.req("admin/users")).status, 403);
const mineAccount = await sty.ok(`admin/account?from=${date}&to=${date}`);
assert.equal(mineAccount.earnings.visits, 1);
assert.equal(mineAccount.earnings.services, cut.price);
assert.equal((await admin.ok("admin/account")).earnings, null);
assert.equal((await sty.req("admin/account", { currentPassword: "wrong-password", newPassword: "another-pass-123" }, "PUT")).status, 400);
step("stylist account sees only its own bookings, blocks its own time, has an earnings statement");

// ── images: only our own Cloudinary uploads are accepted; uploads need the keys
assert.equal((await admin.req("admin/upload", { kind: "avatar" })).status, 503);
assert.equal((await admin.req("admin/upload", { kind: "passport" })).status, 400);
assert.equal((await sty.req("admin/upload", { kind: "cover" })).status, 403);
const biz = (await admin.ok("admin/settings")).business;
assert.equal((await admin.req("admin/settings", { business: { ...biz, logo: "https://evil.example/x.png" } }, "PUT")).status, 400);
assert.equal((await admin.req("admin/settings", { business: { ...biz, logo: "data:image/png;base64,AAAA" } }, "PUT")).status, 400);
await admin.ok("admin/settings", { business: biz }, "PUT");
step("image uploads are signed per role and unknown image URLs are refused");

// ── refresh rotation
const refreshed = await admin.req("auth/admin/refresh", {});
assert.equal(refreshed.status, 200);
assert.ok(refreshed.data.accessToken);
step("session refresh");

// ── reminders follow the appointment
const notes = mongo.db().collection("notifications");
const { ObjectId } = await import("mongodb");
assert.equal(await notes.countDocuments({ appointmentId: new ObjectId(booked.id as string), type: /^reminder/, status: "queued" }), 0);
step("reminders cancelled with the booking");

await mongo.close();
console.log("\nAll end-to-end checks passed");
