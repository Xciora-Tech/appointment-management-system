"use client";
import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Alert, Box, Button, Card, CardContent, Divider, Stack, TextField, Typography } from "@mui/material";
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
      <Card sx={rise(1)}>
        <CardContent>
          <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", mb: 1.5 }}>
            <Typography variant="h6">{a.code}</Typography>
            <StatusChip status={a.status} />
          </Stack>
          <Stack direction="row" sx={{ gap: 1.5, alignItems: "center", p: 1.5, borderRadius: 3, bgcolor: "rgba(139,34,82,.06)" }}>
            <PersonAvatar name={a.stylistName} />
            <Box>
              <Typography sx={{ fontWeight: 700 }}>{f.dateTime(a.startAt)}</Typography>
              <Typography variant="body2" color="text.secondary">{c("stylist")}: {a.stylistName}</Typography>
            </Box>
          </Stack>
          <Divider sx={{ my: 1.5 }} />
          {a.lines.map((l) => <Row key={l.serviceId} label={local(l.name, l.nameBn)} value={money(l.price)} />)}
          <Row strong label={c("total")} value={money(a.totals.total)} />
          <Row label={c("paid")} value={money(a.totals.paid)} />
          {a.totals.refundDue > 0 && <Row label={t("refundDue")} value={money(a.totals.refundDue)} />}
          {a.totals.refunded > 0 && <Row label={t("refunded")} value={money(a.totals.refunded)} />}
          {a.totals.balance > 0 && <Row strong label={c("balance")} value={money(a.totals.balance)} />}
          {a.notes && <Row label={c("notes")} value={a.notes} />}
        </CardContent>
      </Card>
      <Button variant="outlined" startIcon={<ReceiptIcon />} component={Link} href={`/m/${token}/invoice`}>{t("invoice")}</Button>
      {a.reschedule && (a.reschedule.ok ? (
        <Button variant="contained" startIcon={<MoveIcon />} onClick={() => { setStart(null); setDialog("reschedule"); }}>{t("reschedule", { left: a.reschedule.left })}</Button>
      ) : (
        <Alert severity="info">{local(a.reschedule.reason, reasonBn(a.reschedule.reason))}</Alert>
      ))}
      {a.cancel && <Button color="error" startIcon={<CancelIcon />} onClick={() => setDialog("cancel")}>{t("cancel")}</Button>}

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
