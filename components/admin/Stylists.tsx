"use client";
import { useTranslations } from "next-intl";
import { useFormat } from "@/components/common/i18n";
import { ImageUpload } from "@/components/common/ImageUpload";
import { PersonAvatar } from "@/components/art/Illustrations";
import { hoverLift, rise } from "@/components/common/theme";
import FaceIcon from "@mui/icons-material/Face3";
import AddIcon from "@mui/icons-material/AddCircle";
import { useState } from "react";
import { Box, Button, Card, CardContent, Chip, FormControlLabel, Switch, TextField, Typography } from "@mui/material";
import { useAdmin } from "@/components/admin/AdminShell";
import { ServiceChecklist, type Catalog } from "@/components/admin/NewBooking";
import { FormDialog, Loading, PageTitle, useAction } from "@/components/common/ui";
import { useGet, useSend } from "@/redux/hooks";
import { fromHhmm, hhmm } from "@/lib/time";
import type { DayHoursView, StylistView } from "@/types";

const defaultDay = (i: number): DayHoursView => ({ off: i === 5, start: 600, end: 1200, breaks: [{ start: 810, end: 840 }] });

const Time = ({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) => (
  <TextField type="time" label={label} value={hhmm(value)} onChange={(e) => onChange(fromHhmm(e.target.value))} slotProps={{ inputLabel: { shrink: true } }} />
);

function StylistDialog({ stylist, services, onClose }: { stylist: Partial<StylistView>; services: Catalog["services"]; onClose: () => void }) {
  const t = useTranslations("admin.stylists");
  const c = useTranslations("common");
  const fmt = useFormat();
  const [send] = useSend();
  const [f, setF] = useState({
    name: stylist.name ?? "", phone: stylist.phone ?? "", serviceIds: stylist.serviceIds ?? services.map((s) => s.id),
    week: stylist.week ?? [0, 1, 2, 3, 4, 5, 6].map(defaultDay), active: stylist.active ?? true, avatar: stylist.avatar ?? "",
  });
  const [daysOff, setDaysOff] = useState((stylist.daysOff ?? []).join(", "));
  const day = (i: number, patch: Partial<DayHoursView>) => setF({ ...f, week: f.week.map((d, j) => (j === i ? { ...d, ...patch } : d)) });
  return (
    <FormDialog title={stylist.id ? t("edit") : t("new")} onClose={onClose}
      onSubmit={() => send("admin/catalog", { kind: "stylist", id: stylist.id, data: { ...f, daysOff: daysOff.split(/[,\s]+/).filter(Boolean) } })}>
      <ImageUpload kind="stylist" name={f.name} value={f.avatar} onChange={(avatar) => setF((cur) => ({ ...cur, avatar }))} />
      <TextField label={c("name")} required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      <TextField label={c("phone")} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
      <FormControlLabel label={t("taking")} control={<Switch checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} />} />
      <Typography variant="overline">{t("offered")}</Typography>
      <ServiceChecklist services={services} value={f.serviceIds} onChange={(serviceIds) => setF({ ...f, serviceIds })} />
      <Typography variant="overline">{t("hours")}</Typography>
      {f.week.map((d, i) => (
        <Box key={i}>
          <FormControlLabel label={d.off ? t("off", { day: fmt.weekday(i, "long") }) : fmt.weekday(i, "long")} control={<Switch checked={!d.off} onChange={(e) => day(i, { off: !e.target.checked })} />} />
          {!d.off && (
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", sm: "repeat(4, 1fr)" }, gap: 1 }}>
              <Time label={t("start")} value={d.start} onChange={(start) => day(i, { start })} />
              <Time label={t("end")} value={d.end} onChange={(end) => day(i, { end })} />
              {d.breaks[0] ? (
                <>
                  <Time label={t("breakFrom")} value={d.breaks[0].start} onChange={(start) => day(i, { breaks: [{ ...d.breaks[0]!, start }, ...d.breaks.slice(1)] })} />
                  <Box sx={{ display: "flex", gap: 0.5 }}>
                    <Time label={t("breakTo")} value={d.breaks[0].end} onChange={(end) => day(i, { breaks: [{ ...d.breaks[0]!, end }, ...d.breaks.slice(1)] })} />
                    <Button size="small" sx={{ minWidth: 0 }} aria-label={t("removeBreak")} onClick={() => day(i, { breaks: d.breaks.slice(1) })}>✕</Button>
                  </Box>
                </>
              ) : (
                <Button size="small" onClick={() => day(i, { breaks: [{ start: 810, end: 840 }] })}>{t("addBreak")}</Button>
              )}
            </Box>
          )}
        </Box>
      ))}
      <TextField label={t("daysOff")} multiline value={daysOff} onChange={(e) => setDaysOff(e.target.value)} />
    </FormDialog>
  );
}

export function Stylists() {
  const t = useTranslations("admin.stylists");
  const c = useTranslations("common");
  const svc = useTranslations("admin.services");
  const nav = useTranslations("admin.nav");
  const fmt = useFormat();
  const { can } = useAdmin();
  const { data, error } = useGet<Catalog>("admin/catalog");
  const [send] = useSend();
  const act = useAction();
  const [editing, setEditing] = useState<Partial<StylistView> | null>(null);
  if (!data) return <Loading error={error} />;
  return (
    <>
      <PageTitle title={nav("stylists")} icon={<FaceIcon />}>{can("stylists.create") && <Button variant="contained" startIcon={<AddIcon />} onClick={() => setEditing({})}>{t("new")}</Button>}</PageTitle>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", lg: "1fr 1fr 1fr" }, gap: 1.5 }}>
        {data.stylists.map((s, i) => (
          <Card key={s.id} sx={{ textAlign: "center", ...rise(i), ...hoverLift }}>
            <CardContent sx={{ display: "flex", flexDirection: "column", gap: 1, alignItems: "center" }}>
              <PersonAvatar name={s.name} src={s.avatar} size={72} />
              <Box sx={{ flex: 1 }}>
                <Typography variant="h6" component="div">{s.name} {!s.active && <Chip size="small" label={t("inactive")} />}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {t("summary", { count: s.serviceIds.length, days: s.week.map((d, j) => (d.off ? null : fmt.weekday(j))).filter(Boolean).join(", ") })}
                </Typography>
              </Box>
              {can("stylists.edit") && <Button size="small" onClick={() => setEditing(s)}>{c("edit")}</Button>}
              {can("stylists.delete") && (
                <Button size="small" color="error" onClick={() => window.confirm(svc("confirmDelete", { name: s.name })) && void act(() => send(`admin/catalog?kind=stylist&id=${s.id}`, undefined, "DELETE"), c("deleted"))}>{c("delete")}</Button>
              )}
            </CardContent>
          </Card>
        ))}
      </Box>
      {editing && <StylistDialog stylist={editing} services={data.services} onClose={() => setEditing(null)} />}
    </>
  );
}
