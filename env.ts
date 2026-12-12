import "server-only";
import { z } from "zod";
import { dbName } from "@/lib/mongo-uri";

const optional = z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), z.string().optional());

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_URL: z.url().default("http://localhost:3000"),
  /** The database name is part of this connection string (e.g. ...mongodb.net/salonbook). */
  MONGODB_URI: z
    .string()
    .min(1, "MONGODB_URI is required")
    .refine((v) => dbName(v) !== "", "MONGODB_URI must name a database, e.g. mongodb://127.0.0.1:27017/salonbook"),
  /** Signs access tokens and manage links, and encrypts stored provider credentials. */
  APP_SECRET: z.string().min(32, "APP_SECRET must be at least 32 characters"),
  CRON_SECRET: optional,
  TURNSTILE_SECRET_KEY: optional,
  CLOUDINARY_CLOUD_NAME: optional,
  CLOUDINARY_API_KEY: optional,
  CLOUDINARY_API_SECRET: optional,
  /** Top-level Cloudinary folder for everything this app uploads. */
  CLOUDINARY_UPLOAD_FOLDER: z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), z.string().trim().regex(/^[\w-]+(\/[\w-]+)*$/, "Use letters, numbers, - and _ (and / for sub-folders)").default("salon")),
  FIREBASE_PROJECT_ID: optional,
  FIREBASE_CLIENT_EMAIL: optional,
  FIREBASE_PRIVATE_KEY: optional,
});

let cached: z.infer<typeof schema> | undefined;

/** Validated on first use, so `next build` doesn't need secrets. */
export function getEnv() {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error(`Invalid environment:\n${parsed.error.issues.map((i) => `  • ${i.path.join(".")}: ${i.message}`).join("\n")}`);
  }
  if (parsed.data.NODE_ENV === "production" && /replace-with/i.test(parsed.data.APP_SECRET)) {
    throw new Error("APP_SECRET is still the placeholder");
  }
  return (cached = parsed.data);
}

export const isProduction = process.env.NODE_ENV === "production";
