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
    <Box sx={{ position: "relative", overflow: "hidden", isolation: "isolate", minHeight: "100dvh", display: "grid", gridTemplateColumns: { md: "1.1fr 1fr" } }}>
      <BackgroundShapes />
      <Stack sx={{ display: { xs: "none", md: "flex" }, background: BRAND_GRADIENT, color: "#fff", alignItems: "center", justifyContent: "center", p: 5, gap: 2, textAlign: "center" }}>
        <HeroArt sx={{ width: "100%", maxWidth: 420 }} />
        <Typography variant="h4" component="p">{t("subtitle")}</Typography>
        <Stack direction="row" useFlexGap sx={{ gap: 1, flexWrap: "wrap", justifyContent: "center" }}>
          {(["point1", "point2", "point3"] as const).map((k, i) => <Chip key={k} label={t(k)} sx={{ bgcolor: "rgba(255,255,255,.16)", color: "#fff", ...rise(i + 2) }} />)}
        </Stack>
      </Stack>
      <Stack sx={{ alignItems: "center", justifyContent: "center", p: 2, gap: 2 }}>
        <Card sx={{ width: "100%", maxWidth: 400, ...rise(1) }}>
          <CardContent sx={{ p: 3 }}>
            <Stack component="form" spacing={2} onSubmit={submit}>
              <Stack sx={{ alignItems: "center", gap: 1, textAlign: "center" }}>
                <LogoMark size={64} />
                <Typography variant="h5" component="h1">{title}</Typography>
                <Typography variant="body2" color="text.secondary">{subtitle}</Typography>
              </Stack>
              {error && <Alert severity="error">{error}</Alert>}

              {mode === "register" ? (
                <>
                  <TextField label={c("name")} required value={name} onChange={(e) => setName(e.target.value)} />
                  <TextField label={c("email")} type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
                  <TextField label={t("password")} type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                  <Button type="submit" variant="contained" size="large" loading={busy}>{t("createAccount")}</Button>
                  <Link component="button" type="button" variant="body2" onClick={() => { setMode("login"); setError(""); }}>{t("haveAccount")}</Link>
                </>
              ) : !step ? (
                <>
                  <TextField label={c("email")} type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
                  <TextField label={t("password")} type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                  <Button type="submit" variant="contained" size="large" loading={busy}>{t("continue")}</Button>
                  {canRegister && <Link component="button" type="button" variant="body2" onClick={() => { setMode("register"); setError(""); }}>{t("needAccount")}</Link>}
                </>
              ) : (
                <>
                  <Alert severity="info">{t("twofa")}</Alert>
                  <TextField label={t("code")} inputMode="numeric" autoComplete="one-time-code" autoFocus required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} />
                  <Button type="submit" variant="contained" size="large" loading={busy}>{t("verify")}</Button>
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
