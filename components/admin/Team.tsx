"use client";
import { useTranslations } from "next-intl";
import { useFormat } from "@/components/common/i18n";
import { ImageUpload } from "@/components/common/ImageUpload";
import { PersonAvatar } from "@/components/art/Illustrations";
import { rise } from "@/components/common/theme";
import TeamIcon from "@mui/icons-material/AdminPanelSettings";
import { useState } from "react";
import { Box, Button, Card, CardContent, Checkbox, Chip, MenuItem, Stack, Tab, Table, TableBody, TableCell, TableHead, TableRow, Tabs, TextField, Typography } from "@mui/material";
import { useAdmin } from "@/components/admin/AdminShell";
import { FormDialog, Loading, PageTitle, useAction } from "@/components/common/ui";
import { useGet, useSend } from "@/redux/hooks";
import { ACTIONS, MODULES, type Module, type Permission } from "@/lib/permissions";
import type { AccountView, LoginView, PublicData, RoleView } from "@/types";

function UserDialog({ user, roles, stylists, onClose }: { user: Partial<AccountView>; roles: RoleView[]; stylists: { id: string; name: string }[]; onClose: () => void }) {
  const t = useTranslations("admin.team");
  const c = useTranslations("common");
  const [send] = useSend();
  const [f, setF] = useState({ name: user.name ?? "", email: user.email ?? "", roleKey: user.roleKey ?? roles.at(-1)?.key ?? "", password: "", avatar: user.avatar ?? "", stylistId: user.stylistId ?? "" });
  return (
    <FormDialog title={user.id ? t("editAccount") : t("newAccount")} onClose={onClose}
      onSubmit={() => send("admin/users", user.id ? { action: "update", id: user.id, name: f.name, roleKey: f.roleKey, password: f.password, avatar: f.avatar, stylistId: f.stylistId } : { action: "create", ...f })}>
      <ImageUpload kind="avatar" name={f.name} value={f.avatar} onChange={(avatar) => setF((cur) => ({ ...cur, avatar }))} />
      <TextField label={c("name")} required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      <TextField label={c("email")} type="email" required disabled={!!user.id} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
      <TextField select label={t("role")} value={f.roleKey} onChange={(e) => setF({ ...f, roleKey: e.target.value })}>
        {roles.map((r) => <MenuItem key={r.key} value={r.key}>{r.name}</MenuItem>)}
      </TextField>
      <TextField select label={t("linkedStylist")} value={f.stylistId} onChange={(e) => setF({ ...f, stylistId: e.target.value })}>
        <MenuItem value="">{t("noStylist")}</MenuItem>
        {stylists.map((s) => <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>)}
      </TextField>
      <TextField label={user.id ? t("newPassword") : t("password")} type="password" autoComplete="new-password" required={!user.id} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
    </FormDialog>
  );
}

