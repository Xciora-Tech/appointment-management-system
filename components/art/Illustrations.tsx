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

/** Original vector hero: a salon mirror, portrait and tools. */
export function HeroArt({ sx }: { sx?: SxProps<Theme> }) {
  const id = useId();
  return (
    <Box component="svg" viewBox="0 0 420 360" aria-hidden sx={sx}>
      <defs>
        <linearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff4ec" />
          <stop offset="1" stopColor="#f6c9c0" />
        </linearGradient>
        <linearGradient id={`${id}d`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d9577f" />
          <stop offset="1" stopColor="#8b2252" />
        </linearGradient>
        <clipPath id={`${id}c`}><path d="M110 340V150a100 100 0 0 1 200 0v190Z" /></clipPath>
      </defs>
      <circle cx="210" cy="190" r="165" fill="#fff" opacity=".08" />
      <path d="M98 344V150a112 112 0 0 1 224 0v194Z" fill="#e9b76a" />
      <path d="M110 340V150a100 100 0 0 1 200 0v190Z" fill={`url(#${id}m)`} />
      <g clipPath={`url(#${id}c)`}>
        <path d="M150 190c-8-70 28-108 72-104 52 4 70 52 60 108-6 36 14 62 28 78-40 20-70 4-84-12l-60-4c-18 24-44 34-74 20 40-22 60-48 58-86Z" fill="#3d1230" />
        <path d="M188 236h40v50h-40Z" fill="#e9a889" />
        <ellipse cx="210" cy="180" rx="48" ry="62" fill="#f6c1a2" />
        <path d="M162 168c2-48 36-66 66-58 20 6 32 24 32 50-30-2-52-16-62-34-6 20-18 34-36 42Z" fill="#521a40" />
        <path d="M182 180q9-8 18 0M220 180q9-8 18 0" stroke="#521a40" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <path d="M196 212q14 11 28 0" stroke="#b3365f" strokeWidth="5" fill="none" strokeLinecap="round" />
        <circle cx="180" cy="200" r="8" fill="#ee8f8f" opacity=".45" />
        <circle cx="240" cy="200" r="8" fill="#ee8f8f" opacity=".45" />
        <path d="M120 340c4-52 38-70 68-70 8 18 36 18 44 0 32 0 66 18 70 70Z" fill={`url(#${id}d)`} />
        <path d="M124 120l50-60M138 150l30-36" stroke="#fff" strokeWidth="8" opacity=".5" strokeLinecap="round" />
      </g>
      <circle cx="163" cy="204" r="6" fill="#ffd98a" />
      <g className="float" style={{ animationDelay: "-1s" }}>
        <circle cx="76" cy="118" r="36" fill="#fff" />
        <g stroke="#8b2252" strokeWidth="5" fill="none" strokeLinecap="round">
          <circle cx="64" cy="132" r="7" />
          <circle cx="88" cy="132" r="7" />
          <path d="M68 126l20-30M84 126L64 96" />
        </g>
      </g>
      <g className="float" style={{ animationDelay: "-3s" }}>
        <circle cx="348" cy="170" r="34" fill="#fff" />
        <rect x="337" y="168" width="22" height="22" rx="4" fill="#d9577f" />
        <rect x="342" y="157" width="12" height="12" fill="#e9b76a" />
        <path d="M343 157v-10l10-5v15Z" fill="#8b2252" />
      </g>
      <g className="float">
        <ellipse cx="84" cy="288" rx="44" ry="12" fill="#fff" opacity=".35" />
        <path d="M84 282c-26-4-36-20-38-34 20 0 34 10 38 34ZM84 282c26-4 36-20 38-34-20 0-34 10-38 34ZM84 282c-12-18-12-36 0-52 12 16 12 34 0 52Z" fill="#ffe3d3" />
      </g>
      {spark(344, 82, 16, "0s")}
      {spark(46, 200, 10, "-.7s")}
      {spark(330, 290, 13, "-1.4s")}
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
