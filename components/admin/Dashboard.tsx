"use client";
import { useTranslations } from "next-intl";
import { Alert, Box, Card, CardContent, Grid, Stack, Typography } from "@mui/material";
import EventIcon from "@mui/icons-material/EventNote";
import MoneyIcon from "@mui/icons-material/Payments";
import DoneIcon from "@mui/icons-material/TaskAlt";
import TrendIcon from "@mui/icons-material/TrendingUp";
import { useAdmin } from "@/components/admin/AdminShell";
import { AppointmentList } from "@/components/admin/AppointmentTable";
import { PrintButton, PrintHeader } from "@/components/common/Print";
import { HeroArt } from "@/components/art/Illustrations";
import { useFormat } from "@/components/common/i18n";
import { BRAND_GRADIENT, hoverLift, rise } from "@/components/common/theme";
import { Loading, STATUS_STYLE } from "@/components/common/ui";
import { useGet } from "@/redux/hooks";
import { STATUSES } from "@/lib/policy";
import { toLocal } from "@/lib/time";
import type { DashboardData } from "@/types";

export function Stat({ label, value, icon, color = "#8b2252", index = 0 }: { label: string; value: React.ReactNode; icon?: React.ReactNode; color?: string; index?: number }) {
  return (
    <Grid size={{ xs: 6, lg: 3 }}>
      <Card sx={{ height: "100%", ...rise(index), ...hoverLift }}>
        <CardContent sx={{ p: 2 }}>
          {icon && <Box sx={{ width: 40, height: 40, borderRadius: 3, display: "grid", placeItems: "center", mb: 1, color, bgcolor: `${color}18` }}>{icon}</Box>}
          <Typography variant="body2" color="text.secondary">{label}</Typography>
          <Typography variant="h5" component="p" sx={{ overflowWrap: "anywhere" }}>{value}</Typography>
        </CardContent>
      </Card>
    </Grid>
  );
}

export function Dashboard() {
  const t = useTranslations("admin.dashboard");
  const status = useTranslations("status");
  const f = useFormat();
  const { me } = useAdmin();
  const { data, error } = useGet<DashboardData>("admin/dashboard", { pollingInterval: 60_000 });
  if (!data) return <Loading error={error} />;
  const hour = Math.floor(toLocal(new Date()).minutes / 60);
  const total = data.appointments.length;
  return (
    <Stack spacing={2.5}>
      <PrintHeader subtitle={f.day(data.date, { day: "numeric", month: "long", year: "numeric" })} />
      <Box className="no-print" sx={{ borderRadius: 6, background: BRAND_GRADIENT, color: "#fff", p: { xs: 2.5, sm: 3 }, display: "flex", alignItems: "center", overflow: "hidden", ...rise() }}>
        <Box sx={{ flex: 1 }}>
          <Typography variant="h4" component="h1" sx={{ fontSize: { xs: "1.5rem", sm: "2rem" } }}>{t(hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening", { name: me.name })}</Typography>
          <Typography sx={{ opacity: 0.9 }}>{t("today")}</Typography>
          <Typography variant="body2" sx={{ opacity: 0.75, mt: 0.5 }}>{f.day(data.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</Typography>
        </Box>
        <HeroArt sx={{ width: 170, my: -4, display: { xs: "none", sm: "block" } }} />
      </Box>
      {data.failedMessages > 0 && <Alert severity="warning">{t("failed", { count: data.failedMessages })}</Alert>}
      <Grid container spacing={1.5}>
        <Stat index={1} label={t("appointments")} value={f.number(total)} icon={<EventIcon />} />
        {!data.scoped && <Stat index={2} label={t("collected")} value={f.money(data.collected - data.refunded)} icon={<MoneyIcon />} color="#2e8b57" />}
        <Stat index={3} label={t("completedValue")} value={f.money(data.completedValue)} icon={<DoneIcon />} color="#b87a22" />
        <Stat index={4} label={t("expected")} value={f.money(data.expected)} icon={<TrendIcon />} color="#2f7fc1" />
      </Grid>
      {total > 0 && (
        <Card sx={rise(5)}>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 1.5 }}>{t("breakdown")}</Typography>
            <Box sx={{ display: "flex", height: 14, borderRadius: 99, overflow: "hidden", gap: "2px" }}>
              {STATUSES.filter((s) => data.counts[s]).map((s) => <Box key={s} sx={{ flex: data.counts[s], bgcolor: STATUS_STYLE[s].hex }} />)}
            </Box>
            <Stack direction="row" useFlexGap sx={{ flexWrap: "wrap", gap: 2, mt: 1.5 }}>
              {STATUSES.filter((s) => data.counts[s]).map((s) => (
                <Stack key={s} direction="row" sx={{ gap: 0.75, alignItems: "center" }}>
                  <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: STATUS_STYLE[s].hex }} />
                  <Typography variant="body2">{status(s)}: <b>{f.number(data.counts[s]!)}</b></Typography>
                </Stack>
              ))}
            </Stack>
          </CardContent>
        </Card>
      )}
      <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", gap: 1 }}>
        <Typography variant="h6">{t(data.scoped ? "myDay" : "schedule")}</Typography>
        <Box className="no-print"><PrintButton title={`${t("schedule")} ${data.date}`} /></Box>
      </Stack>
      <AppointmentList items={data.appointments} />
    </Stack>
  );
}
