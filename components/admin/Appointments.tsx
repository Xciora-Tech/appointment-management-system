"use client";
import { PrintButton, PrintHeader } from "@/components/common/Print";
import { useTranslations } from "next-intl";
import EventIcon from "@mui/icons-material/EventNote";
import AddIcon from "@mui/icons-material/AddCircle";
import { useDeferredValue, useState } from "react";
import { Box, Button, Grid, MenuItem, Stack, TextField } from "@mui/material";
import { useAdmin } from "@/components/admin/AdminShell";
import { AppointmentList } from "@/components/admin/AppointmentTable";
import { NewBooking } from "@/components/admin/NewBooking";
import { Loading, PageTitle } from "@/components/common/ui";
import { useGet } from "@/redux/hooks";
import { STATUSES } from "@/lib/policy";
import type { AppointmentView } from "@/types";

export function Appointments() {
  const { can } = useAdmin();
  const t = useTranslations("admin.list");
  const nav = useTranslations("admin.nav");
  const status = useTranslations("status");
  const [filter, setFilter] = useState({ q: "", status: "", from: "", to: "" });
  const [creating, setCreating] = useState(false);
  const deferred = useDeferredValue(filter);
  const query = new URLSearchParams(Object.entries(deferred).filter(([, v]) => v)).toString();
  const { data, error } = useGet<AppointmentView[]>(`admin/appointments?${query}`);
  const field = (key: keyof typeof filter) => ({ value: filter[key], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setFilter({ ...filter, [key]: e.target.value }) });
  const date = { type: "date", slotProps: { inputLabel: { shrink: true } } };
  return (
    <Stack spacing={2}>
      <PrintHeader subtitle={[deferred.from, deferred.to].filter(Boolean).join(" → ")} />
      <PageTitle title={nav("appointments")} icon={<EventIcon />}>
        <PrintButton title={nav("appointments")} />
        {can("appointments.create") && <Button variant="contained" startIcon={<AddIcon />} onClick={() => setCreating(true)}>{t("new")}</Button>}
      </PageTitle>
      <Box className="no-print" sx={{ pb: 1.5, borderBottom: "1px solid rgba(139,34,82,.1)" }}>
        <Grid container spacing={1.25}>
          <Grid size={{ xs: 12, sm: 4 }}><TextField fullWidth size="small" label={t("search")} {...field("q")} /></Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField fullWidth size="small" select label={t("status")} {...field("status")}>
              <MenuItem value="">{t("all")}</MenuItem>
              {STATUSES.map((s) => <MenuItem key={s} value={s}>{status(s)}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid size={{ xs: 6, sm: 2 }}><TextField fullWidth size="small" label={t("from")} {...date} {...field("from")} /></Grid>
          <Grid size={{ xs: 6, sm: 2 }}><TextField fullWidth size="small" label={t("to")} {...date} {...field("to")} /></Grid>
        </Grid>
      </Box>
      {data ? <AppointmentList items={data} /> : <Loading error={error} />}
      {creating && <NewBooking onClose={() => setCreating(false)} />}
    </Stack>
  );
}
