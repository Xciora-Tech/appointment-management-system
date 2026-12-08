import { z } from "zod";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getEnv } from "@/env";
import { badRequest, handler, parseBody, unauthorized } from "@/lib/server/http";
import { collections } from "@/lib/server/mongodb";
import { signToken, startSession } from "@/lib/server/session";

function firebase() {
  const env = getEnv();
  if (!env.FIREBASE_PROJECT_ID || !env.FIREBASE_CLIENT_EMAIL || !env.FIREBASE_PRIVATE_KEY) throw badRequest("Google sign-in isn't set up");
  return getAuth(
    getApps()[0] ??
      initializeApp({
        credential: cert({ projectId: env.FIREBASE_PROJECT_ID, clientEmail: env.FIREBASE_CLIENT_EMAIL, privateKey: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n") }),
      }),
  );
}

/** Accounts are keyed by phone: a first-time Google user must verify a number before we create one. */
export const POST = handler(async (req) => {
  const { idToken } = await parseBody(req, z.object({ idToken: z.string() }));
  const auth = firebase();
  const decoded = await auth.verifyIdToken(idToken, true).catch(() => {
    throw unauthorized("Google sign-in could not be verified");
  });
  if (decoded.firebase.sign_in_provider !== "google.com" || !decoded.email_verified || Date.now() / 1000 - decoded.auth_time > 300) {
    throw unauthorized("Google sign-in could not be verified");
  }
  const { customers } = await collections();
  const customer = await customers.findOne({ googleSub: decoded.uid });
  if (customer) {
    if (customer.status !== "active") throw unauthorized("This account is not available. Please contact the salon.");
    return startSession(req, "customer", customer._id, decoded.email!);
  }
  return { linkTicket: await signToken("google-link", { sub: decoded.uid, email: decoded.email, name: decoded.name ?? "" }, 600) };
});
