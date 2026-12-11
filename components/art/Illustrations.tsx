"use client";
import { cdn } from "@/lib/cloudinary";
import { useId } from "react";
import { Avatar, Box, type SxProps, type Theme } from "@mui/material";
import SpaIcon from "@mui/icons-material/Spa";
import CutIcon from "@mui/icons-material/ContentCut";
import FaceIcon from "@mui/icons-material/Face3";
import BrushIcon from "@mui/icons-material/Brush";
import HandIcon from "@mui/icons-material/BackHand";

const spark = (x: number, y: number, s: number, delay: string) => (
  <path className="twinkle" style={{ animationDelay: delay }} fill="#ffd98a"
    d={`M${x} ${y - s}l${s * 0.28} ${s * 0.72} ${s * 0.72} ${s * 0.28}-${s * 0.72} ${s * 0.28}-${s * 0.28} ${s * 0.72}-${s * 0.28}-${s * 0.72}-${s * 0.72}-${s * 0.28} ${s * 0.72}-${s * 0.28}Z`} />
);

/** Original vector hero: a salon vanity mirror with products, flowers and tools. */
export function HeroArt({ sx }: { sx?: SxProps<Theme> }) {
  const id = useId();
  return (
    <Box component="svg" viewBox="0 0 420 360" aria-hidden sx={sx}>
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff9f6" />
          <stop offset="1" stopColor="#f5d3cd" />
        </linearGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4b662" />
          <stop offset="1" stopColor="#d99a4e" />
        </linearGradient>
      </defs>
      <circle cx="210" cy="176" r="154" fill="#fff9f6" opacity=".22" />
      <circle cx="210" cy="176" r="154" fill="none" stroke="#fff9f6" strokeWidth="2" opacity=".5" />
      <ellipse cx="210" cy="320" rx="146" ry="9" fill="#410131" opacity=".06" />
      <rect x="44" y="296" width="332" height="12" rx="6" fill={`url(#${id}s)`} opacity=".85" />
      <ellipse cx="210" cy="300" rx="44" ry="9" fill="#d99a4e" />
      <rect x="202" y="252" width="16" height="48" rx="8" fill={`url(#${id}s)`} />
      <circle cx="210" cy="164" r="90" fill={`url(#${id}s)`} />
      <circle cx="210" cy="164" r="78" fill={`url(#${id}g)`} />
      <circle cx="210" cy="164" r="78" fill="none" stroke="#fff9f6" strokeWidth="3" opacity=".6" />
      <circle cx="238" cy="196" r="30" fill="#f6c9c0" opacity=".45" />
      <path d="M160 128c12-26 34-42 60-46" stroke="#fff9f6" strokeWidth="10" opacity=".55" strokeLinecap="round" fill="none" />
      <path d="M150 156c-3 10-2 20 3 30" stroke="#fff9f6" strokeWidth="7" opacity=".38" strokeLinecap="round" fill="none" />
      <rect x="86" y="232" width="34" height="64" rx="9" fill="#AE2168" />
      <rect x="92" y="240" width="9" height="44" rx="4.5" fill="#fff9f6" opacity=".2" />
      <rect x="96" y="216" width="14" height="20" rx="4" fill="#410131" />
      <rect x="92" y="256" width="22" height="20" rx="4" fill="#fff9f6" opacity=".9" />
      <path d="M97 264h12M97 269h8" stroke="#AE2168" strokeWidth="2" strokeLinecap="round" />
      <rect x="128" y="262" width="30" height="34" rx="8" fill="#E6CBD3" />
      <rect x="128" y="252" width="30" height="12" rx="6" fill="#410131" opacity=".85" />
      <circle cx="143" cy="280" r="6" fill="#AE2168" opacity=".5" />
      <rect x="286" y="252" width="36" height="44" rx="13" fill="#410131" />
      <rect x="292" y="256" width="7" height="26" rx="3.5" fill="#fff9f6" opacity=".16" />
      <path d="M296 252c-3-14-9-22-15-28M303 252c2-16 5-26 10-34M308 253c8-9 15-14 21-17" stroke="#8b2252" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="279" cy="220" r="10" fill="#AE2168" />
      <circle cx="279" cy="220" r="4" fill="#f4b662" />
      <circle cx="314" cy="214" r="9" fill="#E6CBD3" />
      <circle cx="314" cy="214" r="3.5" fill="#AE2168" />
      <circle cx="330" cy="232" r="7.5" fill="#f4b662" />
      <rect x="340" y="248" width="28" height="48" rx="7" fill="#fff9f6" />
      <rect x="342" y="268" width="24" height="7" rx="3.5" fill="#f4b662" opacity=".85" />
      <path d="M354 248v-8" stroke="#410131" strokeWidth="2.5" strokeLinecap="round" />
      <ellipse cx="354" cy="232" rx="6.5" ry="10" fill="#f4b662" />
      <ellipse cx="354" cy="234" rx="3" ry="6" fill="#ffd98a" />
      <g className="float" style={{ animationDelay: "-1s" }}>
        <circle cx="74" cy="112" r="32" fill="#fff9f6" opacity=".95" />
        <g stroke="#8b2252" strokeWidth="4.5" fill="none" strokeLinecap="round">
          <circle cx="64" cy="124" r="6" />
          <circle cx="84" cy="124" r="6" />
          <path d="M67 119l15-25M81 119L66 94" />
        </g>
      </g>
      <g className="float" style={{ animationDelay: "-2.5s" }}>
        <circle cx="350" cy="118" r="30" fill="#fff9f6" opacity=".95" />
        <rect x="336" y="108" width="28" height="17" rx="6" fill="#f4b662" />
        <path d="M342 116v8M348 116v8M354 116v8M360 116v8" stroke="#410131" strokeWidth="2.4" strokeLinecap="round" />
      </g>
      {spark(126, 82, 9, "0s")}
      {spark(306, 96, 8, "-.9s")}
      {spark(48, 232, 7, "-1.6s")}
      {spark(372, 208, 7, "-2.2s")}
    </Box>
  );
}

