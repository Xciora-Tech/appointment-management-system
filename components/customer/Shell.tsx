"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { AppBar, Box, Button, Stack, Toolbar, Typography } from "@mui/material";
import EventIcon from "@mui/icons-material/EventAvailable";
import PlaceIcon from "@mui/icons-material/Place";
import PhoneIcon from "@mui/icons-material/Call";
import ClockIcon from "@mui/icons-material/AccessTime";
import ShieldIcon from "@mui/icons-material/VerifiedUser";
import { Brand } from "@/components/art/Logo";
import { LanguageSwitcher, useFormat, useLocalized } from "@/components/common/i18n";
import { BRAND_GRADIENT, gutter, typeStyles } from "@/components/common/theme";
import { Loading } from "@/components/common/ui";
import { BackgroundShapes } from "@/components/common/BackgroundShapes";
import { useGet } from "@/redux/hooks";
import type { PublicData } from "@/types";

function Footer({ data, flush }: { data: PublicData; flush?: boolean }) {
  const t = useTranslations("shell");
  const f = useFormat();
  const local = useLocalized();
  const { business } = data;
  const line = (icon: React.ReactNode, text: React.ReactNode) => (
    <Stack direction="row" sx={{ gap: 1, alignItems: "flex-start" }}>{icon}<Typography sx={{ ...typeStyles.small, color: "inherit" }}>{text}</Typography></Stack>
  );
  return (
    <Box component="footer" className="no-print" sx={{ background: BRAND_GRADIENT, color: "#fff", mt: flush ? 0 : 4, pt: 4, pb: 6 }}>
      <Box sx={{ ...gutter, display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" }, gap: 3 }}>
        <Stack spacing={1}>
          <Brand name={business.name} logo={business.logo} />
          {line(<ShieldIcon fontSize="small" />, t("madeWith"))}
        </Stack>
        <Stack spacing={1}>
          <Typography variant="h6" sx={{ ...typeStyles.subheading, color: "inherit" }}>{t("visit")}</Typography>
          {business.address && line(<PlaceIcon fontSize="small" />, business.address)}
          {business.phone && line(<PhoneIcon fontSize="small" />, <a href={`tel:${business.phone}`} style={{ color: "inherit" }}>{business.phone}</a>)}
        </Stack>
        <Stack spacing={1}>
          <Typography variant="h6" sx={{ ...typeStyles.subheading, color: "inherit" }}>{t("hours")}</Typography>
          {line(<ClockIcon fontSize="small" />, `${f.minutes(business.openMin)} – ${f.minutes(business.closeMin)}`)}
          {business.weeklyOffDays.length > 0 && <Typography sx={{ ...typeStyles.small, color: "inherit" }}>{t("closedOn", { days: business.weeklyOffDays.map((d) => f.weekday(d, "long")).join(", ") })}</Typography>}
          <Typography variant="caption" sx={{ opacity: 0.85 }}>{local(business.policyText, business.policyTextBn)}</Typography>
        </Stack>
      </Box>
    </Box>
  );
}

export function CustomerShell({ children, wide, fill }: { children: (data: PublicData) => React.ReactNode; wide?: boolean; fill?: boolean }) {
  const pathname = usePathname();
  const t = useTranslations("shell");
  const { data, error } = useGet<PublicData>("public");
  return (
    <Box sx={{ position: "relative", overflow: "hidden", minHeight: "100dvh", display: "flex", flexDirection: "column", background: "#fefbf6", isolation: "isolate" }}>
      {pathname !== "/" && <BackgroundShapes />}
      <AppBar position="sticky" color="inherit" elevation={0} className="no-print" sx={{ bgcolor: "rgba(255,255,255,.82)", backdropFilter: "blur(14px)", borderBottom: 1, borderColor: "divider" }}>
        <Box sx={gutter}>
          <Toolbar disableGutters sx={{ gap: 0.5 }}>
            <Box component={Link} href="/" aria-label={t("home")} sx={{ flex: 1, minWidth: 0, color: "inherit", textDecoration: "none" }}>
              <Brand name={data?.business.name} logo={data?.business.logo} size={36} />
            </Box>
            <LanguageSwitcher color="primary" />
            <Button size="small" variant="outlined" component={Link} href="/my" aria-label={t("myBookings")} sx={{ whiteSpace: "nowrap", minWidth: 0, px: 1.25 }}>
              <EventIcon fontSize="small" />
              <Box component="span" sx={{ display: { xs: "none", sm: "inline" }, ml: 0.75 }}>{t("myBookings")}</Box>
            </Button>
          </Toolbar>
        </Box>
      </AppBar>
      <Box
        component="main"
        sx={fill ? { flex: 1, width: "100%" } : { ...gutter, py: 5, flex: 1 }}
      >
        {/* Forms and bookings stay a readable width; the booking page itself uses the full width. */}
        <Box
          sx={{
            maxWidth: wide ? "none" : 720,
            mx: "auto",
            ...(fill ? { width: "100%" } : {}),
          }}
        >
          {data ? children(data) : <Loading error={error} />}
        </Box>
      </Box>
      {data && <Footer data={data} flush={fill} />}
    </Box>
  );
}
