"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Alert, Box, Card, CardContent, Chip, Divider, Grid, Stack, TextField, Button, Typography } from "@mui/material";
import AccountIcon from "@mui/icons-material/ManageAccounts";
import MoneyIcon from "@mui/icons-material/Payments";
import DoneIcon from "@mui/icons-material/TaskAlt";
import TipIcon from "@mui/icons-material/Redeem";
import { useAdmin } from "@/components/admin/AdminShell";
import { Stat } from "@/components/admin/Dashboard";
import { useFormat, useLocalized } from "@/components/common/i18n";
import { ImageUpload } from "@/components/common/ImageUpload";
import { PrintButton, PrintHeader } from "@/components/common/Print";
import { rise } from "@/components/common/theme";
import { EmptyState, Loading, PageTitle, Row, useAction } from "@/components/common/ui";
import { useGet, useSend, useSession } from "@/redux/hooks";
import { toLocal } from "@/lib/time";

interface Earnings {
  from: string; to: string; visits: number; services: number; tips: number; billed: number;
  byService: { name: string; nameBn?: string; count: number; value: number }[];
  items: { id: string; code: string; at: string; customer: string; services: { name: string; nameBn?: string }[]; amount: number; tip: number }[];
}
interface AccountData {
  twofa: boolean;
  mustChangePassword: boolean;
  logins: { id: string; success: boolean; detail: string; ip: string; userAgent: string; at: string }[];
  earnings: Earnings | null;
}

