"use client";
import { cdn } from "@/lib/cloudinary";
import { useTranslations } from "next-intl";
import { Fragment } from "react";
import { Box, Button, Chip, Stack, Typography } from "@mui/material";
import ArrowIcon from "@mui/icons-material/ArrowForward";
import BasketIcon from "@mui/icons-material/ShoppingBasketOutlined";
import TimeIcon from "@mui/icons-material/ScheduleOutlined";
import SparkleIcon from "@mui/icons-material/AutoAwesomeOutlined";
import { HeroArt } from "@/components/art/Illustrations";
import { useLocalized } from "@/components/common/i18n";
import { BRAND_GRADIENT, rise, RADIUS, typeStyles } from "@/components/common/theme";
import type { Business } from "@/lib/salon-template";

export function Hero({ business, onStart }: { business: Business; onStart: () => void }) {
  const t = useTranslations("home");
  const local = useLocalized();
  return (
    <>
      <Box sx={{ position: "relative", display: "grid", gridTemplateColumns: { xs: "1fr", md: "1.05fr .95fr" }, gap: { xs: 3, md: 5 }, alignItems: "center", minHeight: { md: 470 }, p: { xs: 3, sm: 5, md: 7 }, "@media (min-width:760px)": { gridTemplateColumns: "1.05fr .95fr", gap: 3, minHeight: 420 }, background: "radial-gradient(ellipse at 82% 18%,rgba(255,255,255,.78) 0%,rgba(255,255,255,0) 35%), radial-gradient(ellipse at 8% 92%,rgba(174,33,104,.12) 0%,rgba(174,33,104,0) 38%), radial-gradient(ellipse at 98% 82%,rgba(244,160,122,.23) 0%,rgba(244,160,122,0) 34%), linear-gradient(120deg,#f4e6e8 0%,#ead0d8 48%,#f7e4dc 100%)", borderRadius: RADIUS.section, overflow: "hidden", boxShadow: "0 18px 50px rgba(65,1,49,.12)", border: "1px solid rgba(230,203,211,.75)" }}>
        <Box aria-hidden sx={{ position: "absolute", width: { xs: 250, md: 380 }, height: { xs: 250, md: 380 }, borderRadius: "50%", border: "1px solid rgba(139,34,82,.10)", right: { xs: -120, md: "34%" }, top: { xs: -135, md: -210 } }} />
        <Box aria-hidden sx={{ position: "absolute", width: { xs: 190, md: 290 }, height: { xs: 190, md: 290 }, borderRadius: "50%", border: "1px solid rgba(255,255,255,.52)", right: { xs: -90, md: "37%" }, top: { xs: -105, md: -165 } }} />
        <Box aria-hidden sx={{ position: "absolute", width: 180, height: 180, borderRadius: "50%", background: "rgba(255,255,255,.24)", filter: "blur(1px)", right: { xs: "-8%", md: "4%" }, bottom: { xs: "28%", md: "-18%" } }} />
        <Stack spacing={2.25} sx={{ alignItems: "flex-start", position: "relative", zIndex: 1, maxWidth: 560, py: { xs: 1, md: 2 } }}>
          <Chip label={t("badge")} size="small" icon={<Box className="pulse" component="span" sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: "#2e8b57" }} />}
            sx={{ ...typeStyles.button, bgcolor: "rgba(255,255,255,.68)", color: "primary.dark", border: "1px solid rgba(139,34,82,.12)", "& .MuiChip-icon": { ml: 1 } }} />
          <Typography variant="h3" component="h1" sx={{ ...typeStyles.display, color: "#410131", fontSize: { xs: "clamp(2.4rem, 1.8rem + 3vw, 3.8rem)", sm: "clamp(2rem, 3.4vw, 3rem)", md: "clamp(2.4rem, 1.8rem + 3vw, 3.8rem)" }, lineHeight: 1.08 }}>
            {t("title")} <Box component="span" sx={{ color: "#AE2168", display: "block", fontStyle: "italic" }}>{t("titleAccent")}</Box>
          </Typography>
          <Typography sx={{ ...typeStyles.body, color: "#5f4652", maxWidth: 430 }}>{local(business.tagline, business.taglineBn) || t("tagline")}</Typography>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ alignItems: { xs: "stretch", sm: "center" }, pt: .5 }}>
            <Button size="large" onClick={onStart} endIcon={<ArrowIcon />} sx={{ ...typeStyles.button, background: BRAND_GRADIENT, color: "#fff", px: 3.5, py: 1.4, borderRadius: 99, boxShadow: "0 10px 24px rgba(91,17,64,.24)", transition: "transform .18s ease, box-shadow .18s ease", "&:hover": { background: BRAND_GRADIENT, transform: "translateY(-2px)", boxShadow: "0 14px 30px rgba(91,17,64,.3)" } }}>
              {t("cta")}
            </Button>
          </Stack>
        </Stack>
        <Box sx={{ position: "relative", minHeight: { xs: 260, sm: 320, md: 360 }, display: "grid", placeItems: "center" }}>
          <Box aria-hidden sx={{ position: "absolute", width: { xs: 250, sm: 330 }, height: { xs: 250, sm: 330 }, borderRadius: "50%", background: "linear-gradient(145deg,rgba(255,255,255,.72),rgba(230,203,211,.22))", boxShadow: "inset 0 0 0 1px rgba(255,255,255,.65)" }} />
          {business.coverImage ? (
            <Box component="img" src={cdn(business.coverImage, { w: 760 })} alt={business.name} sx={{ position: "relative", zIndex: 1, width: "min(100%, 390px)", height: { xs: 250, sm: 330 }, objectFit: "cover", borderRadius: { xs: "48% 48% 22px 22px", sm: "48% 48% 28px 28px" }, border: "7px solid rgba(255,255,255,.74)", boxShadow: "0 20px 44px rgba(65,1,49,.2)" }} />
          ) : (
            <HeroArt sx={{ position: "relative", zIndex: 1, width: "100%", maxWidth: 410, filter: "drop-shadow(0 16px 20px rgba(65,1,49,.12))" }} />
          )}
          <Box sx={{ position: "absolute", zIndex: 2, left: { xs: 0, sm: -8 }, bottom: { xs: 4, sm: 24 }, px: 2, py: 1.25, borderRadius: 3, bgcolor: "rgba(255,255,255,.92)", boxShadow: "0 12px 30px rgba(65,1,49,.12)", backdropFilter: "blur(12px)" }}>
            <Typography sx={{ ...typeStyles.small, fontWeight: 700, color: "#410131" }}>{t("badge")}</Typography>
            <Typography variant="caption" color="text.secondary">{t("tagline")}</Typography>
          </Box>
        </Box>
      </Box>
    </>
  );
}

