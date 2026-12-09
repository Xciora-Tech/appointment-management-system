import "server-only";
import { z } from "zod";
import { getEnv } from "@/env";
import { isCloudinaryUrl } from "@/lib/cloudinary";
import { sign } from "@/lib/cloudinary-sign";
import { ApiError } from "@/lib/server/http";

export function cloudinaryConfig() {
  const { CLOUDINARY_CLOUD_NAME: cloudName, CLOUDINARY_API_KEY: apiKey, CLOUDINARY_API_SECRET: secret } = getEnv();
  if (!cloudName || !apiKey || !secret) throw new ApiError(503, "uploads_unavailable", "Image uploads aren't set up yet. Add the Cloudinary keys to the server settings.");
  return { cloudName, apiKey, secret };
}

/** One-time upload permission: the browser sends the file straight to Cloudinary, never through this server. */
export function signUpload(kind: string) {
  const { cloudName, apiKey, secret } = cloudinaryConfig();
  const folder = `${getEnv().CLOUDINARY_UPLOAD_FOLDER}/${kind}`;
  const timestamp = Math.floor(Date.now() / 1000);
  return { cloudName, apiKey, timestamp, folder, signature: sign({ folder, timestamp }, secret) };
}

/** A stored image must be empty or one of our own Cloudinary uploads, so nobody can point pages at another site. */
export const imageUrl = z.string().max(500).refine((v) => v === "" || isCloudinaryUrl(v, getEnv().CLOUDINARY_CLOUD_NAME), "Upload the image through the upload button");
