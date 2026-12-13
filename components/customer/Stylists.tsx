"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Box, IconButton, Skeleton, Typography } from "@mui/material";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import { cdn } from "@/lib/cloudinary";
import { RADIUS } from "@/components/common/theme";
import { typeStyles } from "@/components/common/theme";
import type { PublicData } from "@/types";

type Stylist = PublicData["stylists"][number];

/** Same palette as PersonAvatar so a stylist without a photo still looks familiar. */
const GRADIENTS = [
  ["#7a1f56", "#d9577f"], ["#c2643c", "#f2b27a"], ["#5a3b8c", "#b07fd0"], ["#1f6f6a", "#68b8a8"], ["#2d4f8b", "#7ba3e0"],
] as const;

const initials = (name: string) =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => [...w][0] ?? "").join("").toUpperCase() || "?";

const gradient = (name: string) => {
  const [a, b] = GRADIENTS[[...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % GRADIENTS.length]!;
  return `linear-gradient(160deg, ${a}, ${b})`;
};

const FADE = "linear-gradient(to right, transparent 0, #000 24px, #000 calc(100% - 24px), transparent 100%)";

const ARROW_SX = {
  position: "absolute",
  top: "50%",
  transform: "translateY(-50%)",
  display: "none",
  width: 44,
  height: 44,
  bgcolor: "#fff",
  color: "#410131",
  boxShadow: "0 4px 14px rgba(65,1,49,.14)",
  "&:hover": { bgcolor: "#fff" },
  "&.Mui-disabled": { opacity: 0.4 },
  "@media (hover: hover) and (pointer: fine)": { display: "grid" },
} as const;

/** Portrait with a smooth fallback: same initials-on-gradient tile when there is no photo or it fails to load. */
function StylistPhoto({ name, src }: { name: string; src?: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <Box sx={{ position: "relative", aspectRatio: "4 / 5", borderRadius: RADIUS.media, overflow: "hidden", bgcolor: "#f6e7e9" }}>
      {src && !failed ? (
        <Box
          component="img"
          src={cdn(src, { w: 360, h: 450 })}
          alt={name}
          loading="lazy"
          draggable={false}
          onError={() => setFailed(true)}
          sx={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block" }}
        />
      ) : (
        <Box aria-hidden sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", background: gradient(name), color: "#fff", fontWeight: 700, fontSize: "1.6rem", letterSpacing: ".06em" }}>
          {initials(name)}
        </Box>
      )}
    </Box>
  );
}

function SkeletonCard() {
  return (
    <Box component="li" sx={{ flex: "0 0 var(--card-w)", listStyle: "none", bgcolor: "#fff", borderRadius: RADIUS.card, boxShadow: "0 4px 16px rgba(0,0,0,.04)", p: "10px" }}>
      <Skeleton variant="rounded" animation="wave" sx={{ aspectRatio: "4 / 5", height: "auto", borderRadius: RADIUS.media }} />
      <Skeleton animation="wave" width="65%" height={20} sx={{ mx: "auto", mt: 1 }} />
    </Box>
  );
}

/**
 * "Meet our stylists": a scroll-snapping portrait carousel fed by the public catalog.
 * Hides itself when the salon has no stylists; controls only appear when there is something to scroll.
 */
export function Stylists({ stylists }: { stylists?: Stylist[] }) {
  const t = useTranslations("home");
  const scroller = useRef<HTMLUListElement>(null);
  const drag = useRef({ active: false, startX: 0, startLeft: 0 });
  const [scrollable, setScrollable] = useState(false);
  const [edges, setEdges] = useState({ left: false, right: false });
  const [reduced, setReduced] = useState(false);
  const count = stylists?.length ?? 0;

  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft < max - 4;
    setScrollable(max > 4);
    setEdges((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
  }, []);

  useEffect(() => {
    measure();
    const el = scroller.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    el.querySelectorAll("[data-card]").forEach((card) => ro.observe(card));
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure, count]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const nudge = useCallback((dir: 1 | -1) => {
    const el = scroller.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>("[data-card]");
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    el.scrollBy({ left: dir * ((card?.offsetWidth ?? el.clientWidth * 0.8) + gap), behavior: reduced ? "auto" : "smooth" });
  }, [reduced]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLUListElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    nudge(e.key === "ArrowRight" ? 1 : -1);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLUListElement>) => {
    if (e.pointerType !== "mouse" || !scrollable) return;
    const el = scroller.current;
    if (!el) return;
    drag.current = { active: true, startX: e.clientX, startLeft: el.scrollLeft };
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      // The pointer may already be gone; dragging still works without capture.
    }
    el.style.scrollSnapType = "none";
    el.style.scrollBehavior = "auto";
    el.style.cursor = "grabbing";
    el.style.userSelect = "none";
  };

  const onPointerMove = (e: React.PointerEvent<HTMLUListElement>) => {
    if (!drag.current.active) return;
    const el = scroller.current;
    if (el) el.scrollLeft = drag.current.startLeft - (e.clientX - drag.current.startX);
  };

  const endDrag = (e: React.PointerEvent<HTMLUListElement>) => {
    if (!drag.current.active) return;
    drag.current.active = false;
    const el = scroller.current;
    if (!el) return;
    el.style.scrollSnapType = "";
    el.style.scrollBehavior = "";
    el.style.cursor = "";
    el.style.userSelect = "";
    if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
  };

  if (stylists && stylists.length === 0) return null;

  return (
    <Box
      component="section"
      aria-labelledby="stylists-heading"
      sx={{ position: "relative", overflow: "hidden", borderRadius: RADIUS.section, backgroundColor: "#FFF9F6", py: { xs: 5, sm: 6, lg: 8 } }}
    >
      <Box sx={{ maxWidth: 1200, mx: "auto" }}>
        <Typography
          id="stylists-heading"
          variant="h2"
          component="h2"
          sx={{ ...typeStyles.sectionTitle, px: 2 }}
        >
          {t("team")}
        </Typography>
        <Box sx={{ position: "relative" }}>
          <Box
            ref={scroller}
            component="ul"
            aria-roledescription="carousel"
            aria-label={t("team")}
            tabIndex={0}
            onKeyDown={onKeyDown}
            onScroll={measure}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onPointerLeave={endDrag}
            sx={{
              "--card-w": { xs: "clamp(132px, 36vw, 168px)", sm: "clamp(170px, 25vw, 200px)", lg: "clamp(184px, 17.5vw, 224px)" },
              "--card-gap": { xs: "12px", sm: "16px", lg: "20px" },
              position: "relative",
              display: "flex",
              alignItems: "stretch",
              gap: "var(--card-gap)",
              m: 0,
              listStyle: "none",
              px: { xs: "16px", sm: "20px", lg: 0 },
              py: 1,
              overflowX: "auto",
              overflowY: "hidden",
              overscrollBehaviorX: "contain",
              scrollSnapType: "x mandatory",
              scrollPaddingInline: { xs: "16px", sm: "20px", lg: 0 },
              scrollPaddingBlock: "8px",
              scrollBehavior: "smooth",
              scrollbarWidth: "none",
              WebkitOverflowScrolling: "touch",
              justifyContent: scrollable ? "flex-start" : "center",
              cursor: scrollable ? "grab" : "default",
              outline: "none",
              "&::-webkit-scrollbar": { display: "none" },
              "&:focus-visible": { outline: "2px solid #AE2168", outlineOffset: 2, borderRadius: 1 },
              "@media (prefers-reduced-motion: reduce)": { scrollBehavior: "auto" },
              ...(scrollable && { maskImage: FADE, WebkitMaskImage: FADE }),
            }}
          >
            {stylists
              ? stylists.map((s) => (
                  <Box
                    key={s.id}
                    component="li"
                    data-card
                    tabIndex={0}
                    sx={{
                      flex: "0 0 var(--card-w)",
                      minWidth: 0,
                      listStyle: "none",
                      scrollSnapAlign: "start",
                      scrollMarginInline: { xs: "16px", sm: "20px", lg: 0 },
                      bgcolor: "#fff",
                      borderRadius: RADIUS.card,
                      boxShadow: "0 4px 16px rgba(0,0,0,.06)",
                      p: "10px",
                      outline: "none",
                      transition: "transform .2s, box-shadow .2s",
                      "&:hover": { transform: "translateY(-3px)", boxShadow: "0 10px 26px rgba(65,1,49,.12)" },
                      "&:focus-visible": { outline: "2px solid #AE2168", outlineOffset: 2 },
                      "@media (prefers-reduced-motion: reduce)": { transition: "none", "&:hover": { transform: "none" } },
                    }}
                  >
                    <StylistPhoto name={s.name} src={s.avatar} />
                    <Typography
                      title={s.name}
                      sx={{ ...typeStyles.cardTitle, mt: 1, textAlign: "center", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}
                    >
                      {s.name}
                    </Typography>
                  </Box>
                ))
              : [0, 1, 2, 3, 4].map((i) => <SkeletonCard key={i} />)}
          </Box>
          {scrollable && (
            <>
              <IconButton aria-label={t("teamPrev")} disabled={!edges.left} onClick={() => nudge(-1)} sx={{ ...ARROW_SX, left: { xs: 4, sm: 8 } }}>
                <ChevronLeftIcon />
              </IconButton>
              <IconButton aria-label={t("teamNext")} disabled={!edges.right} onClick={() => nudge(1)} sx={{ ...ARROW_SX, right: { xs: 4, sm: 8 } }}>
                <ChevronRightIcon />
              </IconButton>
            </>
          )}
        </Box>
      </Box>
    </Box>
  );
}
