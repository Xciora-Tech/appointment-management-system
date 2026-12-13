"use client";
import { useTranslations } from "next-intl";
import LogoutIcon from "@mui/icons-material/Logout";
import { Brand } from "@/components/art/Logo";
import { PersonAvatar } from "@/components/art/Illustrations";
import { LanguageSwitcher } from "@/components/common/i18n";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import { AppBar, Box, Button, Drawer, IconButton, List, ListItemButton, ListItemIcon, ListItemText, Toolbar, Typography } from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import DashboardIcon from "@mui/icons-material/SpaceDashboard";
import CalendarIcon from "@mui/icons-material/CalendarMonth";
import ListIcon from "@mui/icons-material/EventNote";
import PeopleIcon from "@mui/icons-material/People";
import ServicesIcon from "@mui/icons-material/ContentCut";
import StylistIcon from "@mui/icons-material/Face3";
import ReportIcon from "@mui/icons-material/Assessment";
import SettingsIcon from "@mui/icons-material/Settings";
import TeamIcon from "@mui/icons-material/AdminPanelSettings";
import AccountIcon from "@mui/icons-material/ManageAccounts";
import { gutter } from "@/components/common/theme";
import { Loading } from "@/components/common/ui";
import { BackgroundShapes } from "@/components/common/BackgroundShapes";
import { useGet, useSession } from "@/redux/hooks";
import type { Permission } from "@/lib/permissions";
import type { AdminMe } from "@/types";

const NAV: { href: string; label: "dashboard" | "calendar" | "account" | "appointments" | "clients" | "services" | "stylists" | "reports" | "settings" | "team"; icon: React.ReactNode; permission?: Permission }[] = [
  { href: "/admin", label: "dashboard", icon: <DashboardIcon />, permission: "dashboard.view" },
  { href: "/admin/calendar", label: "calendar", icon: <CalendarIcon />, permission: "appointments.view" },
  { href: "/admin/appointments", label: "appointments", icon: <ListIcon />, permission: "appointments.view" },
  { href: "/admin/clients", label: "clients", icon: <PeopleIcon />, permission: "clients.view" },
  { href: "/admin/services", label: "services", icon: <ServicesIcon />, permission: "services.view" },
  { href: "/admin/stylists", label: "stylists", icon: <StylistIcon />, permission: "stylists.view" },
  { href: "/admin/reports", label: "reports", icon: <ReportIcon />, permission: "reports.view" },
  { href: "/admin/settings", label: "settings", icon: <SettingsIcon />, permission: "settings.view" },
  { href: "/admin/team", label: "team", icon: <TeamIcon />, permission: "users.view" },
  { href: "/admin/account", label: "account", icon: <AccountIcon /> },
];

const AdminContext = createContext<{ me: AdminMe; can: (p: Permission) => boolean } | null>(null);
export const useAdmin = () => useContext(AdminContext)!;

const WIDTH = 244;

function Panel({ children }: { children: React.ReactNode }) {
  const { signedIn, ready, signOut } = useSession("admin");
  const router = useRouter();
  const t = useTranslations("admin.nav");
  const c = useTranslations("common");
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const { data: me, error } = useGet<AdminMe>(signedIn ? "admin/me" : null);

  useEffect(() => {
    if (ready && !signedIn) router.replace("/admin/login");
  }, [ready, signedIn, router]);

  if (!me) return <Box sx={{ p: 3 }}><Loading error={signedIn ? error : ""} />{error && <Button onClick={signOut}>{t("signInAgain")}</Button>}</Box>;
  const can = (p: Permission) => me.permissions.includes(p);

  const drawer = { width: WIDTH, background: "linear-gradient(180deg,#3d0b2c,#6d1747 60%,#8b2252)", color: "#fff", border: 0, overflowX: "hidden" };

  const menu = (
    <List sx={{ width: "100%", minWidth: WIDTH - 1, px: 1.25 }}>
      {NAV.filter((n) => !n.permission || can(n.permission)).map((n) => (
        <ListItemButton key={n.href} component={Link} href={n.href} onClick={() => setOpen(false)}
          selected={n.href === "/admin" ? path === n.href : path.startsWith(n.href)}
          sx={{ borderRadius: 3, mb: 0.5, transition: "all .18s", "&:hover": { bgcolor: "rgba(255,255,255,.08)", transform: "translateX(3px)" }, "&.Mui-selected, &.Mui-selected:hover": { bgcolor: "#fff", color: "primary.dark", "& .MuiListItemIcon-root": { color: "primary.main" } } }}>
          <ListItemIcon sx={{ minWidth: 38, color: "rgba(255,255,255,.8)" }}>{n.icon}</ListItemIcon>
          <ListItemText primary={n.label === "calendar" && me.stylist ? t("schedule") : t(n.label)} slotProps={{ primary: { sx: { fontWeight: 600 } } }} />
        </ListItemButton>
      ))}
    </List>
  );

  return (
    <AdminContext.Provider value={{ me, can }}>
      <AppBar position="fixed" color="inherit" elevation={0} className="no-print" sx={{ zIndex: (th) => th.zIndex.drawer + 1, bgcolor: "rgba(255,255,255,.85)", backdropFilter: "blur(14px)", borderBottom: 1, borderColor: "divider" }}>
        <Toolbar variant="dense" disableGutters sx={{ ...gutter, gap: 1, minHeight: 60 }}>
          <IconButton color="inherit" edge="start" aria-label={t("menu")} onClick={() => setOpen(true)} sx={{ display: { md: "none" } }}>
            <MenuIcon />
          </IconButton>
          <Box sx={{ flex: 1, minWidth: 0 }}><Brand name={t("panel")} size={34} /></Box>
          <LanguageSwitcher color="primary" />
          <Box component={Link} href="/admin/account" sx={{ display: { xs: "none", sm: "flex" }, alignItems: "center", gap: 1, textDecoration: "none", color: "inherit" }}>
            <PersonAvatar name={me.name} src={me.avatar} size={32} />
            <Box><Typography variant="body2" sx={{ fontWeight: 700, lineHeight: 1.2 }}>{me.name}</Typography><Typography variant="caption" color="text.secondary">{me.roleName}</Typography></Box>
          </Box>
          <IconButton aria-label={c("signOut")} onClick={signOut}><LogoutIcon /></IconButton>
        </Toolbar>
      </AppBar>
      <Drawer variant="temporary" open={open} onClose={() => setOpen(false)} sx={{ display: { md: "none" }, "& .MuiDrawer-paper": drawer }}>
        <Toolbar variant="dense" sx={{ minHeight: 60 }} />
        {menu}
      </Drawer>
      <Drawer variant="permanent" className="no-print" sx={{ display: { xs: "none", md: "block" }, "& .MuiDrawer-paper": drawer }}>
        <Toolbar variant="dense" sx={{ minHeight: 60 }} />
        {menu}
      </Drawer>
      <Box component="main" sx={{ position: "relative", isolation: "isolate", minHeight: "100dvh", ml: { md: `${WIDTH}px` }, ...gutter, width: "auto", py: { xs: 1.5, sm: 3 }, "@media print": { ml: 0 } }}>
        <BackgroundShapes />
        <Toolbar variant="dense" className="no-print" sx={{ minHeight: 60 }} />
        {children}
      </Box>
    </AdminContext.Provider>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  return usePathname() === "/admin/login" ? <>{children}</> : <Panel>{children}</Panel>;
}
