"use client";
import { LogoMark } from "@/components/art/Logo";
import { useTranslations } from "next-intl";
import { useFormat } from "@/components/common/i18n";
import SettingsIcon from "@mui/icons-material/Settings";
import StoreIcon from "@mui/icons-material/Storefront";
import ChatIcon from "@mui/icons-material/Chat";
import SmsIcon from "@mui/icons-material/Sms";
import UploadIcon from "@mui/icons-material/CloudUpload";
import { useState } from "react";
import { Alert, Avatar, Box, Button, Card, CardContent, Checkbox, FormControlLabel, FormGroup, Stack, Switch, Tab, Tabs, TextField, Typography } from "@mui/material";
import { useAdmin } from "@/components/admin/AdminShell";
import { Loading, PageTitle, useAction } from "@/components/common/ui";
import { useGet, useSend } from "@/redux/hooks";
import { fromHhmm, hhmm } from "@/lib/time";
import type { Business, Templates } from "@/lib/salon-template";
import type { ProvidersView, SettingsData } from "@/types";

/** Shrinks the picked image so it fits comfortably in the database. */
async function shrink(file: File, max: number, type: "image/png" | "image/jpeg") {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const canvas = Object.assign(document.createElement("canvas"), { width: img.width * scale, height: img.height * scale });
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL(type, 0.85);
}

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
  const upload = (key: "logo" | "coverImage", label: string, max: number, type: "image/png" | "image/jpeg") => (
    <>
      <Button component="label" variant="outlined" startIcon={<UploadIcon />}>{label}
        <input hidden type="file" accept="image/png,image/jpeg,image/webp"
          onChange={(e) => { const file = e.target.files?.[0]; if (file) void act(async () => set({ [key]: await shrink(file, max, type) }), t("imageReady")); }} />
      </Button>
      {f[key] && <Button color="error" onClick={() => set({ [key]: "" })}>{c("remove")}</Button>}
    </>
  );
  const text = (k: "taglineBn" | "policyTextBn" | "name" | "tagline" | "phone" | "email" | "address" | "bkashNumber" | "nagadNumber" | "adminAlertPhone" | "policyText" | "currencySymbol", label: string) => (
    <TextField label={label} value={f[k]} onChange={(e) => set({ [k]: e.target.value })} />
  );
  const num = (k: "taxPercent" | "minNoticeMin" | "windowDays" | "slotStepMin" | "holdMinutes", label: string) => (
    <TextField label={label} type="number" value={f[k]} onChange={(e) => set({ [k]: Number(e.target.value) })} />
  );
  const time = (k: "openMin" | "closeMin", label: string) => (
    <TextField label={label} type="time" value={hhmm(f[k])} onChange={(e) => set({ [k]: fromHhmm(e.target.value) })} slotProps={{ inputLabel: { shrink: true } }} />
  );
  return (
    <Stack spacing={2} component="form" onSubmit={(e: React.FormEvent) => {
      e.preventDefault();
      const list = holidays.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => ({ date: l.slice(0, 10), name: l.slice(10).trim() }));
      void act(() => send("admin/settings", { business: { ...f, holidays: list } }, "PUT"), t("settingsSaved"));
    }}>
      <Typography variant="overline">{t("profile")}</Typography>
      <Stack direction="row" sx={{ gap: 2, alignItems: "center" }}>
        {f.logo ? <Avatar src={f.logo} variant="rounded" sx={{ width: 56, height: 56 }} /> : <LogoMark size={56} />}
        {upload("logo", t("uploadLogo"), 256, "image/png")}
      </Stack>
      <Typography variant="body2" color="text.secondary">{t("coverHint")}</Typography>
      {f.coverImage && <Box component="img" src={f.coverImage} alt="" sx={{ width: "100%", maxHeight: 200, objectFit: "cover", borderRadius: 4 }} />}
      <Stack direction="row" sx={{ gap: 1 }}>{upload("coverImage", t("uploadCover"), 1200, "image/jpeg")}</Stack>
      {text("name", t("salonName"))}{text("tagline", `${t("tagline")} (${t("english")})`)}{text("taglineBn", `${t("tagline")} (${t("bangla")})`)}{text("phone", c("phone"))}{text("email", c("email"))}{text("address", t("address"))}
      {text("currencySymbol", t("currency"))}{num("taxPercent", t("tax"))}
      <Typography variant="overline">{t("hours")}</Typography>
      {time("openMin", t("opens"))}{time("closeMin", t("closes"))}
      <FormGroup row>
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <FormControlLabel key={i} label={t("dayOff", { day: fmt.weekday(i) })} control={
            <Checkbox checked={f.weeklyOffDays.includes(i)} onChange={(e) => set({ weeklyOffDays: e.target.checked ? [...f.weeklyOffDays, i] : f.weeklyOffDays.filter((x) => x !== i) })} />
          } />
        ))}
      </FormGroup>
      <TextField label={t("holidays")} multiline minRows={3} value={holidays} onChange={(e) => setHolidays(e.target.value)} />
      <Typography variant="overline">{t("rules")}</Typography>
      {num("minNoticeMin", t("minNotice"))}{num("windowDays", t("window"))}{num("slotStepMin", t("step"))}{num("holdMinutes", t("hold"))}
      {text("policyText", `${t("policy")} (${t("english")})`)}{text("policyTextBn", `${t("policy")} (${t("bangla")})`)}
      <Typography variant="overline">{t("payments")}</Typography>
      {text("bkashNumber", t("bkash"))}{text("nagadNumber", t("nagad"))}{text("adminAlertPhone", t("alert"))}
      <Button type="submit" variant="contained" disabled={busy || !can("settings.edit")}>{t("saveSettings")}</Button>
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
    <Stack spacing={2} component="form" onSubmit={(e: React.FormEvent) => { e.preventDefault(); void act(() => send("admin/settings", { templates: f }, "PUT"), t("messagesSaved")); }}>
      <Alert severity="info">{t("placeholders", { list: "{name} {business} {code} {time} {link} {deposit} {refund} {phone}" })}</Alert>
      {(Object.keys(f) as (keyof Templates)[]).map((k) => (
        <Box key={k}>
          <Typography variant="overline">{t(`tpl_${k}`)}</Typography>
          <Stack spacing={1}>
            <TextField label={t("english")} multiline value={f[k].en} onChange={(e) => setF({ ...f, [k]: { ...f[k], en: e.target.value } })} />
            <TextField label={t("bangla")} multiline value={f[k].bn} onChange={(e) => setF({ ...f, [k]: { ...f[k], bn: e.target.value } })} />
          </Stack>
        </Box>
      ))}
      <Button type="submit" variant="contained" disabled={busy || !can("settings.edit")}>{t("saveMessages")}</Button>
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
    <Stack spacing={2} component="form" onSubmit={(e: React.FormEvent) => { e.preventDefault(); void act(() => send("admin/providers", f, "PUT"), t("credentialsSaved")); }}>
      <Typography variant="overline">WhatsApp Cloud API</Typography>
      <FormControlLabel label={t("enabled")} control={<Switch checked={f.whatsapp.enabled} onChange={(e) => wa({ enabled: e.target.checked })} />} />
      <TextField label={t("phoneId")} value={f.whatsapp.phoneNumberId} onChange={(e) => wa({ phoneNumberId: e.target.value })} />
      <TextField label={t("token")} type="password" autoComplete="off" value={f.whatsapp.token} onChange={(e) => wa({ token: e.target.value })} />
      <TextField label={t("otpTemplate")} value={f.whatsapp.otpTemplate} onChange={(e) => wa({ otpTemplate: e.target.value })} />
      <Typography variant="overline">{t("smsTitle")}</Typography>
      <FormControlLabel label={t("enabled")} control={<Switch checked={f.sms.enabled} onChange={(e) => sms({ enabled: e.target.checked })} />} />
      <TextField label={t("apiUrl")} value={f.sms.url} onChange={(e) => sms({ url: e.target.value })} />
      <TextField label={t("apiKey")} type="password" autoComplete="off" value={f.sms.apiKey} onChange={(e) => sms({ apiKey: e.target.value })} />
      <TextField label={t("sender")} value={f.sms.senderId} onChange={(e) => sms({ senderId: e.target.value })} />
      <Button type="submit" variant="contained" disabled={busy || !can("providers.edit")}>{t("saveCredentials")}</Button>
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
      <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" sx={{ mb: 2 }}>
        <Tab value="business" icon={<StoreIcon />} iconPosition="start" label={t("tabBusiness")} />
        <Tab value="messages" icon={<ChatIcon />} iconPosition="start" label={t("tabMessages")} />
        {can("providers.view") && <Tab value="providers" icon={<SmsIcon />} iconPosition="start" label={t("tabProviders")} />}
      </Tabs>
      <Card sx={{ maxWidth: 640 }}>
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
