"use client";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Box, Card, CardActionArea, Chip, Divider, Stack, Typography } from "@mui/material";
import { PersonAvatar } from "@/components/art/Illustrations";
import { useFormat, useLocalized } from "@/components/common/i18n";
import { EmptyState, StatusChip } from "@/components/common/ui";
import type { AppointmentView } from "@/types";

/** Cards rather than a table so it reads well at 360px. */
export function AppointmentList({ items }: { items: AppointmentView[] }) {
  const t = useTranslations("admin.list");
  const f = useFormat();
  const local = useLocalized();
  if (!items.length) return <EmptyState text={t("empty")} />;
  return (
    <Card sx={{ bgcolor: "rgba(255,255,255,.54)", boxShadow: "none", overflow: "hidden" }}>
      {items.map((a, i) => (
        <Box key={a.id}>
          <CardActionArea component={Link} href={`/admin/appointments/${a.id}`} sx={{ display: "flex", gap: { xs: 1, sm: 1.5 }, p: { xs: 1.25, sm: 1.5 }, justifyContent: "flex-start", alignItems: "center" }}>
            <PersonAvatar name={a.customerName} size={38} />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontWeight: 700, lineHeight: 1.3 }} noWrap>{a.customerName}</Typography>
              <Typography variant="caption" sx={{ display: "block", color: "primary.main", fontWeight: 600 }} noWrap>{f.dateTime(a.startAt)} · {a.stylistName}</Typography>
              <Typography variant="body2" color="text.secondary" noWrap>{a.lines.map((l) => local(l.name, l.nameBn)).join(", ")}</Typography>
              <Stack direction="row" useFlexGap sx={{ gap: 0.75, flexWrap: "wrap", alignItems: "center", mt: 0.35 }}>
                <Typography variant="caption" color="text.secondary">{a.code} · {a.phone} · <b>{f.money(a.totals.total)}</b></Typography>
                {a.totals.balance > 0 && <Chip size="small" variant="outlined" color="warning" label={t("due", { amount: f.money(a.totals.balance) })} />}
                {a.totals.refundDue > 0 && <Chip size="small" variant="outlined" color="error" label={t("refundDue", { amount: f.money(a.totals.refundDue) })} />}
              </Stack>
            </Box>
            <Box sx={{ flex: "none" }}><StatusChip status={a.status} /></Box>
          </CardActionArea>
          {i < items.length - 1 && <Divider sx={{ borderColor: "rgba(139,34,82,.08)" }} />}
        </Box>
      ))}
    </Card>
  );
}
