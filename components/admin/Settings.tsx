"use client";
import { ImageUpload } from "@/components/common/ImageUpload";
import { useTranslations } from "next-intl";
import { useFormat } from "@/components/common/i18n";
import SettingsIcon from "@mui/icons-material/Settings";
import StoreIcon from "@mui/icons-material/Storefront";
import ChatIcon from "@mui/icons-material/Chat";
import SmsIcon from "@mui/icons-material/Sms";
import { useState } from "react";
import { Alert, Box, Button, Card, CardContent, Checkbox, FormControlLabel, FormGroup, Grid, Stack, Switch, Tab, Tabs, TextField, Typography } from "@mui/material";
import { useAdmin } from "@/components/admin/AdminShell";
import { Loading, PageTitle, useAction } from "@/components/common/ui";
import { rise } from "@/components/common/theme";
import { useGet, useSend } from "@/redux/hooks";
import { fromHhmm, hhmm } from "@/lib/time";
import type { Business, Templates } from "@/lib/salon-template";
import type { ProvidersView, SettingsData } from "@/types";

/** Shrinks the picked image so it fits comfortably in the database. */

function BusinessForm({ initial }: { initial: Business }) {
  const t = useTranslations("admin.settings");
  const c = useTranslations("common");
  const fmt = useFormat();
  const { can } = useAdmin();
  const [send, busy] = useSend();
  const act = useAction();
  const [f, setF] = useState(initial);
  const [holidays, setHolidays] = useState(initial.holidays.map((h) => `${h.date} ${h.name}`).join("\n"));
  const set = (patch: Partial<Business>) => setF((current) => ({ ...current, ...patch }));
  const text = (k: "taglineBn" | "policyTextBn" | "name" | "tagline" | "phone" | "email" | "address" | "bkashNumber" | "nagadNumber" | "adminAlertPhone" | "policyText" | "currencySymbol", label: string) => (
    <TextField label={label} value={f[k]} onChange={(e) => set({ [k]: e.target.value })} />
  );
  const num = (k: "taxPercent" | "minNoticeMin" | "windowDays" | "slotStepMin" | "holdMinutes", label: string) => (
    <TextField label={label} type="number" value={f[k]} onChange={(e) => set({ [k]: Number(e.target.value) })} />
  );
  const time = (k: "openMin" | "closeMin", label: string) => (
    <TextField label={label} type="time" value={hhmm(f[k])} onChange={(e) => set({ [k]: fromHhmm(e.target.value) })} slotProps={{ inputLabel: { shrink: true } }} />
  );
  const panel = (title: string, children: React.ReactNode) => <Card variant="outlined" sx={{ height: "100%", borderColor: "rgba(139,34,82,.1)", bgcolor: "rgba(255,255,255,.58)", boxShadow: "none" }}><CardContent sx={{ p: { xs: 1.5, sm: 2 }, "&:last-child": { pb: { xs: 1.5, sm: 2 } } }}><Typography variant="subtitle1" sx={{ color: "#410131", fontWeight: 700, mb: 1.5 }}>{title}</Typography>{children}</CardContent></Card>;
  return (
    <Stack spacing={1.5} component="form" onSubmit={(e: React.FormEvent) => {
      e.preventDefault();
      const list = holidays.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => ({ date: l.slice(0, 10), name: l.slice(10).trim() }));
      void act(() => send("admin/settings", { business: { ...f, holidays: list } }, "PUT"), t("settingsSaved"));
    }}>
      <Grid container spacing={1.5}>
        <Grid size={{ xs: 12, lg: 7 }}>{panel(t("profile"), <Stack spacing={1.5}>
          <Stack direction="row" useFlexGap sx={{ gap: 2, alignItems: "center", flexWrap: "wrap" }}><ImageUpload kind="logo" shape="square" size={64} value={f.logo} onChange={(logo) => set({ logo })} /><Box sx={{ flex: 1, minWidth: 220 }}><Typography variant="body2" color="text.secondary">{t("coverHint")}</Typography></Box></Stack>
          <ImageUpload kind="cover" shape="wide" value={f.coverImage} onChange={(coverImage) => set({ coverImage })} />
          <Grid container spacing={1.25}><Grid size={{ xs: 12, sm: 6 }}>{text("name", t("salonName"))}</Grid><Grid size={{ xs: 12, sm: 6 }}>{text("phone", c("phone"))}</Grid><Grid size={{ xs: 12, sm: 6 }}>{text("tagline", `${t("tagline")} (${t("english")})`)}</Grid><Grid size={{ xs: 12, sm: 6 }}>{text("taglineBn", `${t("tagline")} (${t("bangla")})`)}</Grid><Grid size={{ xs: 12, sm: 6 }}>{text("email", c("email"))}</Grid><Grid size={{ xs: 12, sm: 6 }}>{text("address", t("address"))}</Grid><Grid size={{ xs: 12, sm: 6 }}>{text("currencySymbol", t("currency"))}</Grid><Grid size={{ xs: 12, sm: 6 }}>{num("taxPercent", t("tax"))}</Grid></Grid>
        </Stack>)}</Grid>
        <Grid size={{ xs: 12, lg: 5 }}>{panel(t("hours"), <Stack spacing={1.5}>
          <Grid container spacing={1.25}><Grid size={{ xs: 6 }}>{time("openMin", t("opens"))}</Grid><Grid size={{ xs: 6 }}>{time("closeMin", t("closes"))}</Grid></Grid>
          <Typography variant="caption" color="text.secondary">{t("hours")}</Typography>
          <FormGroup row sx={{ gap: .25 }}>{[0, 1, 2, 3, 4, 5, 6].map((i) => <FormControlLabel key={i} sx={{ mr: .5 }} label={t("dayOff", { day: fmt.weekday(i) })} control={<Checkbox size="small" checked={f.weeklyOffDays.includes(i)} onChange={(e) => set({ weeklyOffDays: e.target.checked ? [...f.weeklyOffDays, i] : f.weeklyOffDays.filter((x) => x !== i) })} />} />)}</FormGroup>
          <TextField label={t("holidays")} multiline minRows={3} value={holidays} onChange={(e) => setHolidays(e.target.value)} />
        </Stack>)}</Grid>
        <Grid size={{ xs: 12, md: 6 }}>{panel(t("rules"), <Stack spacing={1.25}><Grid container spacing={1.25}><Grid size={{ xs: 6 }}>{num("minNoticeMin", t("minNotice"))}</Grid><Grid size={{ xs: 6 }}>{num("windowDays", t("window"))}</Grid><Grid size={{ xs: 6 }}>{num("slotStepMin", t("step"))}</Grid><Grid size={{ xs: 6 }}>{num("holdMinutes", t("hold"))}</Grid></Grid>{text("policyText", `${t("policy")} (${t("english")})`)}{text("policyTextBn", `${t("policy")} (${t("bangla")})`)}</Stack>)}</Grid>
        <Grid size={{ xs: 12, md: 6 }}>{panel(t("payments"), <Stack spacing={1.25}>{text("bkashNumber", t("bkash"))}{text("nagadNumber", t("nagad"))}{text("adminAlertPhone", t("alert"))}</Stack>)}</Grid>
      </Grid>
      <Stack direction="row" sx={{ justifyContent: "flex-end" }}><Button type="submit" variant="contained" disabled={busy || !can("settings.edit")}>{t("saveSettings")}</Button></Stack>
    </Stack>
  );
}

