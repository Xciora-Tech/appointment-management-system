"use client";
import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Box, Button, Card, CardActionArea, CardContent, IconButton, MenuItem, Stack, Tab, Tabs, TextField, Typography } from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import LogoutIcon from "@mui/icons-material/Logout";
import AddIcon from "@mui/icons-material/AddCircle";
import UpcomingIcon from "@mui/icons-material/EventAvailable";
import PastIcon from "@mui/icons-material/History";
import CancelledIcon from "@mui/icons-material/EventBusy";
import ChevronIcon from "@mui/icons-material/ChevronRight";
import { PersonAvatar } from "@/components/art/Illustrations";
import { useFormat, useLocalized, useSetLocale } from "@/components/common/i18n";
import { BRAND_GRADIENT, hoverLift, rise } from "@/components/common/theme";
import { EmptyState, FormDialog, Loading, StatusChip } from "@/components/common/ui";
import { SignIn } from "@/components/customer/SignIn";
import { LOCALE_NAMES, LOCALES } from "@/i18n/config";
import { useGet, useSend, useSession } from "@/redux/hooks";
import { toLocal } from "@/lib/time";
import type { AppointmentView, CustomerView, PublicData } from "@/types";

function Profile({ me, onClose }: { me: CustomerView; onClose: () => void }) {
  const t = useTranslations("my");
  const c = useTranslations("common");
  const setLocale = useSetLocale();
  const [send] = useSend();
  const [form, setForm] = useState({ name: me.name, email: me.email, language: me.language });
  return (
    <FormDialog title={t("myProfile")} onClose={onClose} onSubmit={async () => { await send("me", form, "PATCH"); setLocale(form.language); }}>
      <TextField label={c("name")} required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      <TextField label={c("phone")} value={me.phone} disabled />
      <TextField label={t("emailOptional")} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
      <TextField select label={c("language")} value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value as "en" | "bn" })}>
        {LOCALES.map((l) => <MenuItem key={l} value={l}>{LOCALE_NAMES[l]}</MenuItem>)}
      </TextField>
    </FormDialog>
  );
}

export function MyBookings({ data }: { data: PublicData }) {
  const t = useTranslations("my");
  const c = useTranslations("common");
  const f = useFormat();
  const local = useLocalized();
  const session = useSession("customer");
  const me = useGet<CustomerView>(session.signedIn ? "me" : null);
  const list = useGet<AppointmentView[]>(session.signedIn ? "me/appointments" : null);
  const [tab, setTab] = useState<"upcoming" | "past" | "cancelled">("upcoming");
  const [editing, setEditing] = useState(false);
  const [now] = useState(() => Date.now());

  if (!session.ready) return <Loading />;
  if (!session.signedIn) return <Card sx={rise()}><CardContent><SignIn googleEnabled={data.googleEnabled} /></CardContent></Card>;

  const group = (a: AppointmentView) =>
    a.status === "cancelled" ? "cancelled" : a.status === "completed" || a.status === "no_show" || Date.parse(a.endAt) < now ? "past" : "upcoming";
  const shown = (list.data ?? []).filter((a) => group(a) === tab);
  if (tab === "upcoming") shown.reverse();
  const name = me.data?.name || me.data?.phone || "";

  return (
    <Stack spacing={2}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, p: 2, borderRadius: 5, background: BRAND_GRADIENT, color: "#fff", ...rise() }}>
        <PersonAvatar name={name} size={52} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h6" noWrap>{t("hello", { name })}</Typography>
          <Typography variant="body2" sx={{ opacity: 0.85 }}>{me.data?.phone}</Typography>
        </Box>
        <IconButton color="inherit" aria-label={t("profile")} disabled={!me.data} onClick={() => setEditing(true)}><EditIcon /></IconButton>
        <IconButton color="inherit" aria-label={c("signOut")} onClick={session.signOut}><LogoutIcon /></IconButton>
      </Box>
      <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="fullWidth">
        <Tab value="upcoming" icon={<UpcomingIcon />} label={t("upcoming")} />
        <Tab value="past" icon={<PastIcon />} label={t("past")} />
        <Tab value="cancelled" icon={<CancelledIcon />} label={t("cancelled")} />
      </Tabs>
      {!list.data && <Loading error={list.error} />}
      {list.data && !shown.length && <EmptyState text={t("empty")} />}
      {shown.map((a, i) => {
        const date = toLocal(new Date(a.startAt)).date;
        return (
          <Card key={a.id} sx={{ ...rise(i), ...hoverLift }}>
            <CardActionArea component={Link} href={`/m/${a.token}`} sx={{ display: "flex", alignItems: "stretch", gap: 1.5, p: 1.5 }}>
              <Stack sx={{ width: 62, borderRadius: 3, background: BRAND_GRADIENT, color: "#fff", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Typography variant="h5" component="span">{f.day(date, { day: "numeric" })}</Typography>
                <Typography variant="caption">{f.day(date, { month: "short" })}</Typography>
              </Stack>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontWeight: 700 }}>{f.weekday(new Date(`${date}T00:00:00Z`).getUTCDay(), "long")} · {f.time(a.startAt)}</Typography>
                <Typography variant="body2" noWrap>{a.lines.map((l) => local(l.name, l.nameBn)).join(", ")}</Typography>
                <Typography variant="caption" color="text.secondary" component="div">{a.stylistName} · {f.money(a.totals.total, data.business.currencySymbol)} · {a.code}</Typography>
                <Box sx={{ mt: 0.5 }}><StatusChip status={a.status} /></Box>
              </Box>
              <ChevronIcon color="disabled" sx={{ alignSelf: "center" }} />
            </CardActionArea>
          </Card>
        );
      })}
      <Button variant="contained" size="large" startIcon={<AddIcon />} component={Link} href="/">{t("bookNew")}</Button>
      {editing && me.data && <Profile me={me.data} onClose={() => setEditing(false)} />}
    </Stack>
  );
}
