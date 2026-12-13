import { handler } from "@/lib/server/http";
import { collections } from "@/lib/server/mongodb";

/** Lets the login screen know whether first-time setup is still possible. */
export const GET = handler(async () => {
  const { admins } = await collections();
  return { canRegister: (await admins.countDocuments()) === 0 };
});
