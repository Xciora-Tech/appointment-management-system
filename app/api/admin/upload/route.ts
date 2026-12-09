import { z } from "zod";
import { handler, parseBody } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/auth";
import { signUpload } from "@/lib/server/cloudinary";
import { UPLOAD_KINDS } from "@/lib/cloudinary";

/** Signed upload parameters. Branding and stylist photos need the matching edit permission; own photo needs none. */
export const POST = handler(async (req) => {
  const ctx = await requireAdmin(req);
  const { kind } = await parseBody(req, z.object({ kind: z.enum(UPLOAD_KINDS) }));
  if (kind === "logo" || kind === "cover") ctx.require("settings.edit");
  if (kind === "stylist") ctx.require("stylists.edit");
  return signUpload(kind);
});
