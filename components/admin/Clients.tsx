"use client";
import { useTranslations } from "next-intl";
import { useFormat } from "@/components/common/i18n";
import { PersonAvatar } from "@/components/art/Illustrations";
import { hoverLift, rise } from "@/components/common/theme";
import PeopleIcon from "@mui/icons-material/People";
import { useDeferredValue, useState } from "react";
import { Box, Button, Card, CardActionArea, Stack, TextField, Typography } from "@mui/material";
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
    <>
      <PageTitle title={nav("clients")} icon={<PeopleIcon />} />
      <TextField label={t("search")} value={q} onChange={(e) => setQ(e.target.value)} sx={{ mb: 2, maxWidth: 360 }} />
      {!data ? <Loading error={error} /> : (
        !data.length ? <EmptyState text={t("empty")} /> : (
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", lg: "1fr 1fr 1fr" }, gap: 1.5 }}>
            {data.map((c, i) => (
              <Card key={c.id} sx={{ ...rise(i), ...hoverLift }}>
                <CardActionArea onClick={() => setOpen(c.id)} sx={{ display: "flex", gap: 1.5, p: 1.5, justifyContent: "flex-start", height: "100%" }}>
                  <PersonAvatar name={c.name || c.phone} size={46} />
                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 700 }}>{c.name || t("noName")} {c.status !== "active" && `· ${t(`state_${c.status}` as "state_active")}`}</Typography>
                    <Typography variant="body2" color="text.secondary">{c.phone}</Typography>
                    <Typography variant="caption" color="text.secondary">{t("visits", { count: c.visits })}</Typography>
                    {c.allergies && <Typography variant="caption" color="error" component="div">{t("allergies")}: {c.allergies}</Typography>}
                  </Box>
                </CardActionArea>
              </Card>
            ))}
          </Box>
        )
      )}
      {open && <ClientDialog id={open} onClose={() => setOpen("")} />}
    </>
  );
}
