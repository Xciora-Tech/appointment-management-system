"use client";
import { useTranslations } from "next-intl";
import { HeroArt } from "@/components/art/Illustrations";
import { LogoMark } from "@/components/art/Logo";
import { LanguageSwitcher } from "@/components/common/i18n";
import { BRAND_GRADIENT, rise } from "@/components/common/theme";
import { BackgroundShapes } from "@/components/common/BackgroundShapes";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Alert, Box, Button, Card, CardContent, Chip, Link, Stack, TextField, Typography } from "@mui/material";
import { useSend, useSession } from "@/redux/hooks";

type Step = { challenge: string; need2fa: true };

export function AdminLogin() {
  const router = useRouter();
  const t = useTranslations("admin.login");
  const c = useTranslations("common");
  const { signIn } = useSession("admin");
  const [send, busy] = useSend();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [canRegister, setCanRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<Step | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/auth/admin-register/status").then((r) => r.json()).then((d) => setCanRegister(!!d?.canRegister)).catch(() => {});
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      if (mode === "register") {
        const res = await send<{ accessToken: string }>("auth/admin-register", { name, email, password });
        signIn(res.accessToken);
        router.replace("/admin");
        return;
      }
      if (!step) {
        const res = await send<{ accessToken?: string; challenge?: string; need2fa?: boolean }>("auth/admin-login", { email, password });
        if (res.accessToken) {
          signIn(res.accessToken);
          router.replace("/admin");
        } else {
          setStep({ challenge: res.challenge!, need2fa: true });
        }
      } else {
        const res = await send<{ accessToken: string }>("auth/admin-2fa", { challenge: step.challenge, code });
        signIn(res.accessToken);
        router.replace("/admin");
      }
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const title = mode === "register" ? t("registerTitle") : t("title");
  const subtitle = mode === "register" ? t("registerSubtitle") : t("subtitle");

  return (
    <Box sx={{ position: "relative", overflow: "hidden", isolation: "isolate", minHeight: "100dvh", display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, background: "#fefbf6" }}>
      <BackgroundShapes />
      <Stack sx={{ display: { xs: "none", md: "flex" }, p: { md: 2.5, lg: 4 } }}>
        <Stack sx={{ flex: 1, position: "relative", overflow: "hidden", borderRadius: 7, background: BRAND_GRADIENT, color: "#fff", alignItems: "center", justifyContent: "center", p: { md: 4, lg: 6 }, gap: 2.5, textAlign: "center", boxShadow: "0 20px 55px rgba(65,1,49,.16)" }}>
          <Box aria-hidden sx={{ position: "absolute", width: 420, height: 420, borderRadius: "50%", border: "1px solid rgba(255,255,255,.14)", top: -230, right: -160 }} />
          <HeroArt sx={{ width: "100%", maxWidth: 390, position: "relative", filter: "drop-shadow(0 14px 24px rgba(40,0,30,.16))" }} />
          <Stack spacing={1} sx={{ maxWidth: 440, position: "relative" }}>
            <Typography sx={{ fontSize: ".72rem", letterSpacing: ".2em", textTransform: "uppercase", opacity: .78 }}>{t("eyebrow")}</Typography>
            <Typography variant="h4" component="p" sx={{ fontWeight: 700 }}>{t("subtitle")}</Typography>
          </Stack>
          <Stack direction="row" useFlexGap sx={{ gap: 1, flexWrap: "wrap", justifyContent: "center", position: "relative" }}>
            {(["point1", "point2", "point3"] as const).map((k, i) => <Chip key={k} label={t(k)} sx={{ bgcolor: "rgba(255,255,255,.14)", color: "#fff", border: "1px solid rgba(255,255,255,.2)", ...rise(i + 2) }} />)}
          </Stack>
        </Stack>
      </Stack>
      <Stack sx={{ alignItems: "center", justifyContent: "center", p: { xs: 2.5, sm: 4, md: 6 }, gap: 2 }}>
        <Card sx={{ width: "100%", maxWidth: 430, borderRadius: 5, border: "1px solid rgba(139,34,82,.12)", boxShadow: "0 18px 50px rgba(65,1,49,.08)", bgcolor: "rgba(255,255,255,.94)", ...rise(1) }}>
          <CardContent sx={{ p: { xs: 3, sm: 4 }, "&:last-child": { pb: { xs: 3, sm: 4 } } }}>
            <Stack component="form" spacing={2} onSubmit={submit}>
              <Stack sx={{ alignItems: "center", gap: 1, textAlign: "center" }}>
                <LogoMark size={54} />
                <Typography variant="h5" component="h1" sx={{ fontWeight: 700 }}>{title}</Typography>
                <Typography variant="body2" color="text.secondary">{subtitle}</Typography>
              </Stack>
              {error && <Alert severity="error">{error}</Alert>}

              {mode === "register" ? (
                <>
                  <TextField label={c("name")} required value={name} onChange={(e) => setName(e.target.value)} />
                  <TextField label={c("email")} type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
                  <TextField label={t("password")} type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                  <Button type="submit" variant="contained" size="large" loading={busy} sx={{ minHeight: 48, borderRadius: 99, background: BRAND_GRADIENT }}>{t("createAccount")}</Button>
                  <Link component="button" type="button" variant="body2" onClick={() => { setMode("login"); setError(""); }}>{t("haveAccount")}</Link>
                </>
              ) : !step ? (
                <>
                  <TextField label={c("email")} type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
                  <TextField label={t("password")} type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                  <Button type="submit" variant="contained" size="large" loading={busy} sx={{ minHeight: 48, borderRadius: 99, background: BRAND_GRADIENT }}>{t("continue")}</Button>
                  {canRegister && <Link component="button" type="button" variant="body2" onClick={() => { setMode("register"); setError(""); }}>{t("needAccount")}</Link>}
                </>
              ) : (
                <>
                  <Alert severity="info">{t("twofa")}</Alert>
                  <TextField label={t("code")} inputMode="numeric" autoComplete="one-time-code" autoFocus required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} />
                  <Button type="submit" variant="contained" size="large" loading={busy} sx={{ minHeight: 48, borderRadius: 99, background: BRAND_GRADIENT }}>{t("verify")}</Button>
                  <Button onClick={() => { setStep(null); setCode(""); setError(""); }}>{t("restart")}</Button>
                </>
              )}
            </Stack>
          </CardContent>
        </Card>
        <LanguageSwitcher color="primary" />
      </Stack>
    </Box>
  );
}
