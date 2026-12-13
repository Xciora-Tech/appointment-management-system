"use client";
import { useTranslations } from "next-intl";
import { Box, Button, Card, CardContent, Divider, Stack, Typography } from "@mui/material";
import { PrintButton } from "@/components/common/Print";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import { Brand } from "@/components/art/Logo";
import { useFormat, useLocalized } from "@/components/common/i18n";
import { BRAND_GRADIENT, rise } from "@/components/common/theme";
import { Row, StatusChip } from "@/components/common/ui";
import type { Business } from "@/lib/salon-template";
import type { AppointmentView } from "@/types";

/** Printable invoice. "Save as PDF" is the browser's print dialog, which also handles Bangla correctly. */
export function Invoice({ a, business }: { a: AppointmentView; business: Business }) {
  const t = useTranslations("invoice");
  const c = useTranslations("common");
  const method = useTranslations("method");
  const f = useFormat();
  const local = useLocalized();
  const money = (v: number) => f.money(v, business.currencySymbol);
  const share = () => {
    const text = t("shareText", { business: business.name, code: a.code, total: money(a.totals.total), balance: money(a.totals.balance), link: `${location.origin}/m/${a.token}/invoice` });
    window.open(`https://wa.me/${a.phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  };
  return (
    <Stack spacing={2} sx={{ ...rise(1), maxWidth: 720, mx: "auto" }}>
      <Stack direction="row" useFlexGap className="no-print" sx={{ gap: 1, flexWrap: "wrap", justifyContent: "flex-end" }}>
        <PrintButton variant="contained" title={`${a.code}`} />
        <Button variant="outlined" color="success" startIcon={<WhatsAppIcon />} onClick={share} sx={{ borderRadius: 99 }}>{t("share")}</Button>
      </Stack>
      <Card sx={{ overflow: "hidden", border: "1px solid", borderColor: "rgba(139,34,82,.12)", borderRadius: { xs: 4, sm: 5 }, boxShadow: "0 14px 40px rgba(65,1,49,.07)" }}>
        <Box sx={{ height: 4, background: BRAND_GRADIENT, printColorAdjust: "exact" }} />
        <CardContent sx={{ p: { xs: 2.5, sm: 4 } }}>
          <Stack direction="row" useFlexGap sx={{ justifyContent: "space-between", alignItems: "center", gap: 2, flexWrap: "wrap" }}>
            <Brand name={business.name} logo={business.logo} size={44} subtitle={[business.address, business.phone].filter(Boolean).join(" · ")} />
            <StatusChip status={a.status} />
          </Stack>
          <Divider sx={{ my: 2.25 }} />
          <Row label={t("title")} value={a.code} />
          <Row label={t("client")} value={`${a.customerName} (${a.phone})`} />
          <Row label={t("appointment")} value={f.dateTime(a.startAt)} />
          <Row label={c("stylist")} value={a.stylistName} />
          <Divider sx={{ my: 2.25 }} />
          {a.lines.map((l) => <Row key={l.serviceId} label={local(l.name, l.nameBn)} value={money(l.price)} />)}
          <Divider sx={{ my: 1.5, borderStyle: "dashed" }} />
          <Row label={t("subtotal")} value={money(a.totals.subtotal)} />
          {a.totals.discount > 0 && <Row label={t("discount")} value={`-${money(a.totals.discount)}`} />}
          {a.totals.tax > 0 && <Row label={t("tax", { percent: f.number(a.taxPercent) })} value={money(a.totals.tax)} />}
          {a.tip > 0 && <Row label={t("tip")} value={money(a.tip)} />}
          <Row strong label={c("total")} value={money(a.totals.total)} />
          {a.payments.map((p) => (
            <Row key={p.id}
              label={[t(p.kind === "payment" ? "paidLine" : p.status === "due" ? "refundDue" : "refunded"), p.method && method(p.method as "cash"), p.trxId].filter(Boolean).join(" · ")}
              value={`${p.kind === "refund" ? "-" : ""}${money(p.amount)}`} />
          ))}
          <Box sx={{ mt: 1.5, px: 1.75, py: 1.1, borderRadius: 99, bgcolor: "rgba(139,34,82,.065)", printColorAdjust: "exact" }}>
            <Row strong label={c("balance")} value={money(a.totals.balance)} />
          </Box>
          {a.status === "cancelled" ? (
            <Typography color="error" sx={{ mt: 2 }}>{t("cancelled")}</Typography>
          ) : (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 2, textAlign: "center" }}>{t("thanks")}</Typography>
          )}
        </CardContent>
      </Card>
    </Stack>
  );
}
