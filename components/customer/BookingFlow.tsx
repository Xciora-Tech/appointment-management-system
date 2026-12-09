"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  Alert, Box, Button, Card, CardActionArea, CardContent, Checkbox, Chip, FormControlLabel, LinearProgress, Paper, Stack, Step, StepLabel, Stepper, TextField, Typography,
} from "@mui/material";
import TimeIcon from "@mui/icons-material/Schedule";
import CheckIcon from "@mui/icons-material/CheckCircle";
import AddIcon from "@mui/icons-material/AddCircleOutlined";
import BackIcon from "@mui/icons-material/ArrowBack";
import NextIcon from "@mui/icons-material/ArrowForward";
import PeopleIcon from "@mui/icons-material/Groups";
import TimerIcon from "@mui/icons-material/LockClock";
import WalletIcon from "@mui/icons-material/AccountBalanceWallet";
import { CategoryBadge, PersonAvatar } from "@/components/art/Illustrations";
import { useFormat, useLocalized } from "@/components/common/i18n";
import { DayStrip, SlotGrid } from "@/components/common/SlotPicker";
import { hoverLift, rise } from "@/components/common/theme";
import { Row } from "@/components/common/ui";
import { Hero, HowItWorks } from "@/components/customer/Hero";
import { SignIn } from "@/components/customer/SignIn";
import { useGet, useSend, useSession } from "@/redux/hooks";
import { addDays, toLocal, weekday } from "@/lib/time";
import type { AppointmentView, CustomerView, PublicData, ServiceView } from "@/types";

type Hold = { holdId: string; secret: string; expiresAt: string; startAt: string; stylistName: string };
const STEPS = ["services", "time", "confirm"] as const;

function Countdown({ until, total, onExpire }: { until: string; total: number; onExpire: () => void }) {
  const t = useTranslations("book");
  const f = useFormat();
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => {
      const s = Math.max(0, Math.round((Date.parse(until) - Date.now()) / 1000));
      setLeft(s);
      if (!s) onExpire();
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [until, onExpire]);
  if (left === null) return null;
  const pad = (n: number) => f.number(n, { minimumIntegerDigits: 2 });
  return (
    <Card sx={rise()}>
      <Box sx={{ display: "flex", gap: 1.5, alignItems: "center", p: 1.5 }}>
        <TimerIcon color="primary" />
        <Typography variant="body2" sx={{ flex: 1 }}>{t("holding")}</Typography>
        <Typography variant="h6" color={left < 60 ? "error" : "primary"}>{f.number(Math.floor(left / 60))}:{pad(left % 60)}</Typography>
      </Box>
      <LinearProgress variant="determinate" value={Math.min(100, (left / total) * 100)} color={left < 60 ? "error" : "primary"} />
    </Card>
  );
}

