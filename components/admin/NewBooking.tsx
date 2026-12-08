"use client";
import { useTranslations } from "next-intl";
import { useFormat, useLocalized } from "@/components/common/i18n";
import { useRef, useState } from "react";
import { Box, Checkbox, FormControlLabel, FormGroup, MenuItem, TextField, Typography } from "@mui/material";
import { SlotGrid } from "@/components/common/SlotPicker";
import { FormDialog, Loading } from "@/components/common/ui";
import { useGet, useSend } from "@/redux/hooks";
import { toLocal } from "@/lib/time";
import type { ServiceView, StylistView } from "@/types";

export type Catalog = { categories: { id: string; name: string; nameBn?: string; order: number }[]; services: ServiceView[]; stylists: StylistView[] };

export function ServiceChecklist({ services, value, onChange }: { services: { id: string; name: string; nameBn?: string; price?: number }[]; value: string[]; onChange: (v: string[]) => void }) {
  const f = useFormat();
  const local = useLocalized();
  return (
    <Box sx={{ maxHeight: 200, overflowY: "auto", border: 1, borderColor: "divider", borderRadius: 1, px: 1.5 }}>
      <FormGroup>
        {services.map((s) => (
          <FormControlLabel key={s.id} label={s.price === undefined ? local(s.name, s.nameBn) : `${local(s.name, s.nameBn)} · ${f.money(s.price)}`}
            control={<Checkbox size="small" checked={value.includes(s.id)} onChange={(e) => onChange(e.target.checked ? [...value, s.id] : value.filter((x) => x !== s.id))} />} />
        ))}
      </FormGroup>
    </Box>
  );
}

export function NewBooking({ onClose, initial }: { onClose: () => void; initial?: { date?: string; stylistId?: string } }) {
  const t = useTranslations("admin.booking");
  const c = useTranslations("common");
  const f = useFormat();
  const catalog = useGet<Catalog>("admin/catalog");
  const [send] = useSend();
  const [key] = useState(() => crypto.randomUUID());
  const attempt = useRef(0);
  const [form, setForm] = useState({
    source: "walkin", phone: "", name: "", notes: "",
    stylistId: initial?.stylistId ?? "any", date: initial?.date ?? toLocal(new Date()).date,
  });
  const [serviceIds, setServiceIds] = useState<string[]>([]);
  const [startMin, setStartMin] = useState<number | null>(null);
  const set = (patch: Partial<typeof form>) => {
    setForm({ ...form, ...patch });
    if (patch.date !== undefined || patch.stylistId !== undefined) setStartMin(null);
  };

  return (
    <FormDialog title={t("title")} submitLabel={t("submit")} onClose={onClose} disabled={startMin === null}
      onSubmit={async () => {
        // A fresh key per distinct submission; a double click reuses it.
        await send("admin/appointments", { ...form, serviceIds, startMin, idempotencyKey: `${key}-${form.date}-${startMin}-${attempt.current}` });
        attempt.current++;
      }}>
      <TextField select label={t("type")} value={form.source} onChange={(e) => set({ source: e.target.value })}>
        <MenuItem value="walkin">{t("walkin")}</MenuItem>
        <MenuItem value="phone">{t("phoneCall")}</MenuItem>
      </TextField>
      <TextField label={t("clientPhone")} type="tel" required value={form.phone} onChange={(e) => set({ phone: e.target.value })} />
      <TextField label={t("clientName")} required value={form.name} onChange={(e) => set({ name: e.target.value })} />
      {!catalog.data ? <Loading error={catalog.error} /> : (
        <>
          <ServiceChecklist services={catalog.data.services.filter((s) => s.active)} value={serviceIds} onChange={(v) => { setServiceIds(v); setStartMin(null); }} />
          <TextField select label={c("stylist")} value={form.stylistId} onChange={(e) => set({ stylistId: e.target.value })}>
            <MenuItem value="any">{c("anyAvailable")}</MenuItem>
            {catalog.data.stylists.filter((s) => s.active).map((s) => <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>)}
          </TextField>
        </>
      )}
      <TextField label={c("date")} type="date" required value={form.date} onChange={(e) => set({ date: e.target.value })} slotProps={{ inputLabel: { shrink: true } }} />
      {serviceIds.length > 0 && form.date && (
        <SlotGrid url={`admin/availability?date=${form.date}&serviceIds=${serviceIds.join(",")}&stylistId=${form.stylistId}`} selected={startMin} onPick={setStartMin} />
      )}
      {startMin !== null && <Typography sx={{ fontWeight: 700 }}>{t("selected", { time: f.minutes(startMin) })}</Typography>}
      <TextField label={c("notes")} value={form.notes} onChange={(e) => set({ notes: e.target.value })} />
    </FormDialog>
  );
}
