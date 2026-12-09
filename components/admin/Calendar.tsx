"use client";
import { PrintButton, PrintHeader } from "@/components/common/Print";
import { useTranslations } from "next-intl";
import { PersonAvatar } from "@/components/art/Illustrations";
import { useFormat, useLocalized } from "@/components/common/i18n";
import { hoverLift } from "@/components/common/theme";
import CalendarIcon from "@mui/icons-material/CalendarMonth";
import AddIcon from "@mui/icons-material/AddCircle";
import BlockIcon from "@mui/icons-material/Block";
import PrevIcon from "@mui/icons-material/ChevronLeft";
import NextIcon from "@mui/icons-material/ChevronRight";
import Link from "next/link";
import { useState } from "react";
import { Box, Button, MenuItem, Paper, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import { useAdmin } from "@/components/admin/AdminShell";
import { NewBooking } from "@/components/admin/NewBooking";
import { FormDialog, Loading, PageTitle, STATUS_STYLE, StatusChip, useAction } from "@/components/common/ui";
import { useGet, useSend } from "@/redux/hooks";
import { addDays, fromHhmm, toLocal, weekday } from "@/lib/time";
import type { AppointmentView, BlockView, PublicData } from "@/types";

type Stylist = PublicData["stylists"][number];

function BlockDialog({ stylists, date, onClose }: { stylists: Stylist[]; date: string; onClose: () => void }) {
  const t = useTranslations("admin.calendar");
  const c = useTranslations("common");
  const [send] = useSend();
  const [f, setF] = useState({ stylistId: stylists[0]?.id ?? "", date, start: "13:00", end: "14:00", reason: t("lunch") });
  const field = (k: keyof typeof f, label: string, type = "text") => (
    <TextField label={label} type={type} required value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} slotProps={{ inputLabel: { shrink: true } }} />
  );
  return (
    <FormDialog title={t("block")} onClose={onClose}
      onSubmit={() => send("admin/blocks", { stylistId: f.stylistId, date: f.date, startMin: fromHhmm(f.start), endMin: fromHhmm(f.end), reason: f.reason })}>
      <TextField select label={c("stylist")} value={f.stylistId} onChange={(e) => setF({ ...f, stylistId: e.target.value })}>
        {stylists.map((s) => <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>)}
      </TextField>
      {field("date", c("date"), "date")}
      {field("start", t("from"), "time")}
      {field("end", t("to"), "time")}
      {field("reason", t("blockReason"))}
    </FormDialog>
  );
}

