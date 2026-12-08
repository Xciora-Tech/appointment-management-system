"use client";
import Script from "next/script";
import { Fragment, useEffect, useRef, useState } from "react";
import { Alert, Box, Button, Divider, InputAdornment, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import { useTranslations } from "next-intl";
import PhoneIcon from "@mui/icons-material/PhoneIphone";
import SmsIcon from "@mui/icons-material/Sms";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import GoogleIcon from "@mui/icons-material/Google";
import SendIcon from "@mui/icons-material/Send";
import ShieldIcon from "@mui/icons-material/VerifiedUser";
import { useGet, useSend, useSession } from "@/redux/hooks";

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
declare global {
  interface Window {
    turnstile?: { render: (el: HTMLElement, o: { sitekey: string; callback: (t: string) => void }) => string; reset: (id?: string) => void };
  }
}

function Turnstile({ onToken, round }: { onToken: (t: string) => void; round: number }) {
  const el = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (!el.current || !window.turnstile) return;
    el.current.innerHTML = "";
    window.turnstile.render(el.current, { sitekey: SITE_KEY!, callback: onToken });
  }, [loaded, round, onToken]);
  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" onReady={() => setLoaded(true)} />
      <div ref={el} />
    </>
  );
}

export function SignIn({ googleEnabled }: { googleEnabled: boolean }) {
  const t = useTranslations("auth");
  const bk = useTranslations("book");
  const { signIn } = useSession("customer");
  const [send, busy] = useSend();
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [channel, setChannel] = useState<"whatsapp" | "sms">("whatsapp");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState<{ phone: string; devCode?: string } | null>(null);
  const [answer, setAnswer] = useState("");
  const [token, setToken] = useState("");
  const [round, setRound] = useState(0);
  const [linkTicket, setLinkTicket] = useState("");
  const [error, setError] = useState("");
  const challenge = useGet<{ question: string; token: string }>(SITE_KEY || sent ? null : `public/captcha?r=${round}`);

  const attempt = async (fn: () => Promise<void>) => {
    setError("");
    try {
      await fn();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const requestCode = () =>
    attempt(async () => {
      try {
        setSent(await send("auth/otp/request", { phone, channel, captcha: SITE_KEY ? { token } : { token: challenge.data?.token ?? "", answer } }));
        setCode("");
      } finally {
        // CAPTCHA answers are single use.
        setAnswer("");
        setRound((r) => r + 1);
      }
    });

  const verify = () =>
    attempt(async () => {
      const res = await send<{ accessToken: string }>("auth/otp/verify", { phone: sent!.phone, code, name, linkTicket: linkTicket || undefined });
      signIn(res.accessToken);
    });

  const google = () =>
    attempt(async () => {
      const { initializeApp, getApps } = await import("firebase/app");
      const { getAuth, GoogleAuthProvider, signInWithPopup, signOut } = await import("firebase/auth");
      const app = getApps()[0] ?? initializeApp({
        apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
        authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
        appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
      });
      const auth = getAuth(app);
      const credential = await signInWithPopup(auth, new GoogleAuthProvider());
      const idToken = await credential.user.getIdToken(true);
      await signOut(auth);
      const res = await send<{ accessToken?: string; linkTicket?: string }>("auth/google", { idToken });
      if (res.accessToken) signIn(res.accessToken);
      else setLinkTicket(res.linkTicket!);
    });

  return (
    <Stack spacing={1.5} component="form" onSubmit={(e: React.FormEvent) => { e.preventDefault(); void (sent ? verify() : requestCode()); }}>
      <Stack direction="row" sx={{ gap: 1.5, alignItems: "center" }}>
        <Box sx={{ width: 44, height: 44, borderRadius: 3, display: "grid", placeItems: "center", bgcolor: "rgba(139,34,82,.1)", color: "primary.main" }}><ShieldIcon /></Box>
        <Box>
          <Typography variant="h6" sx={{ lineHeight: 1.3 }}>{t("title")}</Typography>
          <Typography variant="body2" color="text.secondary">{t("subtitle")}</Typography>
        </Box>
      </Stack>
      {error && <Alert severity="error">{error}</Alert>}
      {linkTicket && <Alert severity="info">{t("googleDone")}</Alert>}
      {!sent ? (
        <Fragment key="phone">
          <TextField label={t("mobile")} placeholder="01XXXXXXXXX" slotProps={{ input: { startAdornment: <InputAdornment position="start"><PhoneIcon fontSize="small" /></InputAdornment> } }} type="tel" autoComplete="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} />
          <TextField label={bk("yourName")} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
          <ToggleButtonGroup exclusive fullWidth size="small" value={channel} onChange={(_, v) => v && setChannel(v)}>
            <ToggleButton value="whatsapp" sx={{ gap: 1 }}><WhatsAppIcon fontSize="small" />WhatsApp</ToggleButton>
            <ToggleButton value="sms" sx={{ gap: 1 }}><SmsIcon fontSize="small" />SMS</ToggleButton>
          </ToggleButtonGroup>
          {SITE_KEY ? (
            <Turnstile onToken={setToken} round={round} />
          ) : (
            <TextField label={t("captcha", { question: challenge.data?.question ?? "…" })} inputMode="numeric" required value={answer} onChange={(e) => setAnswer(e.target.value)} />
          )}
          <Button type="submit" variant="contained" size="large" startIcon={<SendIcon />} loading={busy}>{t("sendCode")}</Button>
          {googleEnabled && !linkTicket && (
            <>
              <Divider>{t("or")}</Divider>
              <Button variant="outlined" startIcon={<GoogleIcon />} onClick={google} disabled={busy}>{t("google")}</Button>
            </>
          )}
        </Fragment>
      ) : (
        <Fragment key="code">
          <Typography variant="body2">{t("enterCode", { phone: sent.phone })}</Typography>
          {sent.devCode && <Alert severity="warning">{t("devCode", { code: sent.devCode })}</Alert>}
          <TextField label={t("code")} inputMode="numeric" autoComplete="one-time-code" required autoFocus value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} />
          <Button type="submit" variant="contained" size="large" startIcon={<ShieldIcon />} loading={busy} disabled={code.length !== 6}>{t("verify")}</Button>
          <Button onClick={() => { setSent(null); setError(""); }}>{t("change")}</Button>
        </Fragment>
      )}
    </Stack>
  );
}
