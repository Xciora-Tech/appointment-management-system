"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Box, Button, Skeleton, Typography } from "@mui/material";
import TimeIcon from "@mui/icons-material/Schedule";
import CheckIcon from "@mui/icons-material/Check";
import AddIcon from "@mui/icons-material/Add";
import WalletIcon from "@mui/icons-material/AccountBalanceWallet";
import CutIcon from "@mui/icons-material/ContentCut";
import FaceIcon from "@mui/icons-material/Face3";
import HandIcon from "@mui/icons-material/BackHand";
import BrushIcon from "@mui/icons-material/Brush";
import SpaIcon from "@mui/icons-material/Spa";
import { useLocalized } from "@/components/common/i18n";
import { rise } from "@/components/common/theme";
import { cdn } from "@/lib/cloudinary";
import type { CategoryView, ServiceView } from "@/types";

/** Same match rules as CategoryBadge in components/art/Illustrations.tsx, rendered as a square tile. */
const CATEGORY_STYLES = [
  { match: /hair|চুল/i, icon: CutIcon, gradient: "linear-gradient(135deg,#7a1f56,#d9577f)" },
  { match: /skin|facial|face|ত্বক/i, icon: FaceIcon, gradient: "linear-gradient(135deg,#c2643c,#f2b27a)" },
  { match: /nail|hand|body|নখ/i, icon: HandIcon, gradient: "linear-gradient(135deg,#5a3b8c,#b07fd0)" },
  { match: /make|bridal/i, icon: BrushIcon, gradient: "linear-gradient(135deg,#a8325f,#e8946f)" },
];
const FALLBACK = { icon: SpaIcon, gradient: "linear-gradient(135deg,#1f6f6a,#68b8a8)" };
const styleFor = (category: string) => CATEGORY_STYLES.find((s) => s.match.test(category)) ?? FALLBACK;

/**
 * Services have no photo field today, so cards always use the category tile.
 * If a photo is ever added to the public catalog it is picked up automatically.
 */
type ServiceCard = ServiceView & { image?: string };

const CARD_SHADOW = "0 4px 16px rgba(0,0,0,.05)";
/** The spec's desktop breakpoint sits between MUI's md (900) and lg (1200). */
const THUMB = { xs: 88, sm: 96 } as const;
const THUMB_DESKTOP = { "@media (min-width:1024px)": { width: 112, height: 112 } } as const;
const GRID_GAP = { xs: 1.75, md: 2 } as const;
const GRID_GAP_DESKTOP = { "@media (min-width:1024px)": { gap: 3 } } as const;
/** Two columns from tablet width; below ~980px the CTA wraps under the price inside the card. */
const GRID_2COL = { "@media (min-width:840px)": { gridTemplateColumns: "1fr 1fr" } } as const;

function ServiceTile({ name, category, photo }: { name: string; category: string; photo?: string }) {
  const [failed, setFailed] = useState(false);
  const { icon: Icon, gradient } = styleFor(category);
  return (
    <Box
      sx={{
        position: "relative",
        flexShrink: 0,
        width: THUMB,
        height: THUMB,
        ...THUMB_DESKTOP,
        borderRadius: "10px",
        overflow: "hidden",
        background: gradient,
      }}
    >
      {photo && !failed ? (
        <Box
          component="img"
          src={cdn(photo, { w: 240, h: 240 })}
          alt={name}
          loading="lazy"
          draggable={false}
          onError={() => setFailed(true)}
          sx={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block" }}
        />
      ) : (
        <Box aria-hidden sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: "#fff" }}>
          <Icon sx={{ fontSize: { xs: 34, sm: 38, md: 44 } }} />
        </Box>
      )}
    </Box>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <Box sx={{ bgcolor: "#fff", border: "1px solid rgba(42,22,34,.06)", borderRadius: "15px", boxShadow: CARD_SHADOW, py: 5, px: 2 }}>
      <Typography role="status" sx={{ textAlign: "center", color: "text.secondary", fontSize: 14 }}>
        {text}
      </Typography>
    </Box>
  );
}

function SkeletonCard() {
  return (
    <Box sx={{ display: "flex", gap: { xs: 1.5, sm: 2 }, p: { xs: 1.25, sm: 1.5 }, bgcolor: "#fff", border: "1px solid rgba(42,22,34,.06)", borderRadius: "15px", boxShadow: CARD_SHADOW }}>
      <Skeleton variant="rounded" animation="wave" sx={{ width: THUMB, height: THUMB, ...THUMB_DESKTOP, borderRadius: "10px", flexShrink: 0 }} />
      <Box sx={{ flex: 1, minWidth: 0, py: 0.25 }}>
        <Skeleton animation="wave" width="65%" height={24} />
        <Skeleton animation="wave" width="92%" height={16} />
        <Skeleton animation="wave" width="45%" height={16} sx={{ mt: 0.5 }} />
        <Skeleton variant="rounded" animation="wave" height={40} sx={{ mt: 1.25, borderRadius: 999 }} />
      </Box>
    </Box>
  );
}