export function BookingFlow({ data }: { data: PublicData }) {
  const { business } = data;
  const t = useTranslations("book");
  const home = useTranslations("home");
  const c = useTranslations("common");
  const f = useFormat();
  const local = useLocalized();
  const money = (v: number) => f.money(v, business.currencySymbol);
  const router = useRouter();
  const session = useSession("customer");
  const me = useGet<CustomerView>(session.signedIn ? "me" : null);
  const [send, busy] = useSend();
  const menu = useRef<HTMLDivElement>(null);
  const [category, setCategory] = useState("");

  const [step, setStep] = useState<(typeof STEPS)[number]>("services");
  const [picked, setPicked] = useState<string[]>([]);
  const [stylistId, setStylistId] = useState("any");
  const [date, setDate] = useState(() => toLocal(new Date()).date);
  const [hold, setHold] = useState<Hold | null>(null);
  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");
  const [trx, setTrx] = useState("");
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState("");
  const idempotency = useRef("");

  const services = picked.map((id) => data.services.find((s) => s.id === id)).filter((s): s is ServiceView => !!s);
  const total = services.reduce((s, x) => s + x.price, 0);
  const duration = services.reduce((s, x) => s + x.durationMin, 0);
  const deposit = services.reduce((s, x) => s + x.deposit, 0);
  const tax = Math.round((total * business.taxPercent) / 100);
  const stylists = data.stylists.filter((s) => picked.every((id) => s.serviceIds.includes(id)));
  const closed = (d: string) => business.weeklyOffDays.includes(weekday(d)) || business.holidays.some((h) => h.date === d);
  const firstOpen = Array.from({ length: business.windowDays + 1 }, (_, i) => addDays(toLocal(new Date()).date, i)).find((d) => !closed(d));
  const day = closed(date) && firstOpen ? firstOpen : date;

  const expire = () => {
    setHold(null);
    setStep("time");
    setError(t("holdExpired"));
  };

  const pickTime = async (startMin: number) => {
    setError("");
    try {
      const next = await send<Hold>("public/hold", {
        date: day, startMin, serviceIds: picked, stylistId,
        previous: hold ? { holdId: hold.holdId, secret: hold.secret } : undefined,
      });
      setHold(next);
      idempotency.current = crypto.randomUUID();
      setStep("confirm");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const back = () => {
    setError("");
    if (hold) void send("public/hold", { holdId: hold.holdId, secret: hold.secret }, "DELETE").catch(() => {});
    setHold(null);
    setStep(step === "confirm" ? "time" : "services");
  };

  const book = async () => {
    setError("");
    try {
      const a = await send<AppointmentView>("me/appointments", {
        holdId: hold!.holdId, secret: hold!.secret, name, notes, trxClaim: deposit ? trx : "",
        idempotencyKey: idempotency.current,
      });
      router.push(`/m/${a.token}?new=1`);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const toggle = (id: string) => {
    setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]);
    setStylistId("any");
  };
  const stylistCard = (id: string, label: string, avatar: React.ReactNode) => (
    <Card key={id} sx={{ minWidth: 104, flexShrink: 0, borderWidth: 2, borderColor: stylistId === id ? "primary.main" : undefined }}>
      <CardActionArea onClick={() => setStylistId(id)} aria-pressed={stylistId === id} sx={{ p: 1.5, display: "flex", flexDirection: "column", gap: 0.75 }}>
        {avatar}
        <Typography variant="body2" sx={{ fontWeight: 700, textAlign: "center" }}>{label}</Typography>
      </CardActionArea>
    </Card>
  );

  return (
    <Stack spacing={2.5} sx={step === "services" ? undefined : { maxWidth: 760, mx: "auto", width: "100%" }}>
      {step === "services" ? (
        <>
          <Hero business={business} onStart={() => menu.current?.scrollIntoView({ behavior: "smooth" })} />
          <HowItWorks />
        </>
      ) : (
        <>
          <Button onClick={back} startIcon={<BackIcon />} sx={{ alignSelf: "flex-start" }}>{c("back")}</Button>
          <Stepper activeStep={STEPS.indexOf(step)} alternativeLabel>
            {(["stepServices", "stepTime", "stepConfirm"] as const).map((k) => <Step key={k}><StepLabel>{t(k)}</StepLabel></Step>)}
          </Stepper>
        </>
      )}
      {error && <Alert severity="error">{error}</Alert>}

      {step === "services" && (
        <Stack spacing={2} ref={menu} sx={{ scrollMarginTop: 80 }}>
          <Typography variant="h5" component="h2" sx={{ textAlign: "center" }}>{home("services")}</Typography>
          {!data.services.length && <Alert severity="info">{t("soon")}</Alert>}
          <Stack direction="row" sx={{ gap: 1, overflowX: "auto", justifyContent: { sm: "center" }, pb: 0.5 }}>
            {[{ id: "", label: home("all") }, ...data.categories.map((x) => ({ id: x.id, label: local(x.name, x.nameBn) }))].map((x) => (
              <Chip key={x.id} label={x.label} color={category === x.id ? "primary" : "default"} variant={category === x.id ? "filled" : "outlined"} onClick={() => setCategory(x.id)} />
            ))}
          </Stack>
          {data.categories.filter((x) => !category || x.id === category).map((x) => {
            const list = data.services.filter((s) => s.categoryId === x.id);
            if (!list.length) return null;
            return (
              <Box key={x.id}>
                <Typography variant="h6" component="h3" sx={{ mb: 1 }}>{local(x.name, x.nameBn)}</Typography>
                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", lg: "1fr 1fr 1fr" }, gap: 1.5 }}>
                  {list.map((s, i) => {
                    const on = picked.includes(s.id);
                    return (
                      <Card key={s.id} sx={{ borderWidth: 2, borderColor: on ? "primary.main" : undefined, bgcolor: on ? "rgba(139,34,82,.05)" : undefined, ...rise(i), ...hoverLift }}>
                        <CardActionArea onClick={() => toggle(s.id)} aria-pressed={on} sx={{ height: "100%", display: "flex", alignItems: "center", gap: 1.5, p: 1.5, justifyContent: "flex-start" }}>
                          <CategoryBadge name={x.name} size={48} />
                          <Box sx={{ flex: 1, minWidth: 0 }}>
                            <Typography sx={{ fontWeight: 700, lineHeight: 1.3 }}>{local(s.name, s.nameBn)}</Typography>
                            <Stack direction="row" sx={{ gap: 0.5, alignItems: "center", color: "text.secondary" }}>
                              <TimeIcon sx={{ fontSize: 15 }} />
                              <Typography variant="caption">{c("min", { count: s.durationMin })}</Typography>
                            </Stack>
                            {s.description && <Typography variant="caption" color="text.secondary" component="div">{s.description}</Typography>}
                            <Stack direction="row" useFlexGap sx={{ gap: 0.75, alignItems: "center", flexWrap: "wrap", mt: 0.25 }}>
                              <Typography color="primary" sx={{ fontWeight: 800 }}>{money(s.price)}</Typography>
                              {s.deposit > 0 && <Chip size="small" variant="outlined" color="warning" icon={<WalletIcon />} label={t("deposit", { amount: money(s.deposit) })} />}
                            </Stack>
                          </Box>
                          {on ? <CheckIcon className="pop" color="primary" /> : <AddIcon color="disabled" />}
                        </CardActionArea>
                      </Card>
                    );
                  })}
                </Box>
              </Box>
            );
          })}
          {data.stylists.length > 0 && (
            <Box sx={{ pt: 2 }}>
              <Typography variant="h5" component="h2" sx={{ textAlign: "center", mb: 1.5 }}>{home("team")}</Typography>
              <Stack direction="row" useFlexGap sx={{ gap: 2.5, flexWrap: "wrap", justifyContent: "center" }}>
                {data.stylists.map((s, i) => (
                  <Stack key={s.id} sx={{ alignItems: "center", gap: 0.5, ...rise(i) }}>
                    <PersonAvatar name={s.name} src={s.avatar} size={68} />
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>{s.name}</Typography>
                  </Stack>
                ))}
              </Stack>
            </Box>
          )}
          {picked.length > 0 && (
            <Paper elevation={10} sx={{ position: "fixed", bottom: 12, left: 12, right: 12, p: 1.5, zIndex: 10, maxWidth: 560, mx: "auto", borderRadius: 999, pl: 3, ...rise() }}>
              <Stack direction="row" sx={{ alignItems: "center", gap: 2 }}>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="h6" sx={{ lineHeight: 1.2 }}>{money(total)}</Typography>
                  <Typography variant="caption" color="text.secondary">{t("selected", { count: picked.length })} · {c("min", { count: duration })}</Typography>
                </Box>
                <Button variant="contained" size="large" endIcon={<NextIcon />} onClick={() => { setStep("time"); window.scrollTo({ top: 0 }); }}>{t("chooseTime")}</Button>
              </Stack>
            </Paper>
          )}
        </Stack>
      )}

      {step === "time" && (
        !stylists.length ? (
          <Alert severity="info">{t("noStylist")}</Alert>
        ) : (
          <Stack spacing={2} sx={rise()}>
            <Typography variant="h6">{t("chooseStylist")}</Typography>
            <Stack direction="row" sx={{ gap: 1, overflowX: "auto", pb: 0.5 }}>
              {stylistCard("any", c("anyAvailable"), <Box sx={{ width: 52, height: 52, borderRadius: "50%", display: "grid", placeItems: "center", bgcolor: "rgba(139,34,82,.1)", color: "primary.main" }}><PeopleIcon /></Box>)}
              {stylists.map((s) => stylistCard(s.id, s.name, <PersonAvatar name={s.name} src={s.avatar} size={52} />))}
            </Stack>
            <Typography variant="h6">{t("chooseDay")}</Typography>
            <DayStrip value={day} onChange={setDate} days={business.windowDays} closed={closed} />
            <SlotGrid url={`public/availability?date=${day}&serviceIds=${picked.join(",")}&stylistId=${stylistId}`} selected={null} onPick={(m) => !busy && void pickTime(m)} />
          </Stack>
        )
      )}

      {step === "confirm" && hold && (
        <>
          <Countdown until={hold.expiresAt} total={business.holdMinutes * 60} onExpire={expire} />
          <Card sx={rise(1)}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 1 }}>{t("summary")}</Typography>
              <Stack direction="row" sx={{ gap: 1.5, alignItems: "center", mb: 1.5, p: 1.5, borderRadius: 3, bgcolor: "rgba(139,34,82,.06)" }}>
                <PersonAvatar name={hold.stylistName} src={data?.stylists.find((x) => x.name === hold.stylistName)?.avatar} />
                <Box>
                  <Typography sx={{ fontWeight: 700 }}>{f.dateTime(hold.startAt)}</Typography>
                  <Typography variant="body2" color="text.secondary">{c("stylist")}: {hold.stylistName}</Typography>
                </Box>
              </Stack>
              {services.map((s) => <Row key={s.id} label={`${local(s.name, s.nameBn)} (${c("min", { count: s.durationMin })})`} value={money(s.price)} />)}
              {tax > 0 && <Row label={t("tax", { percent: f.number(business.taxPercent) })} value={money(tax)} />}
              <Row strong label={c("total")} value={money(total + tax)} />
              {deposit > 0 && <Row strong label={t("depositToConfirm")} value={money(deposit)} />}
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>{local(business.policyText, business.policyTextBn)}</Typography>
              {services.map((s) => (
                <Typography key={s.id} variant="caption" color="text.secondary" component="div">
                  {t("freeCancel", { service: local(s.name, s.nameBn), hours: s.cancelWindowHours })}
                  {s.deposit > 0 && !s.refundLate && ` ${t("depositLost")}`}
                </Typography>
              ))}
            </CardContent>
          </Card>
          {!session.ready ? null : !session.signedIn ? (
            <Card sx={rise(2)}><CardContent><SignIn googleEnabled={data.googleEnabled} /></CardContent></Card>
          ) : (
            <Stack spacing={1.5} sx={rise(2)}>
              {me.data && <Typography variant="body2">{t("bookingAs", { name: me.data.name || me.data.phone, phone: me.data.phone })}</Typography>}
              {me.data && !me.data.name && <TextField label={t("yourName")} value={name} onChange={(e) => setName(e.target.value)} required />}
              <TextField label={t("notesHint")} multiline minRows={2} value={notes} onChange={(e) => setNotes(e.target.value)} slotProps={{ htmlInput: { maxLength: 500 } }} />
              {deposit === 0 ? (
                <Alert icon={<WalletIcon />} severity="success">{t("payAtSalon")}</Alert>
              ) : (
                <>
                  <Alert severity="warning" icon={<WalletIcon />}>
                    {t("sendDeposit", { amount: money(deposit) })}
                    {business.bkashNumber && <div>bKash: <b>{business.bkashNumber}</b></div>}
                    {business.nagadNumber && <div>Nagad: <b>{business.nagadNumber}</b></div>}
                    {!business.bkashNumber && !business.nagadNumber && business.phone && <div>{t("call", { phone: business.phone })}</div>}
                  </Alert>
                  <TextField label={t("trx")} value={trx} onChange={(e) => setTrx(e.target.value)} />
                </>
              )}
              <FormControlLabel control={<Checkbox checked={agree} onChange={(e) => setAgree(e.target.checked)} />} label={t("agree")} />
              <Button variant="contained" size="large" startIcon={<CheckIcon />} onClick={book} loading={busy} disabled={!agree || !me.data || (!me.data.name && name.trim().length < 2)}>
                {t("confirm")}
              </Button>
            </Stack>
          )}
        </>
      )}
    </Stack>
  );
}
