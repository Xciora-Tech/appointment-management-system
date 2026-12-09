"use client";
import { useTranslations } from "next-intl";
import { useFormat } from "@/components/common/i18n";
import ReceiptIcon from "@mui/icons-material/ReceiptLong";
import { useState } from "react";
import { Alert, Box, Button, Card, CardContent, Checkbox, FormControlLabel, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { useAdmin } from "@/components/admin/AdminShell";
import { ServiceChecklist, type Catalog } from "@/components/admin/NewBooking";
import { Invoice } from "@/components/common/Invoice";
import { SlotGrid } from "@/components/common/SlotPicker";
import { FormDialog, Loading, PageTitle, STATUS_STYLE, StatusChip, useAction } from "@/components/common/ui";
import { useGet, useSend } from "@/redux/hooks";
import { toPaisa, toTaka } from "@/lib/money";
import { NEXT_STATUS, OPEN_STATUSES, type Status } from "@/lib/policy";
import { toLocal } from "@/lib/time";
import type { AppointmentView, SettingsData, PublicData } from "@/types";

type Send = (body: Record<string, unknown>) => Promise<unknown>;
type Props = { a: AppointmentView; post: Send; onClose: () => void };

function Methods({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const t = useTranslations("admin.detail");
  const method = useTranslations("method");
  return (
    <TextField select label={t("method")} value={value} onChange={(e) => onChange(e.target.value)}>
      {(["cash", "bkash", "nagad"] as const).map((m) => <MenuItem key={m} value={m}>{method(m)}</MenuItem>)}
    </TextField>
  );
}

function PaymentDialog({ a, post, onClose }: Props) {
  const t = useTranslations("admin.detail");
  const depositLeft = Math.max(0, a.deposit - a.totals.paid);
  const [amount, setAmount] = useState(String(toTaka(a.status === "pending" && depositLeft ? depositLeft : a.totals.balance)));
  const [method, setMethod] = useState(a.trxClaim ? "bkash" : "cash");
  const [trxId, setTrx] = useState(a.status === "pending" ? a.trxClaim : "");
  const [key] = useState(() => crypto.randomUUID());
  return (
    <FormDialog title={t("recordPayment")} submitLabel={t("record")} onClose={onClose} onSubmit={() => post({ action: "payment", amount: toPaisa(amount), method, trxId, key })}>
      {a.trxClaim && <Alert severity="info">{t("claim", { trx: a.trxClaim })}</Alert>}
      <TextField label={t("amount", { symbol: "৳" })} type="number" required value={amount} onChange={(e) => setAmount(e.target.value)} slotProps={{ htmlInput: { min: 1, step: "0.01" } }} />
      <Methods value={method} onChange={setMethod} />
      {method !== "cash" && <TextField label={t("trxId")} required value={trxId} onChange={(e) => setTrx(e.target.value)} />}
    </FormDialog>
  );
}

function RefundDialog({ a, post, onClose, paymentId }: Props & { paymentId: string }) {
  const t = useTranslations("admin.detail");
  const f = useFormat();
  const [method, setMethod] = useState("cash");
  const [trxId, setTrx] = useState("");
  const amount = a.payments.find((p) => p.id === paymentId)?.amount ?? 0;
  return (
    <FormDialog title={t("markRefund", { amount: f.money(amount) })} onClose={onClose} onSubmit={() => post({ action: "refund", paymentId, method, trxId })}>
      <Methods value={method} onChange={setMethod} />
      {method !== "cash" && <TextField label={t("trxId")} required value={trxId} onChange={(e) => setTrx(e.target.value)} />}
    </FormDialog>
  );
}

function CancelDialog({ a, post, onClose, canOverride }: Props & { canOverride: boolean }) {
  const t = useTranslations("admin.detail");
  const c = useTranslations("common");
  const f = useFormat();
  const [by, setBy] = useState<"salon" | "customer">("salon");
  const [override, setOverride] = useState(false);
  const [reason, setReason] = useState("");
  const paid = Math.max(0, a.totals.paid - a.totals.refunded);
  const refund = by === "salon" || override ? paid : (a.cancel?.refund ?? paid);
  return (
    <FormDialog title={t("cancelTitle")} color="error" submitLabel={t("cancelTitle")} onClose={onClose}
      onSubmit={() => post({ action: "cancel", by, override: by === "customer" && override, reason })}>
      <TextField select label={t("who")} value={by} onChange={(e) => setBy(e.target.value as "salon")}>
        <MenuItem value="salon">{t("bySalon")}</MenuItem>
        <MenuItem value="customer">{t("byClient")}</MenuItem>
      </TextField>
      {by === "customer" && canOverride && a.cancel?.late && (
        <FormControlLabel control={<Checkbox checked={override} onChange={(e) => setOverride(e.target.checked)} />} label={t("override")} />
      )}
      <Alert severity="info">{t("refundOf", { refund: f.money(refund), paid: f.money(paid) })}</Alert>
      <TextField label={c("reasonRequired")} required value={reason} onChange={(e) => setReason(e.target.value)} />
    </FormDialog>
  );
}

function RescheduleDialog({ a, post, onClose }: Props) {
  const t = useTranslations("admin.detail");
  const c = useTranslations("common");
  const f = useFormat();
  const catalog = useGet<PublicData>("public");
  const [date, setDate] = useState(() => toLocal(new Date(a.startAt)).date);
  const [stylistId, setStylist] = useState(a.stylistId);
  const [start, setStart] = useState<number | null>(null);
  const [reason, setReason] = useState("");
  return (
    <FormDialog title={t("reschedule")} submitLabel={t("move")} disabled={start === null} onClose={onClose}
      onSubmit={() => post({ action: "reschedule", date, startMin: start, stylistId, reason })}>
      <TextField label={c("date")} type="date" value={date} onChange={(e) => { setDate(e.target.value); setStart(null); }} slotProps={{ inputLabel: { shrink: true } }} />
      <TextField select label={c("stylist")} value={catalog.data ? stylistId : ""} onChange={(e) => { setStylist(e.target.value); setStart(null); }}>
        {catalog.data?.stylists.map((s) => <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>)}
      </TextField>
      {date && <SlotGrid url={`admin/availability?date=${date}&serviceIds=${a.lines.map((l) => l.serviceId).join(",")}&stylistId=${stylistId}&ignore=${a.id}`} selected={start} onPick={setStart} />}
      {start !== null && <Typography sx={{ fontWeight: 700 }}>{t("newTime", { time: `${f.day(date)} ${f.minutes(start)}` })}</Typography>}
      <TextField label={c("reasonRequired")} required value={reason} onChange={(e) => setReason(e.target.value)} />
    </FormDialog>
  );
}

function EditDialog({ a, post, onClose }: Props) {
  const t = useTranslations("admin.detail");
  const c = useTranslations("common");
  const catalog = useGet<Catalog>("admin/catalog");
  const [notes, setNotes] = useState(a.notes);
  const [serviceIds, setServices] = useState(a.lines.map((l) => l.serviceId));
  const [reason, setReason] = useState("");
  const changed = serviceIds.join() !== a.lines.map((l) => l.serviceId).join();
  return (
    <FormDialog title={t("editTitle")} onClose={onClose} onSubmit={() => post({ action: "edit", notes, serviceIds: changed ? serviceIds : undefined, reason })}>
      {catalog.data && a.status !== "completed" && <ServiceChecklist services={catalog.data.services} value={serviceIds} onChange={setServices} />}
      <TextField label={c("notes")} multiline value={notes} onChange={(e) => setNotes(e.target.value)} />
      <TextField label={c("reasonRequired")} required value={reason} onChange={(e) => setReason(e.target.value)} />
    </FormDialog>
  );
}

function AdjustDialog({ a, post, onClose }: Props) {
  const t = useTranslations("admin.detail");
  const [discount, setDiscount] = useState(String(toTaka(a.totals.discount)));
  const [tip, setTip] = useState(String(toTaka(a.tip)));
  return (
    <FormDialog title={t("adjust")} onClose={onClose} onSubmit={() => post({ action: "adjust", discount: toPaisa(discount), tip: toPaisa(tip) })}>
      <TextField label={t("discount", { symbol: "৳" })} type="number" value={discount} onChange={(e) => setDiscount(e.target.value)} slotProps={{ htmlInput: { min: 0, step: "0.01" } }} />
      <TextField label={t("tip", { symbol: "৳" })} type="number" value={tip} onChange={(e) => setTip(e.target.value)} slotProps={{ htmlInput: { min: 0, step: "0.01" } }} />
    </FormDialog>
  );
}

export function AppointmentDetail({ id }: { id: string }) {
  const t = useTranslations("admin.detail");
  const c = useTranslations("common");
  const status = useTranslations("status");
  const f = useFormat();
  const { can, me } = useAdmin();
  const { data: a, error } = useGet<AppointmentView>(`admin/appointments/${id}`);
  const shop = useGet<PublicData>("public");
  const settings = useGet<SettingsData>(can("settings.view") ? "admin/settings" : null);
  const [send] = useSend();
  const act = useAction();
  const [dialog, setDialog] = useState<"payment" | "cancel" | "reschedule" | "edit" | "adjust" | null>(null);
  const [refund, setRefund] = useState("");
  if (!a || !shop.data) return <Loading error={error || shop.error} />;

  const post: Send = (body) => send(`admin/appointments/${id}`, body);
  const close = () => setDialog(null);
  const closed = a.status === "cancelled" || a.status === "no_show";
  const open = OPEN_STATUSES.includes(a.status);
  const edit = can("appointments.edit");

  return (
    <Stack spacing={2} sx={{ maxWidth: 720 }}>
      <PageTitle title={a.customerName} subtitle={a.code} icon={<ReceiptIcon />}><StatusChip status={a.status} /></PageTitle>
      <Stack direction="row" useFlexGap className="no-print" sx={{ flexWrap: "wrap", gap: 1 }}>
        {edit && NEXT_STATUS[a.status].map((s) => (
          <Button key={s} variant="contained" color={s === "no_show" ? "error" : "primary"}
            onClick={() => { if (s !== "no_show" || window.confirm(t("confirmNoShow"))) void act(() => post({ action: "status", status: s })); }}>
            {status(s)}
          </Button>
        ))}
        {can("payments.create") && !closed && a.totals.balance > 0 && <Button variant="outlined" onClick={() => setDialog("payment")}>{t("recordPayment")}</Button>}
        {can("payments.edit") && !closed && <Button variant="outlined" onClick={() => setDialog("adjust")}>{t("adjust")}</Button>}
        {edit && !me.stylist && !closed && <Button variant="outlined" onClick={() => setDialog("edit")}>{c("edit")}</Button>}
        {edit && !me.stylist && open && <Button variant="outlined" onClick={() => setDialog("reschedule")}>{t("reschedule")}</Button>}
        {edit && !me.stylist && !closed && a.status !== "completed" && <Button color="error" onClick={() => setDialog("cancel")}>{t("cancel")}</Button>}
      </Stack>
      {can("payments.approve") && a.payments.filter((p) => p.kind === "refund" && p.status === "due").map((p) => (
        <Alert key={p.id} severity="warning" className="no-print" action={<Button color="inherit" onClick={() => setRefund(p.id)}>{t("markPaid")}</Button>}>
          {t("refundDue", { amount: f.money(p.amount) })} {p.note}
        </Alert>
      ))}
      {a.notes && <Alert severity="info" className="no-print">{t("clientNotes", { notes: a.notes })}</Alert>}
      <Invoice a={a} business={settings.data?.business ?? shop.data.business} />
      <Card className="no-print">
        <CardContent>
          <Typography variant="h6" sx={{ mb: 1 }}>{t("history")}</Typography>
          {a.history.map((h, i) => (
            <Stack key={i} direction="row" sx={{ gap: 1.5, position: "relative", pb: 1.5, "&:not(:last-of-type)::before": { content: '""', position: "absolute", left: 6, top: 18, bottom: 0, width: 2, bgcolor: "divider" } }}>
              <Box sx={{ width: 14, height: 14, mt: "4px", borderRadius: "50%", flexShrink: 0, bgcolor: STATUS_STYLE[h.status as Status].hex }} />
              <Box>
                <Typography variant="body2" sx={{ fontWeight: 700 }}>{status(h.status as Status)}</Typography>
                <Typography variant="caption" color="text.secondary">{f.dateTime(h.at)} · {h.by}{h.note && ` · ${h.note}`}</Typography>
              </Box>
            </Stack>
          ))}
        </CardContent>
      </Card>
      {dialog === "payment" && <PaymentDialog a={a} post={post} onClose={close} />}
      {dialog === "cancel" && <CancelDialog a={a} post={post} onClose={close} canOverride={can("appointments.approve")} />}
      {dialog === "reschedule" && <RescheduleDialog a={a} post={post} onClose={close} />}
      {dialog === "edit" && <EditDialog a={a} post={post} onClose={close} />}
      {dialog === "adjust" && <AdjustDialog a={a} post={post} onClose={close} />}
      {refund && <RefundDialog a={a} post={post} onClose={() => setRefund("")} paymentId={refund} />}
    </Stack>
  );
}