function TemplatesForm({ initial }: { initial: Templates }) {
  const t = useTranslations("admin.settings");
  const { can } = useAdmin();
  const [send, busy] = useSend();
  const act = useAction();
  const [f, setF] = useState(initial);
  return (
    <Stack spacing={1.5} component="form" onSubmit={(e: React.FormEvent) => { e.preventDefault(); void act(() => send("admin/settings", { templates: f }, "PUT"), t("messagesSaved")); }}>
      <Alert severity="info">{t("placeholders", { list: "{name} {business} {code} {time} {link} {deposit} {refund} {phone}" })}</Alert>
      <Grid container spacing={1.5}>{(Object.keys(f) as (keyof Templates)[]).map((k) => (
        <Grid key={k} size={{ xs: 12, md: 6 }}><Card variant="outlined" sx={{ height: "100%", bgcolor: "rgba(255,255,255,.58)", boxShadow: "none", borderColor: "rgba(139,34,82,.1)" }}><CardContent><Typography variant="subtitle2" sx={{ color: "#410131", mb: 1 }}>{t(`tpl_${k}`)}</Typography><Stack spacing={1}>
            <TextField label={t("english")} multiline value={f[k].en} onChange={(e) => setF({ ...f, [k]: { ...f[k], en: e.target.value } })} />
            <TextField label={t("bangla")} multiline value={f[k].bn} onChange={(e) => setF({ ...f, [k]: { ...f[k], bn: e.target.value } })} />
          </Stack></CardContent></Card></Grid>
      ))}</Grid>
      <Stack direction="row" sx={{ justifyContent: "flex-end" }}><Button type="submit" variant="contained" disabled={busy || !can("settings.edit")}>{t("saveMessages")}</Button></Stack>
    </Stack>
  );
}

