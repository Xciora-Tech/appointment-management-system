"use client";
import { useTranslations } from "next-intl";
import { CategoryBadge } from "@/components/art/Illustrations";
import { useFormat, useLocalized } from "@/components/common/i18n";
import ServicesIcon from "@mui/icons-material/ContentCut";
import { useState } from "react";
import { Alert, Box, Button, Card, Chip, Divider, FormControlLabel, MenuItem, Stack, Switch, TextField, Typography } from "@mui/material";
import { useAdmin } from "@/components/admin/AdminShell";
import type { Catalog } from "@/components/admin/NewBooking";
import { FormDialog, Loading, PageTitle, useAction } from "@/components/common/ui";
import { useGet, useSend } from "@/redux/hooks";
import { toPaisa, toTaka } from "@/lib/money";
import type { CategoryView, ServiceView } from "@/types";

function CategoryDialog({ category, onClose }: { category: Partial<CategoryView>; onClose: () => void }) {
  const t = useTranslations("admin.services");
  const c = useTranslations("common");
  const [send] = useSend();
  const [name, setName] = useState(category.name ?? "");
  const [nameBn, setNameBn] = useState(category.nameBn ?? "");
  const [order, setOrder] = useState(category.order ?? 0);
  return (
    <FormDialog title={t("category")} onClose={onClose} onSubmit={() => send("admin/catalog", { kind: "category", id: category.id, data: { name, nameBn, order } })}>
      <TextField label={c("name")} required value={name} onChange={(e) => setName(e.target.value)} />
      <TextField label={t("nameBn")} value={nameBn} onChange={(e) => setNameBn(e.target.value)} />
      <TextField label={t("order")} type="number" value={order} onChange={(e) => setOrder(Number(e.target.value))} />
    </FormDialog>
  );
}

function ServiceDialog({ service, categories, onClose }: { service: Partial<ServiceView>; categories: CategoryView[]; onClose: () => void }) {
  const t = useTranslations("admin.services");
  const c = useTranslations("common");
  const local = useLocalized();
  const { can } = useAdmin();
  const [send] = useSend();
  const [f, setF] = useState({
    categoryId: service.categoryId ?? categories[0]?.id ?? "", name: service.name ?? "", nameBn: service.nameBn ?? "", description: service.description ?? "",
    durationMin: service.durationMin ?? 30, bufferMin: service.bufferMin ?? 0, price: String(toTaka(service.price ?? 0)),
    deposit: String(toTaka(service.deposit ?? 0)), cancelWindowHours: service.cancelWindowHours ?? 24, refundLate: service.refundLate ?? false,
    rescheduleEnabled: service.rescheduleEnabled ?? true, rescheduleLimit: service.rescheduleLimit ?? 2, active: service.active ?? true,
  });
  const set = (patch: Partial<typeof f>) => setF({ ...f, ...patch });
  const num = (k: "durationMin" | "bufferMin" | "cancelWindowHours" | "rescheduleLimit", label: string, disabled = false) => (
    <TextField label={label} type="number" disabled={disabled} value={f[k]} onChange={(e) => set({ [k]: Number(e.target.value) })} />
  );
  const toggle = (k: "refundLate" | "rescheduleEnabled" | "active", label: string, disabled = false) => (
    <FormControlLabel label={label} control={<Switch checked={f[k]} disabled={disabled} onChange={(e) => set({ [k]: e.target.checked })} />} />
  );
  return (
    <FormDialog title={service.id ? t("editService") : t("newService")} onClose={onClose}
      onSubmit={() => send("admin/catalog", { kind: "service", id: service.id, data: { ...f, price: toPaisa(f.price), deposit: toPaisa(f.deposit) } })}>
      <TextField select label={t("category")} value={f.categoryId} onChange={(e) => set({ categoryId: e.target.value })}>
        {categories.map((x) => <MenuItem key={x.id} value={x.id}>{local(x.name, x.nameBn)}</MenuItem>)}
      </TextField>
      <TextField label={c("name")} required value={f.name} onChange={(e) => set({ name: e.target.value })} />
      <TextField label={t("nameBn")} value={f.nameBn} onChange={(e) => set({ nameBn: e.target.value })} />
      <TextField label={t("description")} value={f.description} onChange={(e) => set({ description: e.target.value })} />
      {num("durationMin", t("duration"))}
      {num("bufferMin", t("buffer"))}
      <TextField label={t("price", { symbol: "৳" })} type="number" value={f.price} onChange={(e) => set({ price: e.target.value })} />
      <Typography variant="overline">{t("rules")}</Typography>
      <TextField label={t("deposit", { symbol: "৳" })} type="number" disabled={!can("rule_deposit.edit")} value={f.deposit} onChange={(e) => set({ deposit: e.target.value })} />
      {num("cancelWindowHours", t("window"), !can("rule_cancellation.edit"))}
      {toggle("refundLate", t("refundLate"), !can("rule_refund.edit"))}
      {toggle("rescheduleEnabled", t("canReschedule"), !can("rule_reschedule.edit"))}
      {num("rescheduleLimit", t("limit"), !can("rule_reschedule.edit"))}
      {toggle("active", t("visible"))}
    </FormDialog>
  );
}

