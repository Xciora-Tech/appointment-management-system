"use client";
import Script from "next/script";
import { Fragment, useEffect, useRef, useState } from "react";
import { alpha, Alert, Box, Button, Card, CardContent, Divider, InputAdornment, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import { useTranslations } from "next-intl";
import PhoneIcon from "@mui/icons-material/PhoneIphone";
import SmsIcon from "@mui/icons-material/Sms";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import GoogleIcon from "@mui/icons-material/Google";
import SendIcon from "@mui/icons-material/Send";
import ShieldIcon from "@mui/icons-material/VerifiedUser";
import { gutter, RADIUS, typeStyles } from "@/components/common/theme";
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

  const inputSx = {
    borderRadius: RADIUS.media,
    "& .MuiOutlinedInput-root": {
      backgroundColor: "#fff",
      borderColor: "divider",
      "&:hover": { borderColor: "text.secondary" },
      "&.Mui-focused": {
        borderColor: "primary.main",
        boxShadow: `0 0 0 3px ${alpha("#8b2252", 0.12)}`,
      },
    },
    "& .MuiInputLabel-root": { color: "text.secondary" },
    "& .MuiInputLabel-root.Mui-focused": { color: "primary.main" },
  };

  return (
    <Box sx={{ ...gutter, display: "flex", flexDirection: "column", minHeight: "100%", py: { xs: 3, sm: 5 }, justifyContent: "center" }}>
        <Box sx={{ maxWidth: 500, mx: "auto", width: "100%", display: "flex", flexDirection: "column", justifyContent: "center" }}>
          <Card
            component="form"
            onSubmit={(e: React.FormEvent) => { e.preventDefault(); void (sent ? verify() : requestCode()); }}
          sx={{
            borderRadius: { xs: 4, sm: 5 },
            border: 1,
            borderColor: "rgba(139,34,82,.10)",
            boxShadow: "0 18px 50px rgba(65,1,49,.09)",
            bgcolor: "rgba(255,255,255,.94)",
            p: { xs: 2.5, sm: 3.5 },
            mb: 0,
            display: "flex",
            flexDirection: "column",
            gap: 1,
          }}
        >
          <CardContent sx={{ p: 0 }}>
            <Stack spacing={1.5}>
              {!sent ? <Stack sx={{ alignItems: "center", textAlign: "center", gap: .75, pb: 1 }}>
                <Typography component="h2" sx={{ ...typeStyles.subheading, fontFamily: "Playfair Display Variable, Georgia, serif", fontSize: "1.45rem" }}>{t("welcomeBack")}</Typography>
                <Typography sx={{ ...typeStyles.small, color: "text.secondary" }}>{t("subtitle")}</Typography>
              </Stack> : <Stack sx={{ alignItems: "center", textAlign: "center", gap: .75, py: 1 }}>
                <Box sx={{ width: 48, height: 48, borderRadius: "50%", display: "grid", placeItems: "center", bgcolor: "rgba(139,34,82,.08)", color: "primary.main", mb: .25 }}><ShieldIcon /></Box>
                <Typography component="h2" sx={{ ...typeStyles.subheading, fontFamily: "Playfair Display Variable, Georgia, serif", fontSize: "1.35rem" }}>{t("verifyTitle")}</Typography>
                <Typography sx={{ ...typeStyles.small, color: "text.secondary" }}>{t("enterCode", { phone: sent.phone })}</Typography>
              </Stack>}
              {error && <Alert severity="error">{error}</Alert>}
              {linkTicket && <Alert severity="info">{t("googleDone")}</Alert>}
              {!sent ? (
                <Fragment key="phone">
                  <TextField
                    label={t("mobile")}
                    placeholder="01XXXXXXXXX"
                    slotProps={{ input: { startAdornment: <InputAdornment position="start"><PhoneIcon fontSize="small" /></InputAdornment> } }}
                    type="tel"
                    autoComplete="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    sx={{ ...inputSx, minHeight: { xs: 44, sm: 40 } }}
                  />
                  <TextField
                    label={bk("yourName")}
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    sx={{ ...inputSx, minHeight: { xs: 44, sm: 40 } }}
                  />
                  <ToggleButtonGroup
                    exclusive
                    fullWidth
                    size="small"
                    value={channel}
                    onChange={(_, v) => v && setChannel(v)}
                    sx={{
                      minHeight: { xs: 44, sm: 40 },
                      display: "flex",
                      gap: 0.5,
                    }}
                  >
                    <ToggleButton
                      value="whatsapp"
                      sx={{
                        gap: 1,
                        flex: 1,
                        borderRadius: "9999px !important",
                        color: "text.secondary",
                        fontWeight: 600,
                        border: "1px solid",
                        borderColor: "divider",
                        "&:hover": { bgcolor: "rgba(139,34,82,.08)", borderColor: "text.secondary" },
                        "&.Mui-selected": {
                          bgcolor: "primary.dark",
                          color: "#fff",
                          borderColor: "primary.dark",
                          "& .MuiSvgIcon-root": { color: "#fff" },
                          "&:hover": { bgcolor: "#4a0d34" },
                        },
                        "&:focus-visible": {
                          outline: `2px solid #AE2168`,
                          outlineOffset: 2,
                        },
                      }}
                    >
                      <WhatsAppIcon fontSize="small" />WhatsApp
                    </ToggleButton>
                    <ToggleButton
                      value="sms"
                      sx={{
                        gap: 1,
                        flex: 1,
                        borderRadius: "9999px !important",
                        color: "text.secondary",
                        fontWeight: 600,
                        border: "1px solid",
                        borderColor: "divider",
                        "&:hover": { bgcolor: "rgba(139,34,82,.08)", borderColor: "text.secondary" },
                        "&.Mui-selected": {
                          bgcolor: "primary.dark",
                          color: "#fff",
                          borderColor: "primary.dark",
                          "& .MuiSvgIcon-root": { color: "#fff" },
                          "&:hover": { bgcolor: "#4a0d34" },
                        },
                        "&:focus-visible": {
                          outline: `2px solid #AE2168`,
                          outlineOffset: 2,
                        },
                      }}
                    >
                      <SmsIcon fontSize="small" />SMS
                    </ToggleButton>
                  </ToggleButtonGroup>
                  {SITE_KEY ? (
                    <Turnstile onToken={setToken} round={round} />
                  ) : (
                    <TextField
                      label={t("captcha", { question: challenge.data?.question ?? "…" })}
                      inputMode="numeric"
                      required
                      value={answer}
                      onChange={(e) => setAnswer(e.target.value)}
                      sx={{ ...inputSx, minHeight: { xs: 44, sm: 40 } }}
                    />
                  )}
                  <Button type="submit" variant="contained" size="large" startIcon={<SendIcon />} loading={busy} sx={{ minHeight: 48, borderRadius: 99, background: "linear-gradient(100deg,#7b1650,#cf5572)", boxShadow: "0 8px 20px rgba(123,22,80,.18)", "&:hover": { background: "linear-gradient(100deg,#6a1245,#bb4666)", boxShadow: "0 10px 24px rgba(123,22,80,.24)" } }}>
                    {t("sendCode")}
                  </Button>
                  {googleEnabled && !linkTicket && (
                    <>
                      <Divider sx={{ my: 1.5 }}>{t("or")}</Divider>
                      <Button variant="outlined" fullWidth startIcon={<GoogleIcon />} onClick={google} disabled={busy} sx={{ minHeight: 46, borderRadius: 99, borderColor: "rgba(139,34,82,.2)" }}>
                        {t("google")}
                      </Button>
                    </>
                  )}
                </Fragment>
              ) : (
                <Fragment key="code">
                  {sent.devCode && <Alert severity="warning">{t("devCode", { code: sent.devCode })}</Alert>}
                  <TextField
                    label={t("code")}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    required
                    autoFocus
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    sx={{ ...inputSx, minHeight: { xs: 56, sm: 60 }, "& input": { textAlign: "center", letterSpacing: ".45em", fontSize: "1.35rem", fontWeight: 700, pl: "calc(1em + .45em)" } }}
                  />
                  <Button type="submit" variant="contained" size="large" startIcon={<ShieldIcon />} loading={busy} disabled={code.length !== 6} sx={{ minHeight: { xs: 44, sm: 40 } }}>
                    {t("verify")}
                  </Button>
                  <Button onClick={() => { setSent(null); setError(""); }} variant="text" sx={{ color: "text.secondary", fontWeight: 600, mt: 0.5 }}>
                    {t("change")}
                  </Button>
                </Fragment>
              )}
            </Stack>
          </CardContent>
        </Card>
      </Box>
    </Box>
  );
}
