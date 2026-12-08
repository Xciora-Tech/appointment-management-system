"use client";
import { useTranslations } from "next-intl";
import { useFormat } from "@/components/common/i18n";
import ReportIcon from "@mui/icons-material/Assessment";
import DownloadIcon from "@mui/icons-material/Download";
import PrintIcon from "@mui/icons-material/Print";
import MoneyIcon from "@mui/icons-material/Payments";
import DoneIcon from "@mui/icons-material/TaskAlt";
import { useState } from "react";
import { Button, Card, CardContent, Grid, TextField, Typography } from "@mui/material";
import { useAdmin } from "@/components/admin/AdminShell";
import { Stat } from "@/components/admin/Dashboard";
import { Loading, PageTitle, Row, STATUS_STYLE } from "@/components/common/ui";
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
  <Card sx={{ mb: 2 }}>
    <CardContent>
      <Typography variant="h6" sx={{ mb: 1 }}>{title}</Typography>
      {children}
    </CardContent>
  </Card>
);

export function Reports() {
  const t = useTranslations("admin.reports");
  const common = useTranslations("common");
  const status = useTranslations("status");
  const method = useTranslations("method");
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
          <Button variant="outlined" startIcon={<PrintIcon />} onClick={() => window.print()}>{t("print")}</Button>
        </>}
      </PageTitle>
      {!data ? <Loading error={error} /> : (
        <>
          <Grid container spacing={1.5} sx={{ mb: 2 }}>
            <Stat index={1} label={t("net")} value={f.money(net)} icon={<MoneyIcon />} color="#2e8b57" />
            <Stat index={2} label={t("completed")} value={f.money(data.billed)} icon={<DoneIcon />} color="#b87a22" />
            {STATUSES.filter((s) => data.counts[s]).map((s, i) => <Stat key={s} index={i + 3} label={status(s)} value={f.number(data.counts[s]!)} icon={STATUS_STYLE[s].icon} color={STATUS_STYLE[s].hex} />)}
          </Grid>
          <Section title={t("closing")}>
            {data.cash.map((c) => <Row key={c.method} label={t("line", { method: method(c.method as "cash"), received: f.money(c.received), refunded: f.money(c.refunded) })} value={f.money(c.net)} />)}
            <Row strong label={common("total")} value={f.money(net)} />
          </Section>
          <Section title={t("transactions")}>
            {!data.entries.length && <Typography variant="body2" color="text.secondary">{t("noMoney")}</Typography>}
            {data.entries.map((e, i) => (
              <Row key={i} label={`${f.time(e.at)} · ${e.code} · ${e.customer} · ${method(e.method as "cash")}${e.trxId ? ` ${e.trxId}` : ""}`}
                value={`${e.kind === "refund" ? "-" : ""}${f.money(e.amount)}`} />
            ))}
          </Section>
          <Section title={t("byService")}>{!data.byService.length && <Typography variant="body2" color="text.secondary">{t("noVisits")}</Typography>}{data.byService.map((s) => <Row key={s.name} label={`${s.name} × ${f.number(s.count)}`} value={f.money(s.value)} />)}</Section>
          <Section title={t("byStylist")}>{!data.byStylist.length && <Typography variant="body2" color="text.secondary">{t("noVisits")}</Typography>}{data.byStylist.map((s) => <Row key={s.name} label={`${s.name} × ${f.number(s.count)}`} value={f.money(s.value)} />)}</Section>
        </>
      )}
    </>
  );
}
