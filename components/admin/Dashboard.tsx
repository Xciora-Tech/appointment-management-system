"use client";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { Alert, Avatar, Box, Card, CardActionArea, CardContent, Grid, Stack, Typography } from "@mui/material";
import EventIcon from "@mui/icons-material/EventNote";
import MoneyIcon from "@mui/icons-material/Payments";
import DoneIcon from "@mui/icons-material/TaskAlt";
import TrendIcon from "@mui/icons-material/TrendingUp";
import { useAdmin } from "@/components/admin/AdminShell";
import { AppointmentList } from "@/components/admin/AppointmentTable";
import { PrintButton, PrintHeader } from "@/components/common/Print";
import { HeroArt } from "@/components/art/Illustrations";
import { useFormat, useLocalized } from "@/components/common/i18n";
import { hoverLift, rise } from "@/components/common/theme";
import { Loading, PageTitle, STATUS_STYLE, StatusChip } from "@/components/common/ui";
import { useGet } from "@/redux/hooks";
import { STATUSES } from "@/lib/policy";
import { toLocal } from "@/lib/time";
import type { AppointmentView, DashboardData } from "@/types";

export function Stat({ label, value, icon, color = "#8b2252", index = 0 }: { label: string; value: React.ReactNode; icon?: React.ReactNode; color?: string; index?: number }) {
  return (
    <Grid size={{ xs: 6, lg: 3 }}>
      <Card sx={{ height: "100%", position: "relative", overflow: "hidden", background: "rgba(255,255,255,.64)", borderColor: "rgba(139,34,82,.07)", boxShadow: "none", ...rise(index), ...hoverLift }}>
        <CardContent sx={{ p: { xs: 1.25, sm: 1.5 }, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: .5 }}>{label}</Typography>
            <Typography variant="h5" component="p" sx={{ overflowWrap: "anywhere", fontWeight: 800, lineHeight: 1.1 }}>{value}</Typography>
          </Box>
          {icon && <Box sx={{ width: 34, height: 34, borderRadius: 1.5, flex: "none", display: "grid", placeItems: "center", color, bgcolor: `${color}12`, "& svg": { fontSize: 19 } }}>{icon}</Box>}
        </CardContent>
      </Card>
    </Grid>
  );
}

function DashboardAppointments({ items }: { items: AppointmentView[] }) {
  const f = useFormat();
  const local = useLocalized();
  if (!items.length) return <AppointmentList items={items} />;
  return <Stack spacing={1}>
    {items.map((a, i) => (
      <Card key={a.id} sx={{ overflow: "hidden", background: "rgba(255,255,255,.58)", borderColor: "rgba(139,34,82,.07)", boxShadow: "none", ...rise(i) }}>
        <CardActionArea component={Link} href={`/admin/appointments/${a.id}`} sx={{ p: { xs: 1.25, sm: 1.5 } }}>
          <Stack direction="row" sx={{ alignItems: "center", gap: { xs: 1.25, sm: 1.75 } }}>
            <Avatar sx={{ width: 36, height: 36, bgcolor: "rgba(139,34,82,.07)", color: "primary.main", fontWeight: 700 }}>{a.customerName.trim().charAt(0).toUpperCase()}</Avatar>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontWeight: 700, lineHeight: 1.25 }}>{a.customerName}</Typography>
              <Typography variant="body2" color="text.secondary" noWrap>{a.lines.map((line) => local(line.name, line.nameBn)).join(" · ")}</Typography>
              <Typography variant="caption" color="text.secondary">{a.code} · {a.stylistName}</Typography>
            </Box>
            <Box sx={{ display: { xs: "none", sm: "block" }, textAlign: "right", minWidth: 150 }}>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>{f.dateTime(a.startAt)}</Typography>
              <Typography variant="body2" sx={{ fontWeight: 800, color: "text.primary" }}>{f.money(a.totals.total)}</Typography>
            </Box>
            <Box sx={{ display: { xs: "none", sm: "block" } }}><StatusChip status={a.status} /></Box>
          </Stack>
          <Stack direction="row" sx={{ display: { xs: "flex", sm: "none" }, justifyContent: "space-between", mt: 1, pl: "54px" }}>
            <Typography variant="caption" color="text.secondary">{f.dateTime(a.startAt)}</Typography>
            <Typography variant="body2" sx={{ fontWeight: 800 }}>{f.money(a.totals.total)}</Typography>
          </Stack>
        </CardActionArea>
      </Card>
    ))}
  </Stack>;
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
      <PageTitle className="no-print" eyebrow={f.day(data.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} title={t(hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening", { name: me.name })} subtitle={t("today")} illustration={<HeroArt sx={{ width: 150, my: -3, mr: 1, display: { xs: "none", sm: "block" }, opacity: .82, filter: "drop-shadow(0 8px 14px rgba(65,1,49,.08))" }} />} />
      {data.failedMessages > 0 && <Alert severity="warning">{t("failed", { count: data.failedMessages })}</Alert>}
      <Grid container spacing={1.5}>
        <Stat index={1} label={t("appointments")} value={f.number(total)} icon={<EventIcon />} />
        {!data.scoped && <Stat index={2} label={t("collected")} value={f.money(data.collected - data.refunded)} icon={<MoneyIcon />} color="#2e8b57" />}
        <Stat index={3} label={t("completedValue")} value={f.money(data.completedValue)} icon={<DoneIcon />} color="#b87a22" />
        <Stat index={4} label={t("expected")} value={f.money(data.expected)} icon={<TrendIcon />} color="#2f7fc1" />
      </Grid>
      {total > 0 && (
        <Box sx={{ ...rise(5), py: 1.5, px: { xs: 1.5, sm: 2 }, borderTop: "1px solid rgba(139,34,82,.1)", borderBottom: "1px solid rgba(139,34,82,.1)" }}>
            <Stack direction={{ xs: "column", sm: "row" }} sx={{ alignItems: { xs: "stretch", sm: "center" }, gap: { xs: 1.25, sm: 2.5 } }}>
              <Stack sx={{ minWidth: { sm: 160 } }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.2 }}>{t("breakdown")}</Typography>
                <Typography variant="caption" color="text.secondary">{f.number(total)} {t("appointments").toLowerCase()}</Typography>
              </Stack>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Box role="img" aria-label={t("breakdown")} sx={{ display: "flex", height: 6, borderRadius: 99, overflow: "hidden", gap: "2px", bgcolor: "rgba(42,22,34,.05)" }}>
                  {STATUSES.filter((s) => data.counts[s]).map((s) => <Box key={s} sx={{ flex: data.counts[s], bgcolor: STATUS_STYLE[s].hex }} />)}
                </Box>
                <Stack direction="row" useFlexGap sx={{ flexWrap: "wrap", gap: { xs: 1.25, sm: 2 }, mt: 1 }}>
                  {STATUSES.filter((s) => data.counts[s]).map((s) => (
                    <Stack key={s} direction="row" sx={{ gap: 0.6, alignItems: "center" }}>
                      <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: STATUS_STYLE[s].hex }} />
                      <Typography variant="caption" color="text.secondary">{status(s)} <b>{f.number(data.counts[s]!)}</b></Typography>
                    </Stack>
                  ))}
                </Stack>
              </Box>
            </Stack>
        </Box>
      )}
      <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", gap: 1 }}>
        <Typography variant="h6">{t(data.scoped ? "myDay" : "schedule")}</Typography>
        <Box className="no-print"><PrintButton title={`${t("schedule")} ${data.date}`} /></Box>
      </Stack>
      <DashboardAppointments items={data.appointments} />
    </Stack>
  );
}
