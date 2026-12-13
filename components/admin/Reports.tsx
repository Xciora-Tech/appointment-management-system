"use client";
import { useTranslations } from "next-intl";
import { useFormat } from "@/components/common/i18n";
import ReportIcon from "@mui/icons-material/Assessment";
import DownloadIcon from "@mui/icons-material/Download";
import { PrintButton } from "@/components/common/Print";
import MoneyIcon from "@mui/icons-material/Payments";
import DoneIcon from "@mui/icons-material/TaskAlt";
import { useState } from "react";
import { Box, Button, Card, CardContent, Divider, Grid, Stack, TextField, Typography } from "@mui/material";
import { useAdmin } from "@/components/admin/AdminShell";
import { Stat } from "@/components/admin/Dashboard";
import { Loading, PageTitle, STATUS_STYLE } from "@/components/common/ui";
import { useGet } from "@/redux/hooks";
import { toTaka } from "@/lib/money";
import { STATUSES } from "@/lib/policy";
import { toLocal } from "@/lib/time";
import type { ReportData } from "@/types";

function downloadCsv(r: ReportData) {
  // Prefix formula characters so a client name can't execute in a spreadsheet.
  const cell = (v: string | number) => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const rows = [["Time", "Booking", "Client", "Type", "Method", "TrxID", "Amount", "By"], ...r.entries.map((e) => [e.at, e.code, e.customer, e.kind, e.method, e.trxId, toTaka(e.amount), e.by])];
  const url = URL.createObjectURL(new Blob(["﻿" + rows.map((x) => x.map(cell).join(",")).join("\n")], { type: "text/csv" }));
  Object.assign(document.createElement("a"), { href: url, download: `cash-${r.date}.csv` }).click();
  URL.revokeObjectURL(url);
}

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <Card sx={{ height: "100%", bgcolor: "rgba(255,255,255,.7)", boxShadow: "none" }}>
    <CardContent sx={{ p: { xs: 1.5, sm: 2 }, "&:last-child": { pb: { xs: 1.5, sm: 2 } } }}>
      <Typography variant="h6" sx={{ mb: 1.5, color: "#410131", fontSize: "1.05rem" }}>{title}</Typography>
      {children}
    </CardContent>
  </Card>
);

function AmountBar({ value, max, color }: { value: number; max: number; color: string }) {
  return <Box sx={{ height: 5, borderRadius: 4, bgcolor: "rgba(65,1,49,.07)", overflow: "hidden" }}>
    <Box sx={{ width: `${Math.max(value > 0 ? 3 : 0, (value / max) * 100)}%`, height: "100%", bgcolor: color, borderRadius: 4, transition: "width .35s ease" }} />
  </Box>;
}