export function EmptyArt({ size = 140 }: { size?: number }) {
  return (
    <Box component="svg" viewBox="0 0 160 130" aria-hidden sx={{ width: size, height: "auto" }}>
      <ellipse cx="80" cy="118" rx="60" ry="8" fill="#8b2252" opacity=".08" />
      <g className="float">
        <rect x="32" y="22" width="96" height="86" rx="14" fill="#fff" stroke="#e5c3d0" strokeWidth="3" />
        <path d="M32 36a14 14 0 0 1 14-14h68a14 14 0 0 1 14 14v10H32Z" fill="#a8325f" />
        <path d="M54 14v18M106 14v18" stroke="#e9b76a" strokeWidth="7" strokeLinecap="round" />
        <path d="M80 94c-14-2-20-11-21-19 11 0 19 6 21 19ZM80 94c14-2 20-11 21-19-11 0-19 6-21 19ZM80 94c-7-10-7-21 0-29 7 8 7 19 0 29Z" fill="#e8946f" />
      </g>
      <circle className="twinkle" cx="140" cy="30" r="5" fill="#ffd98a" />
      <circle className="twinkle" cx="18" cy="60" r="4" fill="#ffd98a" style={{ animationDelay: "-1s" }} />
    </Box>
  );
}

/** Animated tick (or hourglass for a pending deposit). */
export function SuccessArt({ pending }: { pending?: boolean }) {
  const color = pending ? "#d98a1f" : "#2e8b57";
  return (
    <Box component="svg" viewBox="0 0 120 120" aria-hidden sx={{ width: 96, height: 96, display: "block", mx: "auto", alignSelf: "center" }}>
      <circle className="pulse" cx="60" cy="60" r="52" fill={color} opacity=".14" />
      <circle cx="60" cy="60" r="36" fill={color} className="pop" />
      <path className="draw" d={pending ? "M60 40v22l14 9" : "M43 61l12 12 23-25"} stroke="#fff" strokeWidth="8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {[[18, 24], [102, 30], [96, 98], [22, 92]].map(([x, y], i) => (
        <circle key={i} className="twinkle" cx={x} cy={y} r="4" fill="#ffd98a" style={{ animationDelay: `-${i * 0.4}s` }} />
      ))}
    </Box>
  );
}

const CATEGORY_STYLES = [
  { match: /hair|চুল/i, icon: CutIcon, gradient: "linear-gradient(135deg,#7a1f56,#d9577f)" },
  { match: /skin|facial|face|ত্বক/i, icon: FaceIcon, gradient: "linear-gradient(135deg,#c2643c,#f2b27a)" },
  { match: /nail|hand|body|নখ/i, icon: HandIcon, gradient: "linear-gradient(135deg,#5a3b8c,#b07fd0)" },
  { match: /make|bridal/i, icon: BrushIcon, gradient: "linear-gradient(135deg,#a8325f,#e8946f)" },
];

export function CategoryBadge({ name, size = 44 }: { name: string; size?: number }) {
  const style = CATEGORY_STYLES.find((s) => s.match.test(name)) ?? { icon: SpaIcon, gradient: "linear-gradient(135deg,#1f6f6a,#68b8a8)" };
  const Icon = style.icon;
  return (
    <Box sx={{ width: size, height: size, borderRadius: 3, background: style.gradient, color: "#fff", display: "grid", placeItems: "center", flexShrink: 0 }}>
      <Icon sx={{ fontSize: size * 0.55 }} />
    </Box>
  );
}

const AVATARS = [["#7a1f56", "#d9577f"], ["#c2643c", "#f2b27a"], ["#5a3b8c", "#b07fd0"], ["#1f6f6a", "#68b8a8"], ["#2d4f8b", "#7ba3e0"]];

/** Profile photo when there is one (served by Cloudinary, sized to fit), otherwise coloured initials. */
export function PersonAvatar({ name, size = 40, src }: { name: string; size?: number; src?: string }) {
  const [a, b] = AVATARS[[...name].reduce((s, c) => s + c.charCodeAt(0), 0) % AVATARS.length]!;
  const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => [...w][0]).join("").toUpperCase();
  if (src) return <Avatar src={cdn(src, { w: size, h: size })} alt={name} sx={{ width: size, height: size }} />;
  return <Avatar sx={{ width: size, height: size, fontSize: size * 0.38, fontWeight: 700, background: `linear-gradient(135deg,${a},${b})` }}>{initials || "?"}</Avatar>;
}
