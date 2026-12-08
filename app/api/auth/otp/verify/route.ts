import { z } from "zod";
import { badRequest, handler, parseBody, unauthorized } from "@/lib/server/http";
import { collections } from "@/lib/server/mongodb";
import { hmac, safeEqual } from "@/lib/server/crypto";
import { readToken, recordLogin, startSession } from "@/lib/server/session";
import { upsertCustomer } from "@/lib/server/repos/appointments";
import { normalizePhone } from "@/lib/phone";

const schema = z.object({
  phone: z.string().max(20),
  code: z.string().regex(/^\d{6}$/, "Enter the 6-digit code"),
  name: z.string().trim().max(80).default(""),
  linkTicket: z.string().optional(),
});

export const POST = handler(async (req) => {
  const input = await parseBody(req, schema);
  const phone = normalizePhone(input.phone);
  if (!phone) throw badRequest("Enter a valid Bangladeshi mobile number");
  const { otps, customers } = await collections();
  // Count the attempt before comparing, so parallel guesses can't exceed the cap.
  const otp = await otps.findOneAndUpdate(
    { _id: phone, expiresAt: { $gt: new Date() }, attempts: { $lt: 5 } },
    { $inc: { attempts: 1 } },
  );
  if (!otp || !safeEqual(otp.codeHash, hmac("otp", `${phone}:${input.code}`))) {
    await recordLogin(req, "customer", null, phone, false, "wrong or expired code");
    throw unauthorized("That code is wrong or has expired");
  }
  if (!(await otps.deleteOne({ _id: phone, codeHash: otp.codeHash })).deletedCount) throw unauthorized("That code was already used");

  // New accounts get their messages in the language they're browsing in.
  const customer = await upsertCustomer(phone, input.name, req.cookies.get("NEXT_LOCALE")?.value === "bn" ? "bn" : "en");
  if (customer.status !== "active") throw unauthorized("This account is not available. Please contact the salon.");
  if (input.linkTicket) {
    const ticket = await readToken("google-link", input.linkTicket);
    await customers.updateMany({ googleSub: String(ticket.sub) }, { $unset: { googleSub: "" } });
    await customers.updateOne(
      { _id: customer._id },
      { $set: { googleSub: String(ticket.sub), ...(customer.email ? {} : { email: String(ticket.email) }), ...(customer.name ? {} : { name: String(ticket.name) }) } },
    );
  }
  return startSession(req, "customer", customer._id, phone);
});