function Card({ service, category, on, onToggle, money, index }: {
  service: ServiceCard;
  category: string;
  on: boolean;
  onToggle: () => void;
  money: (v: number) => string;
  index: number;
}) {
  const c = useTranslations("common");
  const b = useTranslations("book");
  const local = useLocalized();
  const description = service.description?.trim();

  return (
    <Box
      component="article"
      sx={{
        display: "flex",
        gap: { xs: 1.5, sm: 2 },
        p: { xs: "10px", sm: "12px" },
        minWidth: 0,
        bgcolor: on ? "rgba(46,139,87,.035)" : "#fff",
        border: "1px solid",
        borderColor: on ? "rgba(46,139,87,.45)" : "rgba(42,22,34,.07)",
        borderRadius: "15px",
        boxShadow: CARD_SHADOW,
        transition: "transform .2s, box-shadow .2s, border-color .2s",
        "&:hover": { transform: "translateY(-2px)", boxShadow: "0 10px 24px rgba(42,22,34,.1)", borderColor: on ? "rgba(46,139,87,.6)" : "rgba(42,22,34,.14)" },
        "@media (prefers-reduced-motion: reduce)": { transition: "none", "&:hover": { transform: "none" } },
        ...rise(index),
      }}
    >
      <ServiceTile name={local(service.name, service.nameBn)} category={category} photo={service.image} />
      <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        <Typography
          component="h4"
          title={local(service.name, service.nameBn)}
          sx={{ fontSize: 16, fontWeight: 700, lineHeight: 1.3, color: "text.primary", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", overflowWrap: "anywhere" }}
        >
          {local(service.name, service.nameBn)}
        </Typography>
        {description && (
          <Typography
            sx={{ mt: 0.25, fontSize: 13, lineHeight: 1.45, color: "text.secondary", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}
          >
            {description}
          </Typography>
        )}
        {service.deposit > 0 && (
          <Box
            component="span"
            sx={{ mt: 0.75, alignSelf: "flex-start", bgcolor: "rgba(217,138,31,.13)", color: "#9c5a0b", borderRadius: 999, px: 1, py: "2px", fontSize: 11.5, fontWeight: 700, whiteSpace: "nowrap" }}
          >
            <WalletIcon sx={{ fontSize: 13, mr: 0.4, verticalAlign: "-2px" }} />
            {b("deposit", { amount: money(service.deposit) })}
          </Box>
        )}
        <Box sx={{ mt: "auto", pt: 1.25 }}>
          <Box sx={{ borderTop: "1px solid rgba(42,22,34,.08)", pt: 1, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, color: "text.secondary", flexBasis: { xs: "100%", sm: "auto" } }}>
              <TimeIcon sx={{ fontSize: 15 }} />
              <Typography sx={{ fontSize: 13, lineHeight: 1.2 }}>{c("min", { count: service.durationMin })}</Typography>
            </Box>
            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, flex: 1, minWidth: 0, flexWrap: "wrap" }}>
              <Typography sx={{ fontSize: { xs: 20, sm: 21 }, fontWeight: 800, lineHeight: 1.2, color: "text.primary", whiteSpace: "nowrap" }}>
                {money(service.price)}
              </Typography>
              <Button
                type="button"
                aria-pressed={on}
                onClick={onToggle}
                startIcon={on ? <CheckIcon /> : <AddIcon />}
                color="inherit"
                disableElevation
                disableRipple
                sx={{
                  minHeight: { xs: 44, sm: 40 },
                  minWidth: 0,
                  px: 1.75,
                  py: 0.5,
                  flexGrow: { xs: 1, sm: 0 },
                  flexShrink: 0,
                  maxWidth: "100%",
                  fontSize: 14,
                  fontWeight: 700,
                  lineHeight: 1.2,
                  whiteSpace: "nowrap",
                  borderRadius: 999,
                  color: "#fff",
                  background: on ? "#2e8b57" : "#161014",
                  transition: "background .18s, box-shadow .18s, transform .18s",
                  "&:hover": { background: on ? "#277a4b" : "#000", boxShadow: "0 6px 16px rgba(0,0,0,.2)", transform: "translateY(-1px)" },
                  "&:active": { transform: "scale(.97)" },
                  "&:focus-visible": { outline: "2px solid #AE2168", outlineOffset: 2 },
                  "& .MuiButton-startIcon": { mr: 0.5, ml: 0 },
                  "& .MuiSvgIcon-root": { fontSize: 18 },
                  "@media (prefers-reduced-motion: reduce)": { transition: "none", "&:hover": { transform: "none" } },
                }}
              >
                {on ? b("added") : b("bookNow")}
              </Button>
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

/**
 * "Our services": a photo-led two-column catalogue fed by the public catalog.
 * Filtering and selection reuse the caller's existing state and handlers.
 */
export function Services({ services, categories = [], picked, category, onCategory, onToggle, money }: {
  services?: ServiceView[];
  categories?: CategoryView[];
  picked: string[];
  category: string;
  onCategory: (id: string) => void;
  onToggle: (id: string) => void;
  money: (v: number) => string;
}) {
  const h = useTranslations("home");
  const b = useTranslations("book");
  const local = useLocalized();
  const loading = services === undefined;

  const groups = categories
    .filter((cat) => !category || cat.id === category)
    .map((cat) => ({ cat, list: (services ?? []).filter((s) => s.categoryId === cat.id) }))
    .filter((g) => g.list.length > 0);

  const filters = [{ id: "", label: h("all") }, ...categories.map((x) => ({ id: x.id, label: local(x.name, x.nameBn) }))];

  return (
    <Box
      component="section"
      aria-labelledby="services-heading"
      sx={{
        position: "relative",
        overflow: "hidden",
        borderRadius: "36px",
        backgroundColor: "#FDF3EF",
        py: { xs: 5, sm: 6, lg: 7 },
        px: { xs: 2, sm: 3, lg: 4 },
      }}
    >
      <Box sx={{ maxWidth: 1120, mx: "auto" }}>
        <Typography
          id="services-heading"
          component="h2"
          sx={{ textAlign: "center", fontFamily: "inherit", fontWeight: 800, fontSize: { xs: 24, sm: 26, lg: 28 }, lineHeight: 1.2, letterSpacing: "-.01em", color: "text.primary" }}
        >
          {h("services")}
        </Typography>

        {loading ? (
          <Box sx={{ display: "grid", gridTemplateColumns: "1fr", ...GRID_2COL, gap: GRID_GAP, ...GRID_GAP_DESKTOP, mt: 4 }}>
            {[0, 1, 2, 3].map((i) => <SkeletonCard key={i} />)}
          </Box>
        ) : services.length === 0 ? (
          <Box sx={{ mt: { xs: 3, sm: 4 } }}><Empty text={b("noServices")} /></Box>
        ) : (
          <>
            <Box
              role="group"
              aria-label={h("services")}
              sx={{
                display: "flex",
                gap: 1,
                flexWrap: { xs: "nowrap", sm: "wrap" },
                justifyContent: { xs: "flex-start", sm: "center" },
                overflowX: { xs: "auto", sm: "visible" },
                scrollbarWidth: "none",
                "&::-webkit-scrollbar": { display: "none" },
                mx: { xs: -2, sm: 0 },
                px: { xs: 2, sm: 0 },
                mt: { xs: 2.5, sm: 3 },
                mb: { xs: 3, sm: 4 },
              }}
            >
              {filters.map((x) => {
                const active = category === x.id;
                return (
                  <Box
                    key={x.id || "all"}
                    component="button"
                    type="button"
                    aria-pressed={active}
                    onClick={() => onCategory(x.id)}
                    sx={{
                      flexShrink: 0,
                      minHeight: 44,
                      minWidth: 0,
                      px: 2,
                      py: 1,
                      font: "inherit",
                      fontSize: 13.5,
                      fontWeight: 600,
                      lineHeight: 1,
                      whiteSpace: "nowrap",
                      cursor: "pointer",
                      borderRadius: 999,
                      color: active ? "#fff" : "text.primary",
                      backgroundColor: active ? "#161014" : "rgba(255,255,255,.7)",
                      border: "1px solid",
                      borderColor: active ? "#161014" : "rgba(42,22,34,.16)",
                      transition: "background-color .18s, border-color .18s, color .18s",
                      "&:hover": { borderColor: active ? "#161014" : "rgba(42,22,34,.4)" },
                      "&:focus-visible": { outline: "2px solid #AE2168", outlineOffset: 2 },
                      "@media (prefers-reduced-motion: reduce)": { transition: "none" },
                    }}
                  >
                    {x.label}
                  </Box>
                );
              })}
            </Box>

            {groups.length === 0 ? (
              <Empty text={b("noServicesIn")} />
            ) : (
              <Box sx={{ display: "flex", flexDirection: "column", gap: { xs: 3, sm: 3.5 } }}>
                {groups.map(({ cat, list }) => (
                  <Box key={cat.id} component="section" aria-labelledby={`services-${cat.id}`}>
                    <Typography
                      id={`services-${cat.id}`}
                      component="h3"
                      sx={{ mb: 1.5, fontSize: { xs: 16, sm: 17 }, fontWeight: 700, color: "text.primary" }}
                    >
                      {local(cat.name, cat.nameBn)}
                    </Typography>
                    <Box sx={{ display: "grid", gridTemplateColumns: "1fr", ...GRID_2COL, gap: GRID_GAP, ...GRID_GAP_DESKTOP, alignItems: "stretch" }}>
                      {list.map((service, i) => (
                        <Card
                          key={service.id}
                          service={service}
                          category={cat.name}
                          index={i}
                          on={picked.includes(service.id)}
                          onToggle={() => onToggle(service.id)}
                          money={money}
                        />
                      ))}
                    </Box>
                  </Box>
                ))}
              </Box>
            )}
          </>
        )}
      </Box>
    </Box>
  );
}