/** Dashed connector between steps: horizontal on desktop, vertical when the cards stack. */
function StepConnector() {
  const dash = "rgba(174,33,104,.32)";
  return (
    <Box aria-hidden sx={{ display: "grid", placeItems: "center", minWidth: 0 }}>
      <Box sx={{ position: "relative", display: "grid", placeItems: "center" }}>
        <Box sx={{ width: { xs: 0, sm: 40 }, height: { xs: 34, sm: 0 }, borderTop: { xs: "none", sm: `2px dashed ${dash}` }, borderLeft: { xs: `2px dashed ${dash}`, sm: "none" } }} />
        <Box sx={{ position: "absolute", left: { xs: "50%", sm: "auto" }, right: { xs: "auto", sm: 0 }, bottom: { xs: 0, sm: "auto" }, top: { xs: "auto", sm: "50%" }, transform: { xs: "translate(-50%, 0)", sm: "translate(0, -50%)" }, width: 0, height: 0, borderLeft: { xs: "5px solid transparent", sm: `7px solid ${dash}` }, borderRight: { xs: "5px solid transparent", sm: 0 }, borderTop: { xs: `7px solid ${dash}`, sm: "5px solid transparent" }, borderBottom: { xs: 0, sm: "5px solid transparent" } }} />
      </Box>
    </Box>
  );
}

export function HowItWorks() {
  const t = useTranslations("home");
  const steps = [
    { num: "01", Icon: BasketIcon, title: "how1Title", body: "how1" },
    { num: "02", Icon: TimeIcon, title: "how2Title", body: "how2" },
    { num: "03", Icon: SparkleIcon, title: "how3Title", body: "how3" },
  ] as const;
  return (
    <Box sx={{ position: "relative", overflow: "hidden", py: { xs: 5, sm: 7 }, px: { xs: 2, sm: 4 }, backgroundColor: "#FFF9F6", borderRadius: RADIUS.section }}>
      <Box aria-hidden sx={{ position: "absolute", top: -80, left: -70, width: 210, height: 210, borderRadius: "50%", bgcolor: "rgba(230,203,211,.42)" }} />
      <Box aria-hidden sx={{ position: "absolute", top: "42%", right: -55, width: 130, height: 130, borderRadius: "50%", bgcolor: "rgba(230,203,211,.28)" }} />
      <Box aria-hidden sx={{ position: "absolute", bottom: -90, right: -60, width: 240, height: 240, borderRadius: "50%", bgcolor: "rgba(230,203,211,.34)" }} />
      <Box sx={{ position: "relative", maxWidth: 960, mx: "auto" }}>
        <Typography sx={{ ...typeStyles.eyebrow, mb: 1 }}>
          {t("howEyebrow")}
        </Typography>
        <Typography variant="h4" component="h2" sx={{ ...typeStyles.sectionTitle }}>
          {t("how")}
        </Typography>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 40px 1fr 40px 1fr" }, alignItems: "stretch" }}>
          {steps.map(({ num, Icon, title, body }, i) => (
            <Fragment key={num}>
              {i > 0 && <StepConnector />}
              <Box sx={{ bgcolor: "#fff", border: "1px solid rgba(230,203,211,.9)", borderRadius: RADIUS.card, boxShadow: "0 2px 10px rgba(65,1,49,.04)", px: { xs: 2.5, sm: 2 }, py: { xs: 3, sm: 3.5 }, textAlign: "center", ...rise(i * 2) }}>
                <Typography sx={{ fontSize: "2rem", fontWeight: 500, lineHeight: 1, letterSpacing: ".04em", color: "#bd8fa3" }}>{num}</Typography>
                <Box sx={{ width: 52, height: 52, mx: "auto", my: 1.75, borderRadius: "50%", display: "grid", placeItems: "center", bgcolor: "rgba(230,203,211,.32)", border: "1px solid rgba(230,203,211,.9)", color: "#AE2168" }}>
                  <Icon sx={{ fontSize: 24 }} />
                </Box>
                <Typography sx={{ ...typeStyles.cardTitle, mb: 0.5 }}>{t(title)}</Typography>
                <Typography sx={{ ...typeStyles.small, color: "text.secondary" }}>{t(body)}</Typography>
              </Box>
            </Fragment>
          ))}
        </Box>
      </Box>
    </Box>
  );
}
