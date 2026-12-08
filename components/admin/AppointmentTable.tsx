"use client";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Box, Card, CardActionArea, Chip, Stack, Typography } from "@mui/material";
import { PersonAvatar } from "@/components/art/Illustrations";
import { useFormat, useLocalized } from "@/components/common/i18n";
import { hoverLift, rise } from "@/components/common/theme";
import { EmptyState, STATUS_STYLE, StatusChip } from "@/components/common/ui";
import type { AppointmentView } from "@/types";

/** Cards rather than a table so it reads well at 360px. */
export function AppointmentList({ items }: { items: AppointmentView[] }) {
  const t = useTranslations("admin.list");
  const f = useFormat();
  const local = useLocalized();
  if (!items.length) return <EmptyState text={t("empty")} />;
  return (
    <Stack spacing={1.25}>
      {items.map((a, i) => (
        <Card key={a.id} sx={{ borderLeft: 5, borderLeftColor: STATUS_STYLE[a.status].hex, ...rise(i), ...hoverLift }}>
          <CardActionArea component={Link} href={`/admin/appointments/${a.id}`} sx={{ display: "flex", gap: 1.5, p: 1.5, justifyContent: "flex-start", alignItems: "flex-start" }}>
            <PersonAvatar name={a.customerName} />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Stack direction="row" useFlexGap sx={{ justifyContent: "space-between", gap: 1, flexWrap: "wrap" }}>
                <Typography sx={{ fontWeight: 700 }}>{a.customerName}</Typography>
                <StatusChip status={a.status} />
              </Stack>
              <Typography variant="body2" sx={{ fontWeight: 600 }} color="primary">{f.dateTime(a.startAt)} · {a.stylistName}</Typography>
              <Typography variant="body2" color="text.secondary">{a.lines.map((l) => local(l.name, l.nameBn)).join(", ")}</Typography>
              <Stack direction="row" useFlexGap sx={{ gap: 0.75, flexWrap: "wrap", alignItems: "center", mt: 0.5 }}>
                <Typography variant="caption" color="text.secondary">{a.code} · {a.phone} · <b>{f.money(a.totals.total)}</b></Typography>
                {a.totals.balance > 0 && <Chip size="small" variant="outlined" color="warning" label={t("due", { amount: f.money(a.totals.balance) })} />}
                {a.totals.refundDue > 0 && <Chip size="small" variant="outlined" color="error" label={t("refundDue", { amount: f.money(a.totals.refundDue) })} />}
              </Stack>
            </Box>
          </CardActionArea>
        </Card>
      ))}
    </Stack>
  );
}
