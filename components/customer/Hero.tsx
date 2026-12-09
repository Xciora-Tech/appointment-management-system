"use client";
import { cdn } from "@/lib/cloudinary";
import { useTranslations } from "next-intl";
import { Box, Button, Chip, Stack, Typography } from "@mui/material";
import BoltIcon from "@mui/icons-material/Bolt";
import LockClockIcon from "@mui/icons-material/LockClock";
import PaymentsIcon from "@mui/icons-material/Payments";
import ArrowIcon from "@mui/icons-material/ArrowDownward";
import ListIcon from "@mui/icons-material/Spa";
import TimeIcon from "@mui/icons-material/Schedule";
import HappyIcon from "@mui/icons-material/AutoAwesome";
import { HeroArt } from "@/components/art/Illustrations";
import { useLocalized } from "@/components/common/i18n";
import { BRAND_GRADIENT, hoverLift, rise } from "@/components/common/theme";
import type { Business } from "@/lib/salon-template";

const blob = (top: string, left: string, color: string, delay: string) => (
  <Box aria-hidden sx={{ position: "absolute", top, left, width: 220, height: 220, borderRadius: "50%", bgcolor: color, filter: "blur(50px)", opacity: 0.45, animation: "drift 11s ease-in-out infinite", animationDelay: delay }} />
);

export function Hero({ business, onStart }: { business: Business; onStart: () => void }) {
  const t = useTranslations("home");
  const local = useLocalized();
  return (
    <Box sx={{ position: "relative", overflow: "hidden", borderRadius: 6, background: BRAND_GRADIENT, color: "#fff", p: { xs: 3, sm: 4.5 }, ...rise() }}>
      {blob("-80px", "-60px", "#ff9a8b", "0s")}
      {blob("60%", "55%", "#ffd98a", "-4s")}
      <Box sx={{ position: "relative", display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1.15fr 1fr" }, gap: 2, alignItems: "center" }}>
        <Stack spacing={2} sx={{ alignItems: "flex-start" }}>
          <Chip label={t("badge")} size="small" icon={<Box className="pulse" component="span" sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: "#7dffb0" }} />}
            sx={{ bgcolor: "rgba(255,255,255,.16)", color: "#fff", "& .MuiChip-icon": { ml: 1 } }} />
          <Typography variant="h3" component="h1" sx={{ fontSize: { xs: "2.1rem", sm: "2.9rem" }, lineHeight: 1.15 }}>
            {t("title")} <Box component="span" sx={{ color: "#ffd98a", display: "block", fontStyle: "italic" }}>{t("titleAccent")}</Box>
          </Typography>
          <Typography sx={{ opacity: 0.9 }}>{local(business.tagline, business.taglineBn) || t("tagline")}</Typography>
          <Button size="large" onClick={onStart} endIcon={<ArrowIcon />} sx={{ bgcolor: "#fff", color: "primary.dark", px: 3.5, "&:hover": { bgcolor: "#fff4ec", transform: "translateY(-2px)", boxShadow: "0 10px 24px rgba(0,0,0,.25)" } }}>
            {t("cta")}
          </Button>
        </Stack>
        {business.coverImage ? (
          <Box component="img" src={cdn(business.coverImage, { w: 640 })} alt={business.name} sx={{ width: "100%", maxHeight: 300, objectFit: "cover", borderRadius: "160px 160px 20px 20px", border: "6px solid rgba(255,255,255,.3)" }} />
        ) : (
          <HeroArt sx={{ width: "100%", maxWidth: 360, justifySelf: "center" }} />
        )}
      </Box>
      <Stack direction="row" useFlexGap sx={{ position: "relative", flexWrap: "wrap", gap: 1, mt: 2 }}>
        {([["featureLive", BoltIcon], ["featureHold", LockClockIcon], ["featurePay", PaymentsIcon]] as const).map(([key, Icon], i) => (
          <Chip key={key} icon={<Icon />} label={t(key)} sx={{ bgcolor: "rgba(255,255,255,.14)", color: "#fff", "& .MuiChip-icon": { color: "#ffd98a" }, ...rise(i + 3) }} />
        ))}
      </Stack>
    </Box>
  );
}

export function HowItWorks() {
  const t = useTranslations("home");
  const steps = [[ListIcon, "how1"], [TimeIcon, "how2"], [HappyIcon, "how3"]] as const;
  return (
    <Box>
      <Typography variant="h5" component="h2" sx={{ mb: 1.5, textAlign: "center" }}>{t("how")}</Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" }, gap: 1.5 }}>
        {steps.map(([Icon, key], i) => (
          <Box key={key} sx={{ p: 2, borderRadius: 5, bgcolor: "#fff", border: 1, borderColor: "divider", display: "flex", flexDirection: { xs: "row", sm: "column" }, alignItems: "center", gap: 1.5, textAlign: { sm: "center" }, ...rise(i), ...hoverLift }}>
            <Box sx={{ width: 52, height: 52, borderRadius: "50%", background: BRAND_GRADIENT, color: "#fff", display: "grid", placeItems: "center", flexShrink: 0 }}><Icon /></Box>
            <Box>
              <Typography sx={{ fontWeight: 700 }}>{t(`${key}Title`)}</Typography>
              <Typography variant="body2" color="text.secondary">{t(key)}</Typography>
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
