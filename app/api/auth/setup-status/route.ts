import { handler } from "@/lib/server/http";
import { collections } from "@/lib/server/mongodb";
import { ensureSetup } from "@/lib/server/bootstrap";

/** Public: returns the temporary credentials while first-time setup is still pending. */
export const GET = handler(async () => {
  await ensureSetup();
  const { admins, settings } = await collections();
  const admin = await admins.findOne({});
  if (!admin?.mustChangePassword) return { setupRequired: false };
  const setup = await settings.findOne({ _id: "setup" });
  return {
    setupRequired: true,
    tempEmail: (setup?.value as { email?: string })?.email ?? admin.email,
    tempPassword: (setup?.value as { password?: string })?.password ?? "",
  };
});
