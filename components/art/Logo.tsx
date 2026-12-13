"use client";
import { cdn } from "@/lib/cloudinary";
import { useId } from "react";
import { Box, Typography } from "@mui/material";
import { FONT_HEADING } from "@/components/common/theme";

/** The brand mark: a lotus with a spark. Same drawing as app/icon.svg. */
export function LogoMark({ size = 40 }: { size?: number }) {
  const id = useId();
  return (
    <Box component="svg" viewBox="0 0 64 64" aria-hidden sx={{ width: size, height: size, flexShrink: 0, filter: "drop-shadow(0 4px 10px rgba(91,17,64,.28))" }}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5b1140" />
          <stop offset=".55" stopColor="#a8325f" />
          <stop offset="1" stopColor="#e8946f" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill={`url(#${id})`} />
      <g fill="#fff">
        <path d="M32 13c6 6 8 13 0 26-8-13-6-20 0-26Z" />
        <path d="M13 25c9 0 15 4 18 16-12 0-18-6-18-16Z" opacity=".8" />
        <path d="M51 25c-9 0-15 4-18 16 12 0 18-6 18-16Z" opacity=".8" />
        <path d="M16 45c10 8 22 8 32 0-4 11-28 11-32 0Z" opacity=".6" />
      </g>
      <path className="twinkle" d="M49 10l1.6 4.4L55 16l-4.4 1.6L49 22l-1.6-4.4L43 16l4.4-1.6Z" fill="#ffd98a" />
    </Box>
  );
}

/** Uploaded salon logo when there is one, otherwise our mark. */
export function Brand({ name, logo, size = 40, subtitle }: { name?: string; logo?: string; size?: number; subtitle?: string }) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, minWidth: 0 }}>
      {logo ? (
        <Box component="img" src={cdn(logo, { w: size, h: size })} alt="" sx={{ width: size, height: size, borderRadius: 2, objectFit: "cover", flexShrink: 0 }} />
      ) : (
        <LogoMark size={size} />
      )}
      <Box sx={{ minWidth: 0 }}>
        <Typography noWrap sx={{ fontFamily: FONT_HEADING, fontWeight: 700, lineHeight: 1.2, fontSize: { xs: "1rem", sm: "1.15rem" } }}>{name}</Typography>
        {subtitle && <Typography variant="caption" noWrap component="div" sx={{ opacity: 0.7, lineHeight: 1.2 }}>{subtitle}</Typography>}
      </Box>
    </Box>
  );
}