function ProvidersForm({ initial }: { initial: ProvidersView }) {
  const t = useTranslations("admin.settings");
  const { can } = useAdmin();
  const [send, busy] = useSend();
  const act = useAction();
  const [f, setF] = useState(initial);
  const wa = (patch: Partial<ProvidersView["whatsapp"]>) => setF({ ...f, whatsapp: { ...f.whatsapp, ...patch } });
  const sms = (patch: Partial<ProvidersView["sms"]>) => setF({ ...f, sms: { ...f.sms, ...patch } });
  return (
    <Stack spacing={1.5} component="form" onSubmit={(e: React.FormEvent) => { e.preventDefault(); void act(() => send("admin/providers", f, "PUT"), t("credentialsSaved")); }}>
      <Card variant="outlined" sx={{ bgcolor: "rgba(255,255,255,.58)", boxShadow: "none", borderColor: "rgba(139,34,82,.1)" }}><CardContent><Typography variant="subtitle1" sx={{ color: "#410131", fontWeight: 700, mb: 1 }}>{t("tabProviders")}: WhatsApp</Typography><Stack spacing={1.5}>
      <FormControlLabel label={t("enabled")} control={<Switch checked={f.whatsapp.enabled} onChange={(e) => wa({ enabled: e.target.checked })} />} />
      <TextField label={t("phoneId")} value={f.whatsapp.phoneNumberId} onChange={(e) => wa({ phoneNumberId: e.target.value })} />
      <TextField label={t("token")} type="password" autoComplete="off" value={f.whatsapp.token} onChange={(e) => wa({ token: e.target.value })} />
      <TextField label={t("otpTemplate")} value={f.whatsapp.otpTemplate} onChange={(e) => wa({ otpTemplate: e.target.value })} />
      </Stack></CardContent></Card><Card variant="outlined" sx={{ bgcolor: "rgba(255,255,255,.58)", boxShadow: "none", borderColor: "rgba(139,34,82,.1)" }}><CardContent><Typography variant="subtitle1" sx={{ color: "#410131", fontWeight: 700, mb: 1 }}>{t("smsTitle")}</Typography><Stack spacing={1.5}>
      <FormControlLabel label={t("enabled")} control={<Switch checked={f.sms.enabled} onChange={(e) => sms({ enabled: e.target.checked })} />} />
      <TextField label={t("apiUrl")} value={f.sms.url} onChange={(e) => sms({ url: e.target.value })} />
      <TextField label={t("apiKey")} type="password" autoComplete="off" value={f.sms.apiKey} onChange={(e) => sms({ apiKey: e.target.value })} />
      <TextField label={t("sender")} value={f.sms.senderId} onChange={(e) => sms({ senderId: e.target.value })} />
      </Stack></CardContent></Card><Stack direction="row" sx={{ justifyContent: "flex-end" }}><Button type="submit" variant="contained" disabled={busy || !can("providers.edit")}>{t("saveCredentials")}</Button></Stack>
    </Stack>
  );
}

export function Settings() {
  const t = useTranslations("admin.settings");
  const nav = useTranslations("admin.nav");
  const { can } = useAdmin();
  const [tab, setTab] = useState("business");
  const settings = useGet<SettingsData>("admin/settings");
  const providers = useGet<ProvidersView>(can("providers.view") && tab === "providers" ? "admin/providers" : null);
  return (
    <>
      <PageTitle title={nav("settings")} icon={<SettingsIcon />} />
      <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" sx={{ mb: 2, borderBottom: "1px solid rgba(139,34,82,.12)", minHeight: 44, "& .MuiTabs-indicator": { height: 0 }, "& .MuiTab-root": { minHeight: 40, borderRadius: 2, textTransform: "none", fontWeight: 600, mr: .5 }, "& .Mui-selected": { color: "#fff !important", background: "linear-gradient(110deg,#84144f,#ce596d)" } }}>
        <Tab value="business" icon={<StoreIcon />} iconPosition="start" label={t("tabBusiness")} />
        <Tab value="messages" icon={<ChatIcon />} iconPosition="start" label={t("tabMessages")} />
        {can("providers.view") && <Tab value="providers" icon={<SmsIcon />} iconPosition="start" label={t("tabProviders")} />}
      </Tabs>
      <Card sx={{ bgcolor: "rgba(255,255,255,.42)", boxShadow: "none", ...rise() }}>
        <CardContent>
          {!settings.data ? <Loading error={settings.error} />
            : tab === "business" ? <BusinessForm initial={settings.data.business} />
            : tab === "messages" ? <TemplatesForm initial={settings.data.templates} />
            : providers.data ? <ProvidersForm initial={providers.data} /> : <Loading error={providers.error} />}
        </CardContent>
      </Card>
    </>
  );
}