function RoleDialog({ role, onClose }: { role: Partial<RoleView>; onClose: () => void }) {
  const t = useTranslations("admin.team");
  const modules = useTranslations("admin.module");
  const actions = useTranslations("admin.action");
  const [send] = useSend();
  const [name, setName] = useState(role.name ?? "");
  const [perms, setPerms] = useState<Permission[]>(role.permissions ?? []);
  return (
    <FormDialog title={role.id ? t("editRole") : t("newRole")} onClose={onClose} onSubmit={() => send("admin/roles", { id: role.id, name, permissions: perms })}>
      <TextField label={t("roleName")} required value={name} onChange={(e) => setName(e.target.value)} />
      <Box sx={{ overflowX: "auto" }}>
        <Table size="small" sx={{ "& td, & th": { px: 0.25 } }}>
          <TableHead>
            <TableRow>
              <TableCell>{t("area")}</TableCell>
              {ACTIONS.map((a) => <TableCell key={a} align="center">{actions(a)}</TableCell>)}
            </TableRow>
          </TableHead>
          <TableBody>
            {(Object.keys(MODULES) as Module[]).map((m) => (
              <TableRow key={m}>
                <TableCell sx={{ minWidth: 130 }}>{modules(m)}</TableCell>
                {ACTIONS.map((a) => {
                  const p: Permission = `${m}.${a}`;
                  return (
                    <TableCell key={a} align="center">
                      <Checkbox size="small" slotProps={{ input: { "aria-label": p } }} checked={perms.includes(p)} onChange={(e) => setPerms(e.target.checked ? [...perms, p] : perms.filter((x) => x !== p))} />
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Box>
    </FormDialog>
  );
}

export function Team() {
  const t = useTranslations("admin.team");
  const c = useTranslations("common");
  const nav = useTranslations("admin.nav");
  const f = useFormat();
  const { can, me } = useAdmin();
  const [tab, setTab] = useState("users");
  const users = useGet<{ accounts: AccountView[]; logins: LoginView[] }>("admin/users");
  const roles = useGet<RoleView[]>("admin/roles");
  const shop = useGet<PublicData>("public");
  const [send] = useSend();
  const act = useAction();
  const [user, setUser] = useState<Partial<AccountView> | null>(null);
  const [role, setRole] = useState<Partial<RoleView> | null>(null);
  if (!users.data || !roles.data) return <Loading error={users.error || roles.error} />;
  const roleName = (key: string) => roles.data!.find((r) => r.key === key)?.name ?? key;
  const run = (action: string, u: AccountView, label: string) => {
    if (window.confirm(t("confirm", { action: label, email: u.email }))) void act(() => send("admin/users", { action, id: u.id }));
  };
  return (
    <>
      <PageTitle title={nav("team")} icon={<TeamIcon />}>
        {tab === "users" && can("users.create") && <Button variant="contained" onClick={() => setUser({})}>{t("newAccount")}</Button>}
        {tab === "roles" && can("roles.create") && <Button variant="contained" onClick={() => setRole({})}>{t("newRole")}</Button>}
      </PageTitle>
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab value="users" label={t("accounts")} />
        <Tab value="roles" label={t("roles")} />
        <Tab value="logins" label={t("logins")} />
      </Tabs>
      {tab === "users" && (
        <Stack spacing={1}>
          {users.data.accounts.map((u) => (
            <Card key={u.id} sx={rise()}>
              <CardContent sx={{ display: "flex", gap: 1.5, alignItems: "flex-start" }}>
                <PersonAvatar name={u.name} src={u.avatar} size={46} />
                <Box sx={{ minWidth: 0 }}>
                <Typography component="div" sx={{ fontWeight: 700 }}>{u.name} <Chip size="small" label={roleName(u.roleKey)} /> {u.status === "suspended" && <Chip size="small" color="error" label={t("suspended")} />}</Typography>
                <Typography variant="body2" color="text.secondary">{u.email} · {u.totpEnabled ? t("twofaOn") : t("twofaOff")}{u.id === me.id && ` · ${t("you")}`}</Typography>
                {u.stylistId && <Chip size="small" variant="outlined" color="primary" sx={{ mt: 0.5 }} label={t("stylistOf", { name: shop.data?.stylists.find((x) => x.id === u.stylistId)?.name ?? "" })} />}
                <Stack direction="row" useFlexGap sx={{ flexWrap: "wrap" }}>
                  {can("users.edit") && <>
                    <Button size="small" onClick={() => setUser(u)}>{c("edit")}</Button>
                    <Button size="small" onClick={() => run(u.status === "active" ? "suspend" : "restore", u, u.status === "active" ? t("suspend") : t("restore"))}>{u.status === "active" ? t("suspend") : t("restore")}</Button>
                    <Button size="small" onClick={() => run("logout", u, t("forceLogout"))}>{t("forceLogout")}</Button>
                    <Button size="small" onClick={() => run("reset2fa", u, t("reset2fa"))}>{t("reset2fa")}</Button>
                  </>}
                  {can("users.delete") && <Button size="small" color="error" onClick={() => run("delete", u, c("delete"))}>{c("delete")}</Button>}
                </Stack>
                </Box>
              </CardContent>
            </Card>
          ))}
          <Typography variant="body2" color="text.secondary">{t("customersNote")}</Typography>
        </Stack>
      )}
      {tab === "roles" && (
        <Stack spacing={1}>
          {roles.data.map((r) => (
            <Card key={r.id}>
              <CardContent sx={{ py: 1 }}>
                <Typography sx={{ fontWeight: 700 }}>{r.name}</Typography>
                <Typography variant="body2" color="text.secondary">{t("summary", { users: f.number(r.users), permissions: f.number(r.permissions.length) })}</Typography>
                {can("roles.edit") && !r.system && <Button size="small" onClick={() => setRole(r)}>{c("edit")}</Button>}
                {can("roles.create") && <Button size="small" onClick={() => setRole({ name: t("copyName", { name: r.name }), permissions: r.permissions })}>{t("clone")}</Button>}
                {can("roles.delete") && !r.system && (
                  <Button size="small" color="error" onClick={() => window.confirm(t("confirmRole", { name: r.name })) && void act(() => send(`admin/roles?id=${r.id}`, undefined, "DELETE"), c("deleted"))}>{c("delete")}</Button>
                )}
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}
      {tab === "logins" && (
        <Stack spacing={0.5}>
          {users.data.logins.map((l) => (
            <Typography key={l.id} variant="body2" color={l.success ? "text.primary" : "error"}>
              {f.dateTime(l.at)} · {l.audience} · {l.identifier} · {l.detail} · {l.ip}
            </Typography>
          ))}
        </Stack>
      )}
      {user && <UserDialog user={user} roles={roles.data} stylists={shop.data?.stylists ?? []} onClose={() => setUser(null)} />}
      {role && <RoleDialog role={role} onClose={() => setRole(null)} />}
    </>
  );
}
