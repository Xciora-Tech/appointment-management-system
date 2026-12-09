import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const isProd = process.env.NODE_ENV === "production";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  // Google sign-in uses a popup that must be able to message this window.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  ...(isProd ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }] : []),
];

const nextConfig: NextConfig = {
  // A second dev server (tests) can run beside the usual one by pointing at its own build folder.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  async headers() {
    const noindex = { key: "X-Robots-Tag", value: "noindex, nofollow" };
    return [
      { source: "/:path*", headers: securityHeaders },
      // Manage links carry a secret in the path: never index them or leak them as a referrer.
      { source: "/m/:path*", headers: [noindex, { key: "Referrer-Policy", value: "no-referrer" }] },
      ...["/admin/:path*", "/my/:path*"].map((source) => ({ source, headers: [noindex] })),
    ];
  },
};

export default createNextIntlPlugin("./i18n/request.ts")(nextConfig);