export function Services() {
  const t = useTranslations("admin.services");
  const c = useTranslations("common");
  const nav = useTranslations("admin.nav");
  const fmt = useFormat();
  const local = useLocalized();
  const { can } = useAdmin();
  const { data, error } = useGet<Catalog>("admin/catalog");
  const [send] = useSend();
  const act = useAction();
  const [category, setCategory] = useState<Partial<CategoryView> | null>(null);
  const [service, setService] = useState<Partial<ServiceView> | null>(null);
  if (!data) return <Loading error={error} />;
  const remove = (kind: string, id: string, name: string) => {
    if (window.confirm(t("confirmDelete", { name }))) void act(() => send(`admin/catalog?kind=${kind}&id=${id}`, undefined, "DELETE"), c("deleted"));
  };
  return (
    <>
      <PageTitle title={nav("services")} icon={<ServicesIcon />}>
        {can("services.create") && <>
          <Button variant="contained" disabled={!data.categories.length} onClick={() => setService({})}>{t("newService")}</Button>
          <Button variant="outlined" onClick={() => setCategory({ order: data.categories.length })}>{t("newCategory")}</Button>
        </>}
      </PageTitle>
      {!data.categories.length && can("services.create") && (
        <Alert severity="info" action={<Button color="inherit" onClick={() => act(() => send("admin/catalog", { kind: "template" }), t("templateLoaded"))}>{t("loadTemplate")}</Button>}>
          {t("template")}
        </Alert>
      )}
      {data.categories.map((cat) => (
        <Box key={cat.id} sx={{ mb: 2.5 }}>
          <Stack direction="row" sx={{ alignItems: "center", gap: 1, mb: 1 }}>
            <CategoryBadge name={cat.name} size={30} />
            <Typography variant="h6" sx={{ flex: 1 }}>{local(cat.name, cat.nameBn)}</Typography>
            {can("services.edit") && <Button size="small" onClick={() => setCategory(cat)}>{t("rename")}</Button>}
            {can("services.delete") && <Button size="small" color="error" onClick={() => remove("category", cat.id, cat.name)}>{c("delete")}</Button>}
          </Stack>
          <Card sx={{ bgcolor: "rgba(255,255,255,.54)", boxShadow: "none", overflow: "hidden" }}>
            {data.services.filter((s) => s.categoryId === cat.id).map((s, i, list) => (
              <Box key={s.id}>
                <Stack direction={{ xs: "column", sm: "row" }} sx={{ gap: { xs: .5, sm: 2 }, alignItems: { xs: "stretch", sm: "center" }, p: { xs: 1.25, sm: 1.5 } }}>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography component="div" sx={{ fontWeight: 700, lineHeight: 1.3 }}>{local(s.name, s.nameBn)} {!s.active && <Chip size="small" label={t("hidden")} />}</Typography>
                    <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: .25 }}>
                      {t("meta", { duration: fmt.number(s.durationMin), buffer: fmt.number(s.bufferMin), deposit: fmt.money(s.deposit), hours: fmt.number(s.cancelWindowHours) })} · {s.rescheduleEnabled ? t("rescheduleTimes", { count: fmt.number(s.rescheduleLimit) }) : t("noReschedule")}
                    </Typography>
                  </Box>
                  <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", gap: 1 }}>
                    <Typography sx={{ minWidth: { sm: 100 }, textAlign: { sm: "right" }, fontWeight: 800, color: "primary.main", whiteSpace: "nowrap" }}>{fmt.money(s.price)}</Typography>
                    <Stack direction="row" sx={{ gap: .25, flex: "none" }}>
                      {can("services.edit") && <Button size="small" onClick={() => setService(s)}>{c("edit")}</Button>}
                      {can("services.delete") && <Button size="small" color="error" onClick={() => remove("service", s.id, s.name)}>{c("delete")}</Button>}
                    </Stack>
                  </Stack>
                </Stack>
                {i < list.length - 1 && <Divider sx={{ borderColor: "rgba(139,34,82,.08)" }} />}
              </Box>
            ))}
          </Card>
        </Box>
      ))}
      {category && <CategoryDialog category={category} onClose={() => setCategory(null)} />}
      {service && <ServiceDialog service={service} categories={data.categories} onClose={() => setService(null)} />}
    </>
  );
}
