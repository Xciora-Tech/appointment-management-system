"use client";
import { useTranslations } from "next-intl";
import { useFormat } from "@/components/common/i18n";
import { PersonAvatar } from "@/components/art/Illustrations";
import { rise } from "@/components/common/theme";
import PeopleIcon from "@mui/icons-material/People";
import { useDeferredValue, useState } from "react";
import { Box, Button, Card, CardActionArea, Chip, Divider, Stack, TextField, Typography } from "@mui/material";
import { useAdmin } from "@/components/admin/AdminShell";
import { AppointmentList } from "@/components/admin/AppointmentTable";
import { EmptyState, FormDialog, Loading, PageTitle, useAction } from "@/components/common/ui";
import { useGet, useSend } from "@/redux/hooks";
import type { AppointmentView, ClientView } from "@/types";

function ClientDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const t = useTranslations("admin.clients");
  const common = useTranslations("common");
  const f = useFormat();
  const { data, error } = useGet<{ client: ClientView; history: AppointmentView[] }>(`admin/clients?id=${id}`);
  const { can } = useAdmin();
  const [send] = useSend();
  const act = useAction();
  const [edit, setEdit] = useState<Partial<ClientView>>({});
  const c = data && { ...data.client, ...edit };
  const account = (action: string) => {
    if (action !== "restore" && !window.confirm(t(action === "delete" ? "confirmDelete" : "confirmSuspend"))) return;
    void act(async () => {
      await send("admin/clients", { action, id });
      if (action === "delete") onClose();
    });
  };
  return (
    <FormDialog title={c ? `${c.name || t("client")} · ${c.phone}` : t("client")} onClose={onClose} disabled={!c || !can("clients.edit")}
      onSubmit={() => send("admin/clients", { action: "update", id, name: c!.name, allergies: c!.allergies, preferences: c!.preferences })}>
      {!c ? <Loading error={error} /> : (
        <>
          <TextField label={common("name")} required value={c.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
          <TextField label={t("allergies")} multiline value={c.allergies} onChange={(e) => setEdit({ ...edit, allergies: e.target.value })} />
          <TextField label={t("preferences")} multiline value={c.preferences} onChange={(e) => setEdit({ ...edit, preferences: e.target.value })} />
          <Typography variant="body2" color="text.secondary">{t("visits", { count: c.visits })}{c.lastVisit && ` · ${t("last", { date: f.dateTime(c.lastVisit) })}`} · {t(`state_${c.status}` as "state_active")}</Typography>
          <Stack direction="row" sx={{ gap: 1 }}>
            {can("users.edit") && <Button onClick={() => account(c.status === "active" ? "suspend" : "restore")}>{c.status === "active" ? t("suspend") : t("restore")}</Button>}
            {can("users.delete") && <Button color="error" onClick={() => account("delete")}>{common("delete")}</Button>}
          </Stack>
          <Typography variant="h6">{t("history")}</Typography>
          <AppointmentList items={data!.history} />
        </>
      )}
    </FormDialog>
  );
}

export function Clients() {
  const t = useTranslations("admin.clients");
  const nav = useTranslations("admin.nav");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState("");
  const query = useDeferredValue(q);
  const { data, error } = useGet<ClientView[]>(`admin/clients?q=${encodeURIComponent(query)}`);
  return (
    <Stack spacing={2}>
      <PageTitle title={nav("clients")} icon={<PeopleIcon />} />
      <Box className="no-print" sx={{ pb: 1.5, borderBottom: "1px solid rgba(139,34,82,.1)" }}>
        <TextField size="small" label={t("search")} value={q} onChange={(e) => setQ(e.target.value)} sx={{ width: "100%", maxWidth: 460 }} />
      </Box>
      {!data ? <Loading error={error} /> : (
        !data.length ? <EmptyState text={t("empty")} /> : (
          <Card sx={{ bgcolor: "rgba(255,255,255,.54)", boxShadow: "none", overflow: "hidden", ...rise() }}>
            {data.map((c, i) => (
              <Box key={c.id}>
                <CardActionArea onClick={() => setOpen(c.id)} sx={{ display: "flex", gap: 1.25, p: { xs: 1.25, sm: 1.5 }, justifyContent: "flex-start", alignItems: "center" }}>
                  <PersonAvatar name={c.name || c.phone} size={38} />
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Stack direction="row" sx={{ alignItems: "center", gap: .75, minWidth: 0 }}>
                      <Typography sx={{ fontWeight: 700 }} noWrap>{c.name || t("noName")}</Typography>
                      {c.status !== "active" && <Chip size="small" variant="outlined" label={t(`state_${c.status}` as "state_active")} />}
                    </Stack>
                    <Typography variant="caption" color="text.secondary" noWrap>{c.phone}{c.allergies && ` · ${t("allergies")}: ${c.allergies}`}</Typography>
                  </Box>
                  <Typography variant="caption" color="text.secondary" sx={{ flex: "none", textAlign: "right" }}>{t("visits", { count: c.visits })}</Typography>
                </CardActionArea>
                {i < data.length - 1 && <Divider sx={{ borderColor: "rgba(139,34,82,.08)" }} />}
              </Box>
            ))}
          </Card>
        )
      )}
      {open && <ClientDialog id={open} onClose={() => setOpen("")} />}
    </Stack>
  );
}
