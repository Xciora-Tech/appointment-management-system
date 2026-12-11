"use client";
import { cdn } from "@/lib/cloudinary";
import { useTranslations } from "next-intl";
import { Fragment } from "react";
import { Box, Button, Chip, Stack, Typography } from "@mui/material";
import ArrowIcon from "@mui/icons-material/ArrowDownward";
import BasketIcon from "@mui/icons-material/ShoppingBasketOutlined";
import TimeIcon from "@mui/icons-material/ScheduleOutlined";
import SparkleIcon from "@mui/icons-material/AutoAwesomeOutlined";
import { HeroArt } from "@/components/art/Illustrations";
import { useLocalized } from "@/components/common/i18n";
import { rise } from "@/components/common/theme";
import type { Business } from "@/lib/salon-template";

const blob = (top: string, left: string, color: string, delay: string) => (
  <Box aria-hidden sx={{ position: "absolute", top, left, width: 220, height: 220, borderRadius: "50%", bgcolor: color, filter: "blur(50px)", opacity: 0.45, animation: "drift 11s ease-in-out infinite", animationDelay: delay }} />
);

export function Hero({ business, onStart }: { business: Business; onStart: () => void }) {
  const t = useTranslations("home");
  const local = useLocalized();
  return (
    <>
      {blob("-80px", "-60px", "#ff9a8b", "0s")}
      {blob("60%", "55%", "#ffd98a", "-4s")}
      <Box sx={{ position: "relative", display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1.15fr 1fr" }, gap: 2, alignItems: "center", p: { xs: 4, sm: 6 }, backgroundColor: "#E6CBD3", borderRadius: 2, boxShadow: "0 4px 30px rgba(0, 0, 0, 0.1)", backdropFilter: "blur(10.5px)", WebkitBackdropFilter: "blur(10.5px)", border: "1px solid rgba(230, 203, 211, 0.6)" }}>
        <Stack spacing={2} sx={{ alignItems: "flex-start" }}>
          <Chip label={t("badge")} size="small" icon={<Box className="pulse" component="span" sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: "#7dffb0" }} />}
            sx={{ bgcolor: "rgba(255,255,255,.35)", color: "primary.dark", backdropFilter: "blur(12px)", border: "1px solid rgba(255,255,255,.45)", boxShadow: "0 4px 12px rgba(0,0,0,.08)", fontWeight: 700, "& .MuiChip-icon": { ml: 1 } }} />
          <Typography variant="h3" component="h1" sx={{ color: "primary.dark", fontSize: { xs: "2.1rem", sm: "2.9rem" }, lineHeight: 1.15 }}>
            {t("title")} <Box component="span" sx={{ color: "#AE2168", display: "block", fontStyle: "italic" }}>{t("titleAccent")}</Box>
          </Typography>
          <Typography sx={{ opacity: 0.9 }}>{local(business.tagline, business.taglineBn) || t("tagline")}</Typography>
          <Button size="large" onClick={onStart} endIcon={<ArrowIcon />} sx={{ bgcolor: "primary.dark", color: "#fff", fontWeight: 700, px: 3.5, "&:hover": { bgcolor: "#5b1140", transform: "translateY(-2px)", boxShadow: "0 10px 24px rgba(0,0,0,.25)" } }}>
            {t("cta")}
          </Button>
        </Stack>
        {business.coverImage ? (
          <Box component="img" src={cdn(business.coverImage, { w: 640 })} alt={business.name} sx={{ width: "100%", maxHeight: 300, objectFit: "cover", borderRadius: "160px 160px 20px 20px", border: "6px solid rgba(255,255,255,.3)" }} />
        ) : (
          <HeroArt sx={{ width: "100%", maxWidth: 360, justifySelf: "center" }} />
        )}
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
    <Box sx={{ position: "relative", overflow: "hidden", py: { xs: 5, sm: 7 }, px: { xs: 2, sm: 4 }, backgroundColor: "#FFF9F6", borderRadius: 3 }}>
      <Box aria-hidden sx={{ position: "absolute", top: -80, left: -70, width: 210, height: 210, borderRadius: "50%", bgcolor: "rgba(230,203,211,.42)" }} />
      <Box aria-hidden sx={{ position: "absolute", top: "42%", right: -55, width: 130, height: 130, borderRadius: "50%", bgcolor: "rgba(230,203,211,.28)" }} />
      <Box aria-hidden sx={{ position: "absolute", bottom: -90, right: -60, width: 240, height: 240, borderRadius: "50%", bgcolor: "rgba(230,203,211,.34)" }} />
      <Box sx={{ position: "relative", maxWidth: 960, mx: "auto" }}>
        <Typography sx={{ textAlign: "center", fontSize: 12, fontWeight: 700, letterSpacing: ".18em", textTransform: "uppercase", color: "#AE2168", mb: 1 }}>
          {t("howEyebrow")}
        </Typography>
        <Typography variant="h4" component="h2" sx={{ textAlign: "center", color: "#410131", fontSize: { xs: "1.65rem", sm: "2.1rem" }, mb: { xs: 3, sm: 4.5 } }}>
          {t("how")}
        </Typography>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 40px 1fr 40px 1fr" }, alignItems: "stretch" }}>
          {steps.map(({ num, Icon, title, body }, i) => (
            <Fragment key={num}>
              {i > 0 && <StepConnector />}
              <Box sx={{ bgcolor: "#fff", border: "1px solid rgba(230,203,211,.9)", borderRadius: "20px", boxShadow: "0 2px 10px rgba(65,1,49,.04)", px: { xs: 2.5, sm: 2 }, py: { xs: 3, sm: 3.5 }, textAlign: "center", ...rise(i * 2) }}>
                <Typography sx={{ fontSize: "2rem", fontWeight: 500, lineHeight: 1, letterSpacing: ".04em", color: "#bd8fa3" }}>{num}</Typography>
                <Box sx={{ width: 52, height: 52, mx: "auto", my: 1.75, borderRadius: "50%", display: "grid", placeItems: "center", bgcolor: "rgba(230,203,211,.32)", border: "1px solid rgba(230,203,211,.9)", color: "#AE2168" }}>
                  <Icon sx={{ fontSize: 24 }} />
                </Box>
                <Typography sx={{ fontWeight: 700, color: "#410131", fontSize: "1rem", mb: 0.5 }}>{t(title)}</Typography>
                <Typography variant="body2" sx={{ color: "text.secondary", lineHeight: 1.6 }}>{t(body)}</Typography>
              </Box>
            </Fragment>
          ))}
        </Box>
      </Box>
    </Box>
  );
}