export function Reports() {
  const t = useTranslations("admin.reports");
  const common = useTranslations("common");
  const status = useTranslations("status");
  const method = useTranslations("method");
  const locale = useTranslations("admin.reports");
  const f = useFormat();
  const { can } = useAdmin();
  const [date, setDate] = useState(() => toLocal(new Date()).date);
  const { data, error } = useGet<ReportData>(`admin/reports?date=${date}`);
  const net = data?.cash.reduce((s, c) => s + c.net, 0) ?? 0;
  return (
    <>
      <PageTitle title={t("title", { date: f.day(date, { day: "numeric", month: "long", year: "numeric" }) })} icon={<ReportIcon />}>
        <TextField type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} sx={{ width: 170 }} />
        {can("reports.export") && data && <>
          <Button variant="outlined" startIcon={<DownloadIcon />} onClick={() => downloadCsv(data)}>CSV</Button>
          <PrintButton title={t("title", { date: data.date })} />
        </>}
      </PageTitle>
      {!data ? <Loading error={error} /> : (
        <>
          <Grid container spacing={1.5} sx={{ mb: 2 }}>
            <Stat index={1} label={t("net")} value={f.money(net)} icon={<MoneyIcon />} color="#2e8b57" />
            <Stat index={2} label={t("completed")} value={f.money(data.billed)} icon={<DoneIcon />} color="#b87a22" />
            {STATUSES.filter((s) => data.counts[s]).map((s, i) => <Stat key={s} index={i + 3} label={status(s)} value={f.number(data.counts[s]!)} icon={STATUS_STYLE[s].icon} color={STATUS_STYLE[s].hex} />)}
          </Grid>
          <Grid container spacing={1.5} sx={{ mb: 1.5 }}>
            <Grid size={{ xs: 12, md: 5 }}>
              <Section title={t("closing")}>
                <Stack spacing={1.5}>
                  {data.cash.map((c) => {
                    const max = Math.max(1, ...data.cash.map((item) => item.received));
                    return <Box key={c.method}>
                      <Stack direction="row" sx={{ justifyContent: "space-between", mb: .6 }}>
                        <Typography variant="body2">{method(c.method as "cash")}</Typography>
                        <Typography variant="body2" fontWeight={700}>{f.money(c.net)}</Typography>
                      </Stack>
                      <AmountBar value={c.received} max={max} color="#319269" />
                      <Stack direction="row" sx={{ justifyContent: "space-between", mt: .45 }}>
                        <Typography variant="caption" color="text.secondary">{common("total")}: {f.money(c.received)}</Typography>
                        <Typography variant="caption" color="text.secondary">− {f.money(c.refunded)}</Typography>
                      </Stack>
                    </Box>;
                  })}
                </Stack>
                <Divider sx={{ my: 1.5, borderColor: "rgba(139,34,82,.1)" }} />
                <Stack direction="row" sx={{ justifyContent: "space-between" }}><Typography fontWeight={700}>{common("total")}</Typography><Typography fontWeight={700}>{f.money(net)}</Typography></Stack>
              </Section>
            </Grid>
            <Grid size={{ xs: 12, md: 7 }}>
              <Section title={t("transactions")}>
                {!data.entries.length && <Typography variant="body2" color="text.secondary">{t("noMoney")}</Typography>}
                <Stack divider={<Divider flexItem sx={{ borderColor: "rgba(139,34,82,.08)" }} />}>
                  {data.entries.map((e, i) => (
                    <Stack key={`${e.code}-${e.at}-${i}`} direction="row" spacing={1} sx={{ py: 1, alignItems: "center", justifyContent: "space-between" }}>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="body2" fontWeight={600} noWrap>{e.customer} <Typography component="span" variant="caption" color="text.secondary">· {e.code}</Typography></Typography>
                        <Typography variant="caption" color="text.secondary" component="div">{f.time(e.at)} · {method(e.method as "cash")}{e.trxId ? ` · ${e.trxId}` : ""}</Typography>
                      </Box>
                      <Typography variant="body2" fontWeight={700} color={e.kind === "refund" ? "error.main" : "success.main"} sx={{ whiteSpace: "nowrap" }}>{e.kind === "refund" ? "−" : "+"}{f.money(e.amount)}</Typography>
                    </Stack>
                  ))}
                </Stack>
              </Section>
            </Grid>
          </Grid>
          {([ [t("byService"), data.byService], [t("byStylist"), data.byStylist] ] as const).map(([title, items]) => {
            const max = Math.max(1, ...items.map((item) => item.value));
            return <Box key={title} sx={{ mb: 1.5 }}><Section title={title}>
              {!items.length && <Typography variant="body2" color="text.secondary">{t("noVisits")}</Typography>}
              <Stack spacing={1.25}>
                {items.map((item) => <Box key={item.name}>
                  <Stack direction="row" sx={{ justifyContent: "space-between", mb: .55 }}>
                    <Typography variant="body2" fontWeight={600}>{item.name} <Typography component="span" variant="caption" color="text.secondary">× {f.number(item.count)}</Typography></Typography>
                    <Typography variant="body2" fontWeight={700}>{f.money(item.value)}</Typography>
                  </Stack>
                  <AmountBar value={item.value} max={max} color="#9b1b5a" />
                </Box>)}
              </Stack>
            </Section></Box>;
          })}
        </>
      )}
    </>
  );
}
