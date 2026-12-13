"use client";
import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Alert, Avatar, Box, Button, Card, CardContent, Divider, Stack, TextField, Typography } from "@mui/material";
import ReceiptIcon from "@mui/icons-material/ReceiptLong";
import MoveIcon from "@mui/icons-material/EventRepeat";
import CancelIcon from "@mui/icons-material/EventBusy";
import { PersonAvatar, SuccessArt } from "@/components/art/Illustrations";
import { useFormat, useLocalized } from "@/components/common/i18n";
import { DayStrip, SlotGrid } from "@/components/common/SlotPicker";
import { rise } from "@/components/common/theme";
import { FormDialog, Loading, Row, StatusChip } from "@/components/common/ui";
import { useGet, useSend } from "@/redux/hooks";
import { toLocal } from "@/lib/time";
import { reasonBn } from "@/lib/reason-bn";
import type { AppointmentView, PublicData } from "@/types";

export function ManageBooking({ token, data, isNew }: { token: string; data: PublicData; isNew: boolean }) {
  const { business } = data;
  const t = useTranslations("manage");
  const c = useTranslations("common");
  const f = useFormat();
  const local = useLocalized();
  const money = (v: number) => f.money(v, business.currencySymbol);
  const { data: a, error } = useGet<AppointmentView>(`manage/${token}`);
  const [send] = useSend();
  const [dialog, setDialog] = useState<"cancel" | "reschedule" | null>(null);
  const [reason, setReason] = useState("");
  const [date, setDate] = useState(() => toLocal(new Date()).date);
  const [start, setStart] = useState<number | null>(null);

  if (!a) return <Loading error={error} />;
  return (
    <Stack spacing={2}>
      {isNew && a.status !== "cancelled" && (
        <Stack spacing={1} sx={{ textAlign: "center", ...rise() }}>
          <SuccessArt pending={a.status === "pending"} />
          <Typography variant="h6" component="p">
            {a.status === "pending" ? t("pendingBanner", { amount: money(a.deposit) }) : t("bookedBanner")}
          </Typography>
        </Stack>
      )}
      <Box sx={{ textAlign: "center", mb: 1, ...rise(1) }}>
        <Typography sx={{ color: "primary.main", fontSize: ".72rem", letterSpacing: ".2em", textTransform: "uppercase" }}>{t("title")}</Typography>
        <Typography component="h1" sx={{ fontFamily: "Georgia, serif", fontWeight: 700, fontSize: { xs: "1.7rem", sm: "2rem" }, color: "#321b2a" }}>{t("appointment")}</Typography>
      </Box>
      <Card sx={{ ...rise(1), border: "1px solid", borderColor: "divider", borderRadius: 4, boxShadow: "0 12px 36px rgba(45,20,35,.08)" }}>
        <CardContent sx={{ p: { xs: 2.5, sm: 4 }, "&:last-child": { pb: { xs: 2.5, sm: 4 } } }}>
          <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", mb: 2 }}>
            <Box>
              <Typography sx={{ color: "primary.main", fontSize: ".72rem", fontWeight: 700, letterSpacing: ".12em", textTransform: "uppercase" }}>{t("confirmation")}</Typography>
              <Typography variant="h6" sx={{ fontFamily: "Georgia, serif", fontWeight: 700 }}>{a.code}</Typography>
            </Box>
            <StatusChip status={a.status} />
          </Stack>
          <Divider sx={{ mb: 2.25 }} />
          <Stack direction="row" sx={{ gap: 1.5, alignItems: "center", p: 1.75, borderRadius: 3, bgcolor: "rgba(139,34,82,.045)", mb: 2.25 }}>
            <Avatar sx={{ bgcolor: "#5f8bd0", width: 48, height: 48 }}>{a.stylistName.trim().charAt(0).toUpperCase()}</Avatar>
            <Box>
              <Typography sx={{ fontWeight: 700 }}>{f.dateTime(a.startAt)}</Typography>
              <Typography variant="body2" color="text.secondary">{c("stylist")} {a.stylistName}</Typography>
            </Box>
          </Stack>
          <Divider sx={{ mb: 1.5 }} />
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: .75, textTransform: "uppercase" }}>{t("services")}</Typography>
          {a.lines.map((l) => <Row key={l.serviceId} label={local(l.name, l.nameBn)} value={money(l.price)} />)}
          <Row strong label={c("total")} value={money(a.totals.total)} />
          {(a.totals.paid > 0 || a.totals.refundDue > 0 || a.totals.refunded > 0 || a.totals.balance > 0 || a.notes) && <Divider sx={{ mt: 1.5 }} />}
          {a.totals.paid > 0 && <Row label={c("paid")} value={money(a.totals.paid)} />}
          {a.totals.refundDue > 0 && <Row label={t("refundDue")} value={money(a.totals.refundDue)} />}
          {a.totals.refunded > 0 && <Row label={t("refunded")} value={money(a.totals.refunded)} />}
          {a.totals.balance > 0 && <Row strong label={c("balance")} value={money(a.totals.balance)} />}
          {a.notes && <Row label={c("notes")} value={a.notes} />}
        </CardContent>
      </Card>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mt: 1, width: "100%" }}>
        {a.reschedule?.ok && <Button fullWidth variant="contained" startIcon={<MoveIcon />} onClick={() => { setStart(null); setDialog("reschedule"); }} sx={{ minHeight: 52, flex: 1.25, borderRadius: 99, background: "linear-gradient(100deg,#7b1650,#cf5572)", boxShadow: "0 8px 20px rgba(123,22,80,.2)", transition: "transform .18s ease, box-shadow .18s ease", "&:hover": { transform: "translateY(-3px)", boxShadow: "0 12px 26px rgba(123,22,80,.28)" }, "&:active": { transform: "scale(.98)" }, "@media (prefers-reduced-motion: reduce)": { transition: "none", "&:hover": { transform: "none" } } }}>{t("reschedule", { left: a.reschedule.left })}</Button>}
        <Button fullWidth variant="outlined" startIcon={<ReceiptIcon />} component={Link} href={`/m/${token}/invoice`} sx={{ minHeight: 52, flex: 1, borderRadius: 99, transition: "transform .18s ease, background-color .18s ease", "&:hover": { transform: "translateY(-3px)", backgroundColor: "rgba(139,34,82,.04)" }, "&:active": { transform: "scale(.98)" }, "@media (prefers-reduced-motion: reduce)": { transition: "none", "&:hover": { transform: "none" } } }}>{t("invoice")}</Button>
        {a.cancel && <Button fullWidth color="error" variant="outlined" startIcon={<CancelIcon />} onClick={() => setDialog("cancel")} sx={{ minHeight: 52, flex: 1, borderRadius: 99, transition: "transform .18s ease, background-color .18s ease", "&:hover": { transform: "translateY(-3px)", backgroundColor: "rgba(211,47,47,.04)" }, "&:active": { transform: "scale(.98)" }, "@media (prefers-reduced-motion: reduce)": { transition: "none", "&:hover": { transform: "none" } } }}>{t("cancel")}</Button>}
      </Stack>
      {a.reschedule && !a.reschedule.ok && (
        <Alert severity="info">{local(a.reschedule.reason, reasonBn(a.reschedule.reason))}</Alert>
      )}

      {dialog === "cancel" && a.cancel && (
        <FormDialog title={t("cancelTitle")} color="error" submitLabel={t("cancelYes")} onClose={() => setDialog(null)}
          onSubmit={() => send(`manage/${token}`, { action: "cancel", reason, expectedRefund: a.cancel!.refund })}>
          <Typography variant="body2">{local(business.policyText, business.policyTextBn)}</Typography>
          <Alert severity={a.cancel.withheld > 0 ? "warning" : "info"}>
            <Row label={t("youPaid")} value={money(a.cancel.paid)} />
            <Row label={t("notRefundable")} value={money(a.cancel.withheld)} />
            <Row strong label={t("youGet")} value={money(a.cancel.refund)} />
          </Alert>
          <TextField label={t("reasonOptional")} value={reason} onChange={(e) => setReason(e.target.value)} />
        </FormDialog>
      )}
      {dialog === "reschedule" && (
        <FormDialog title={t("newTime")} submitLabel={t("move")} disabled={start === null} onClose={() => setDialog(null)}
          onSubmit={() => send(`manage/${token}`, { action: "reschedule", date, startMin: start })}>
          <DayStrip value={date} onChange={(d) => { setDate(d); setStart(null); }} days={business.windowDays} />
          <SlotGrid url={`manage/${token}?date=${date}`} selected={start} onPick={setStart} />
          {start !== null && <Typography>{f.day(date, { day: "numeric", month: "long" })} · <b>{f.minutes(start)}</b></Typography>}
        </FormDialog>
      )}
    </Stack>
  );
}
