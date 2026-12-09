import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalizePhone } from "../lib/phone.ts";
import { cancellationQuote, rescheduleCheck, totals } from "../lib/policy.ts";
import { freeStarts, visitLength } from "../lib/slots.ts";
import { toLocal, toUtc } from "../lib/time.ts";
import { base32Encode, totpAt, verifyTotp } from "../lib/totp.ts";
import { cdn, isCloudinaryUrl } from "../lib/cloudinary.ts";
import { sign } from "../lib/cloudinary-sign.ts";
import { hashPassword, verifyPassword } from "../lib/password.ts";

const line = { price: 100000, deposit: 30000, cancelWindowHours: 24, refundLate: false, rescheduleEnabled: true, rescheduleLimit: 2 };
const now = new Date("2026-01-01T00:00:00Z");
const inHours = (h: number) => new Date(now.getTime() + h * 3_600_000);

test("phone numbers normalise to +880", () => {
  for (const input of ["01712345678", "+880 1712-345678", "8801712345678", "০১৭১২৩৪৫৬৭৮"]) assert.equal(normalizePhone(input), "+8801712345678");
  for (const input of ["12345", "01212345678", "+14155550100"]) assert.equal(normalizePhone(input), null);
});

test("Dhaka local time round-trips through UTC", () => {
  const at = toUtc("2026-03-10", 600);
  assert.equal(at.toISOString(), "2026-03-10T04:00:00.000Z");
  assert.deepEqual(toLocal(at), { date: "2026-03-10", minutes: 600 });
});

test("refund depends on each service's window", () => {
  assert.equal(cancellationQuote([line], inHours(48), 30000, now).refund, 30000);
  assert.deepEqual(
    (({ refund, withheld }) => ({ refund, withheld }))(cancellationQuote([line], inHours(5), 50000, now)),
    { refund: 20000, withheld: 30000 },
  );
  assert.equal(cancellationQuote([{ ...line, refundLate: true }], inHours(5), 30000, now).refund, 30000);
  assert.equal(cancellationQuote([line, { ...line, cancelWindowHours: 2 }], inHours(5), 60000, now).refund, 30000);
});

test("reschedule respects toggle, limit and window", () => {
  assert.ok(rescheduleCheck([line], inHours(48), 0, now).ok);
  assert.ok(!rescheduleCheck([line], inHours(48), 2, now).ok);
  assert.ok(!rescheduleCheck([line], inHours(5), 0, now).ok);
  assert.ok(!rescheduleCheck([{ ...line, rescheduleEnabled: false }], inHours(48), 0, now).ok);
});

test("invoice totals in paisa", () => {
  const t = totals({ lines: [line], discount: 10000, taxPercent: 5, tip: 500, status: "booked", payments: [{ kind: "payment", amount: 30000, status: "done" }] });
  assert.deepEqual([t.tax, t.total, t.balance], [4500, 95000, 65000]);
});

test("slots honour buffers, breaks and closing time", () => {
  const len = visitLength([{ durationMin: 45, bufferMin: 10 }, { durationMin: 30, bufferMin: 15 }]);
  assert.deepEqual(len, { service: 85, busy: 100 });
  assert.deepEqual(freeStarts({ open: { start: 600, end: 720 }, taken: [{ start: 630, end: 660 }], service: 30, busy: 30, step: 30 }), [600, 660, 690]);
});

test("TOTP matches the RFC 6238 vector", () => {
  const secret = base32Encode(Buffer.from("12345678901234567890"));
  assert.equal(totpAt(secret, 1), "287082");
  assert.equal(verifyTotp(secret, "287082", 59_000), 1);
  assert.equal(verifyTotp(secret, "000000", 59_000), null);
});

test("passwords verify", async () => {
  const hash = await hashPassword("correct horse battery");
  assert.ok(await verifyPassword("correct horse battery", hash));
  assert.ok(!(await verifyPassword("wrong", hash)));
});

test("English and Bangla messages have the same keys and placeholders", () => {
  const flat = (o: object, prefix = ""): [string, string][] =>
    Object.entries(o).flatMap(([k, v]) => (typeof v === "string" ? [[prefix + k, v] as [string, string]] : flat(v as object, `${prefix}${k}.`)));
  const load = (l: string) => new Map(flat(JSON.parse(readFileSync(new URL(`../messages/${l}.json`, import.meta.url), "utf8"))));
  const en = load("en");
  const bn = load("bn");
  assert.deepEqual([...en.keys()].sort(), [...bn.keys()].sort());
  const args = (s: string) => [...new Set([...s.matchAll(/\{(\w+)[,}]/g)].map((m) => m[1]))].sort();
  for (const [key, value] of en) assert.deepEqual(args(bn.get(key)!), args(value), key);
});

test("Cloudinary upload signatures match the documented example", () => {
  // From Cloudinary's "Generating authentication signatures" guide.
  assert.equal(
    sign({ eager: "w_400,h_300,c_pad|w_260,h_200,c_crop", public_id: "sample_image", timestamp: 1315060510 }, "abcd"),
    "bfd09f95f331f558cbd1320e67aa8d488770583e",
  );
});

test("only our own Cloudinary uploads are accepted, and delivery URLs get sized", () => {
  const url = "https://res.cloudinary.com/demo/image/upload/v1/salon/avatar/a.jpg";
  assert.ok(isCloudinaryUrl(url, "demo"));
  assert.ok(!isCloudinaryUrl(url, "other"));
  assert.ok(!isCloudinaryUrl("https://evil.example/image/upload/a.jpg"));
  assert.ok(!isCloudinaryUrl("https://res.cloudinary.com.evil.example/demo/image/upload/a.jpg", "demo"));
  assert.equal(cdn(url, { w: 40, h: 40 }), "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_80,h_80,c_fill,g_auto/v1/salon/avatar/a.jpg");
  assert.equal(cdn("data:image/png;base64,AAA", { w: 40 }), "data:image/png;base64,AAA");
  assert.equal(cdn(undefined), "");
});