export function Calendar() {
  const t = useTranslations("admin.calendar");
  const c = useTranslations("common");
  const nav = useTranslations("admin.nav");
  const fmt = useFormat();
  const local = useLocalized();
  const { can, me } = useAdmin();
  const mine = me.stylist?.id ?? "";
  const [view, setView] = useState<"day" | "week">("day");
  const [date, setDate] = useState(() => toLocal(new Date()).date);
  const [stylist, setStylist] = useState(mine);
  const [dialog, setDialog] = useState<"book" | "block" | null>(null);
  const [send] = useSend();
  const act = useAction();

  const from = view === "day" ? date : addDays(date, -((weekday(date) + 1) % 7)); // weeks start Saturday
  const to = view === "day" ? date : addDays(from, 6);
  const shop = useGet<PublicData>("public");
  const appts = useGet<AppointmentView[]>(`admin/appointments?from=${from}&to=${to}`, { pollingInterval: 30_000 });
  const blocks = useGet<BlockView[]>(`admin/blocks?from=${from}&to=${to}`);
  if (!shop.data || !appts.data) return <Loading error={shop.error || appts.error} />;

  const stylists = shop.data.stylists.filter((s) => (mine ? s.id === mine : !stylist || s.id === stylist));
  const days = view === "day" ? [date] : Array.from({ length: 7 }, (_, i) => addDays(from, i));

  const cell = (s: Stylist, day: string) => {
    const items = [
      ...appts.data!.filter((a) => a.stylistId === s.id && a.status !== "cancelled" && toLocal(new Date(a.startAt)).date === day).map((a) => ({
        at: a.startAt,
        node: (
          <Paper key={a.id} variant="outlined" component={Link} href={`/admin/appointments/${a.id}`} sx={{ p: 1, display: "block", textDecoration: "none", color: "inherit", borderLeft: 5, borderLeftColor: STATUS_STYLE[a.status].hex, borderRadius: 3, ...hoverLift }}>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>{fmt.time(a.startAt)} – {fmt.time(a.endAt)}</Typography>
            <Typography variant="body2">{a.customerName}</Typography>
            <Typography variant="caption" color="text.secondary" component="div">{a.lines.map((l) => local(l.name, l.nameBn)).join(", ")}</Typography>
            <StatusChip status={a.status} />
          </Paper>
        ),
      })),
      ...(blocks.data ?? []).filter((b) => b.stylistId === s.id && toLocal(new Date(b.startAt)).date === day).map((b) => ({
        at: b.startAt,
        node: (
          <Paper key={b.id} variant="outlined" sx={{ p: 1, borderRadius: 3, background: "repeating-linear-gradient(45deg,#f4ecef,#f4ecef 8px,#fbf6f8 8px,#fbf6f8 16px)" }}>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>{fmt.time(b.startAt)} – {fmt.time(b.endAt)}</Typography>
            <Typography variant="body2">{t("blocked", { reason: b.reason })}</Typography>
            {(can("appointments.edit") || mine) && <Button size="small" className="no-print" onClick={() => act(() => send(`admin/blocks?id=${b.id}`, undefined, "DELETE"), t("unblocked"))}>{c("remove")}</Button>}
          </Paper>
        ),
      })),
    ].sort((a, b) => a.at.localeCompare(b.at));
    return items.length ? items.map((i) => i.node) : <Typography variant="caption" color="text.secondary" sx={{ p: 1, textAlign: "center", border: "1px dashed", borderColor: "divider", borderRadius: 3 }}>{t("free")}</Typography>;
  };

  return (
    <>
      <PrintHeader subtitle={view === "day" ? fmt.day(date, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : `${fmt.day(from)} → ${fmt.day(to)}`} />
      <PageTitle title={mine ? nav("schedule") : nav("calendar")} icon={<CalendarIcon />}>
        <PrintButton title={`${nav("calendar")} ${from}`} />
        {can("appointments.create") && !mine && <Button variant="contained" startIcon={<AddIcon />} onClick={() => setDialog("book")}>{t("newBooking")}</Button>}
        {(can("appointments.create") || mine) && <Button variant="outlined" startIcon={<BlockIcon />} onClick={() => setDialog("block")}>{t("block")}</Button>}
      </PageTitle>
      <Box className="no-print" sx={{ display: "flex", gap: 1, flexWrap: "wrap", mb: 2, alignItems: "center" }}>
        <ToggleButtonGroup size="small" exclusive value={view} onChange={(_, v) => v && setView(v)}>
          <ToggleButton value="day">{t("day")}</ToggleButton>
          <ToggleButton value="week">{t("week")}</ToggleButton>
        </ToggleButtonGroup>
        <Button onClick={() => setDate(addDays(date, view === "day" ? -1 : -7))} startIcon={<PrevIcon />}>{t("prev")}</Button>
        <TextField type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} sx={{ width: 170 }} />
        <Button onClick={() => setDate(addDays(date, view === "day" ? 1 : 7))} endIcon={<NextIcon />}>{t("next")}</Button>
        {!mine && (
          <TextField select label={c("stylist")} value={stylist} onChange={(e) => setStylist(e.target.value)} sx={{ width: 170 }}>
            <MenuItem value="">{t("allStylists")}</MenuItem>
            {shop.data.stylists.map((s) => <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>)}
          </TextField>
        )}
      </Box>
      <Box sx={{ overflowX: "auto" }}>
        <Box sx={{ display: "grid", gap: 1, gridAutoFlow: "column", gridAutoColumns: view === "day" ? "minmax(220px, 1fr)" : "minmax(180px, 1fr)" }}>
          {view === "day"
            ? stylists.map((s) => (
                <Box key={s.id} sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                  <Stack direction="row" sx={{ gap: 1, alignItems: "center", p: 1, borderRadius: 3, bgcolor: "#fff", border: 1, borderColor: "divider" }}><PersonAvatar name={s.name} src={s.avatar} size={32} /><Typography sx={{ fontWeight: 700 }}>{s.name}</Typography></Stack>
                  {cell(s, date)}
                </Box>
              ))
            : days.map((d) => (
                <Box key={d} sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                  <Typography sx={{ fontWeight: 700 }}>{fmt.day(d, { weekday: "short", day: "numeric", month: "short" })}</Typography>
                  {stylists.map((s) => (
                    <Box key={s.id} sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}>
                      <Typography variant="caption" color="primary">{s.name}</Typography>
                      {cell(s, d)}
                    </Box>
                  ))}
                </Box>
              ))}
        </Box>
      </Box>
      {dialog === "book" && <NewBooking initial={{ date, stylistId: stylist || "any" }} onClose={() => setDialog(null)} />}
      {dialog === "block" && <BlockDialog stylists={stylists} date={date} onClose={() => setDialog(null)} />}
    </>
  );
}