/** Everyone's own page: photo, name, password, recent sign-ins, and, for stylists, an earnings statement. */
export function Account() {
  const t = useTranslations("admin.account");
  const nav = useTranslations("admin.nav");
  const c = useTranslations("common");
  const f = useFormat();
  const local = useLocalized();
  const { me } = useAdmin();
  const { signOut } = useSession("admin");
  const [send] = useSend();
  const act = useAction();

  const today = toLocal(new Date()).date;
  const [range, setRange] = useState({ from: `${today.slice(0, 8)}01`, to: today });
  const { data, error, refetch } = useGet<AccountData>(`admin/account?from=${range.from}&to=${range.to}`);
  const [name, setName] = useState(me.name);
  const [email, setEmail] = useState(me.email);
  const [avatar, setAvatar] = useState(me.avatar);
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });
  const [enroll, setEnroll] = useState<{ secret: string; qr: string } | null>(null);
  const [enrollCode, setEnrollCode] = useState("");
  if (!data) return <Loading error={error} />;
  const e = data.earnings;

  return (
    <>
      <PrintHeader subtitle={me.name} />
      <PageTitle title={nav("account")} subtitle={me.stylist ? t("stylistNote", { name: me.stylist.name }) : t("role", { role: me.roleName })} icon={<AccountIcon />} />
      {data.mustChangePassword && (
        <Alert severity="warning" sx={{ mb: 2 }}>{t("setupBanner")}</Alert>
      )}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }} className="no-print">
          <Card variant="outlined" sx={{ height: "100%", borderColor: "rgba(139,34,82,.1)", bgcolor: "rgba(255,255,255,.68)", boxShadow: "none", ...rise(1) }}>
            <CardContent component="form" onSubmit={(ev: React.FormEvent) => { ev.preventDefault(); void act(() => send("admin/account", { name, avatar }, "PUT"), t("profileSaved")); }} sx={{ p: { xs: 1.5, sm: 2 }, "&:last-child": { pb: { xs: 1.5, sm: 2 } } }}>
              <Stack spacing={2}>
                <Typography variant="subtitle1" sx={{ color: "#410131", fontWeight: 700 }}>{t("profile")}</Typography>
                <ImageUpload kind="avatar" name={name} value={avatar} onChange={setAvatar} size={84} />
                <TextField label={c("name")} required value={name} onChange={(ev) => setName(ev.target.value)} size="small" />
                <TextField label={t("email")} value={me.email} disabled size="small" />
                <Button type="submit" variant="contained" sx={{ alignSelf: "flex-start", minWidth: 160 }}>{t("saveProfile")}</Button>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }} className="no-print">
          <Card variant="outlined" sx={{ height: "100%", borderColor: "rgba(139,34,82,.1)", bgcolor: "rgba(255,255,255,.68)", boxShadow: "none", ...rise(2) }}>
            <CardContent component="form" onSubmit={(ev: React.FormEvent) => {
              ev.preventDefault();
              void act(async () => { await send("admin/account", pw, "PUT"); await signOut(); }, t("passwordChanged"));
            }} sx={{ p: { xs: 1.5, sm: 2 }, "&:last-child": { pb: { xs: 1.5, sm: 2 } } }}>
              <Stack spacing={2}>
                <Typography variant="subtitle1" sx={{ color: "#410131", fontWeight: 700 }}>{t("password")}</Typography>
                <Alert severity="info">{t("passwordNote")}</Alert>
                <TextField label={t("current")} type="password" autoComplete="current-password" required value={pw.currentPassword} onChange={(ev) => setPw({ ...pw, currentPassword: ev.target.value })} size="small" />
                <TextField label={t("new")} type="password" autoComplete="new-password" required value={pw.newPassword} onChange={(ev) => setPw({ ...pw, newPassword: ev.target.value })} size="small" />
                <Button type="submit" variant="outlined" sx={{ alignSelf: "flex-start", minWidth: 160 }}>{t("changePassword")}</Button>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {e && (
        <Box sx={{ mt: 3 }}>
          <Stack direction="row" useFlexGap sx={{ flexWrap: "wrap", gap: 1.5, alignItems: "center", justifyContent: "space-between", mb: 1.5 }}>
            <Typography variant="h5" component="h2">{t("statement", { from: f.day(e.from, { day: "numeric", month: "short", year: "numeric" }), to: f.day(e.to, { day: "numeric", month: "short", year: "numeric" }) })}</Typography>
            <Stack direction="row" useFlexGap className="no-print" sx={{ gap: 1, flexWrap: "wrap" }}>
              <TextField type="date" size="small" label={t("from")} value={range.from} onChange={(ev) => ev.target.value && setRange({ ...range, from: ev.target.value })} slotProps={{ inputLabel: { shrink: true } }} />
              <TextField type="date" size="small" label={t("to")} value={range.to} onChange={(ev) => ev.target.value && setRange({ ...range, to: ev.target.value })} slotProps={{ inputLabel: { shrink: true } }} />
              <PrintButton title={`${me.name} ${e.from} ${e.to}`} />
            </Stack>
          </Stack>
          <Grid container spacing={1.5}>
            <Stat index={1} label={t("visits")} value={f.number(e.visits)} icon={<DoneIcon />} color="#2e8b57" />
            <Stat index={2} label={t("services")} value={f.money(e.services)} icon={<MoneyIcon />} />
            <Stat index={3} label={t("tips")} value={f.money(e.tips)} icon={<TipIcon />} color="#b87a22" />
          </Grid>
          <Typography variant="caption" color="text.secondary" component="p" sx={{ my: 1 }}>{t("earningsNote")}</Typography>
          {!e.items.length ? <EmptyState text={t("noVisits")} /> : (
            <Stack spacing={2}>
              <Card variant="outlined" sx={{ bgcolor: "rgba(255,255,255,.62)", boxShadow: "none", borderColor: "rgba(139,34,82,.1)" }}><CardContent>
                <Typography variant="subtitle1" sx={{ mb: 1, color: "#410131", fontWeight: 700 }}>{t("byService")}</Typography>
                {e.byService.map((s) => <Row key={s.name} label={`${local(s.name, s.nameBn)} × ${f.number(s.count)}`} value={f.money(s.value)} />)}
              </CardContent></Card>
              <Card variant="outlined" sx={{ bgcolor: "rgba(255,255,255,.62)", boxShadow: "none", borderColor: "rgba(139,34,82,.1)" }}><CardContent>
                {e.items.map((i, k) => (
                  <Box key={i.id}>
                    {k > 0 && <Divider sx={{ my: 1 }} />}
                    <Row label={`${f.dateTime(i.at)} · ${i.customer}`} value={f.money(i.amount + i.tip)} />
                    <Typography variant="caption" color="text.secondary">{i.code} · {i.services.map((s) => local(s.name, s.nameBn)).join(", ")}{i.tip > 0 && ` · ${t("tips")} ${f.money(i.tip)}`}</Typography>
                  </Box>
                ))}
              </CardContent></Card>
            </Stack>
          )}
        </Box>
      )}

      <Card variant="outlined" sx={{ mt: 2, borderColor: "rgba(139,34,82,.1)", bgcolor: "rgba(255,255,255,.62)", boxShadow: "none", ...rise(3) }} className="no-print">
        <CardContent>
          <Stack spacing={1.5}>
            <Typography variant="subtitle1" sx={{ color: "#410131", fontWeight: 700 }}>{t("twofaTitle")}</Typography>
            <Alert severity={data.twofa ? "success" : "warning"}>{data.twofa ? t("twofaOn") : t("twofaOff")}</Alert>
            {data.twofa ? (
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ alignItems: { sm: "center" } }}>
                <TextField size="small" type="password" label={t("disableConfirm")} value={pw.currentPassword} onChange={(ev) => setPw({ ...pw, currentPassword: ev.target.value })} />
                <Button color="warning" variant="outlined" onClick={() => void act(async () => { await send("auth/admin-2fa/disable", { password: pw.currentPassword }); setPw({ ...pw, currentPassword: "" }); }, t("disabledMsg"))}>{t("disable2fa")}</Button>
              </Stack>
            ) : (
              <Stack spacing={1.5}>
                <Button variant="outlined" onClick={async () => { try { const res = await send<{ secret: string; qr: string }>("auth/admin-2fa/enable", {}); setEnroll(res); setEnrollCode(""); } catch (err) { act(() => Promise.reject(err)); } }}>{t("enable2fa")}</Button>
                {enroll && (
                  <Stack spacing={1.5}>
                    <Alert severity="info">{t("scanHint")}</Alert>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={enroll.qr} alt="QR" width={220} height={220} style={{ alignSelf: "start" }} />
                    <Typography variant="caption" sx={{ wordBreak: "break-all" }}>{t("key", { secret: enroll.secret })}</Typography>
                    <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                      <TextField size="small" label={t("code")} value={enrollCode} onChange={(ev) => setEnrollCode(ev.target.value.replace(/\D/g, "").slice(0, 6))} />
                      <Button variant="contained" onClick={() => void act(async () => { await send("auth/admin-2fa/enable", { code: enrollCode }); setEnroll(null); setEnrollCode(""); }, t("enabledMsg"))}>{t("verify")}</Button>
                    </Stack>
                  </Stack>
                )}
              </Stack>
            )}
          </Stack>
        </CardContent>
      </Card>

      <Card variant="outlined" sx={{ mt: 1.5, borderColor: "rgba(139,34,82,.1)", bgcolor: "rgba(255,255,255,.62)", boxShadow: "none", ...rise(4) }} className="no-print">
        <CardContent>
          <Typography variant="subtitle1" sx={{ mb: 1, color: "#410131", fontWeight: 700 }}>{t("logins")}</Typography>
          <Stack divider={<Divider flexItem sx={{ borderColor: "rgba(139,34,82,.08)" }} />}>
            {data.logins.map((l) => (
              <Stack key={l.id} direction={{ xs: "column", sm: "row" }} sx={{ gap: .5, alignItems: { sm: "center" }, py: 1 }}>
                <Chip size="small" color={l.success ? "success" : "error"} label={l.success ? t("ok") : t("failed")} sx={{ width: "fit-content" }} />
                <Typography variant="body2" sx={{ flex: 1 }}>{f.dateTime(l.at)}</Typography>
                <Typography variant="caption" color="text.secondary">{l.detail} · {l.ip}</Typography>
              </Stack>
            ))}
          </Stack>
        </CardContent>
      </Card>
    </>
  );
}
