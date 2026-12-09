/** Pure helpers shared by browser and server. Images live on Cloudinary; the database stores only the URL. */
const HOST = "https://res.cloudinary.com/";

export function isCloudinaryUrl(url: string, cloudName?: string) {
  if (!url.startsWith(HOST)) return false;
  return cloudName ? url.startsWith(`${HOST}${cloudName}/image/upload/`) : /^https:\/\/res\.cloudinary\.com\/[\w-]+\/image\/upload\//.test(url);
}

/**
 * Cloudinary delivery URL sized for where it is shown: automatic format and quality, resized
 * (and face-aware cropped when both sides are given). Anything else is returned unchanged.
 */
export function cdn(url: string | undefined, opts: { w?: number; h?: number } = {}) {
  if (!url || !isCloudinaryUrl(url)) return url ?? "";
  const t = ["f_auto", "q_auto", opts.w && `w_${Math.round(opts.w * 2)}`, opts.h && `h_${Math.round(opts.h * 2)}`, opts.w && opts.h ? "c_fill,g_auto" : opts.w ? "c_limit" : ""].filter(Boolean).join(",");
  return url.replace("/image/upload/", `/image/upload/${t}/`);
}

export const UPLOAD_KINDS = ["logo", "cover", "stylist", "avatar"] as const;
export type UploadKind = (typeof UPLOAD_KINDS)[number];
