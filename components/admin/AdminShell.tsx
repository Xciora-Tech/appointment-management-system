"use client";
import { useTranslations } from "next-intl";
import LogoutIcon from "@mui/icons-material/Logout";
import { Brand } from "@/components/art/Logo";
import { PersonAvatar } from "@/components/art/Illustrations";
import { LanguageSwitcher } from "@/components/common/i18n";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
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

function NavigationMenu({ items, onNavigate }: { items: { href: string; label: string; icon: React.ReactNode; active: boolean }[]; onNavigate: () => void }) {
  const listRef = useRef<HTMLUListElement>(null);
  const liquidRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef(new Map<string, HTMLAnchorElement>());
  const previous = useRef<{ top: number; height: number } | null>(null);
  const activeHref = items.find((item) => item.active)?.href;

  useLayoutEffect(() => {
    const list = listRef.current;
    const liquid = liquidRef.current;
    const active = activeHref ? itemRefs.current.get(activeHref) : null;
    if (!list || !liquid || !active) return;
    const listRect = list.getBoundingClientRect();
    const itemRect = active.getBoundingClientRect();
    const next = { top: itemRect.top - listRect.top, height: itemRect.height };
    liquid.style.left = `${itemRect.left - listRect.left}px`;
    liquid.style.width = `${itemRect.width}px`;
    liquid.style.top = `${next.top}px`;
    liquid.style.height = `${next.height}px`;
    if (previous.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const from = previous.current;
      liquid.animate([
        { top: `${from.top}px`, height: `${from.height}px`, transform: "scaleY(.92)" },
        { top: `${(from.top + next.top) / 2}px`, height: `${Math.max(from.height, next.height) * 1.08}px`, transform: "scaleY(1.04)", offset: .55 },
        { top: `${next.top}px`, height: `${next.height}px`, transform: "scaleY(1)" },
      ], { duration: 520, easing: "cubic-bezier(.22,1,.36,1)" });
    }
    previous.current = next;
  }, [activeHref]);

  return (
    <List ref={listRef} sx={{ position: "relative", width: "100%", minWidth: WIDTH - 1, px: 1.5, py: 2 }}>
      <Box ref={liquidRef} aria-hidden sx={{ position: "absolute", zIndex: 0, borderRadius: 99, background: "linear-gradient(110deg,#7b1650,#a8325f 60%,#cf6a72)", boxShadow: "0 7px 18px rgba(123,22,80,.2)", pointerEvents: "none" }} />
      {items.map((item) => (
        <ListItemButton key={item.href} ref={(el) => { if (el) itemRefs.current.set(item.href, el as HTMLAnchorElement); else itemRefs.current.delete(item.href); }} component={Link} href={item.href} onClick={onNavigate} selected={item.active}
          sx={{ position: "relative", zIndex: 1, borderRadius: 99, mb: 0.5, minHeight: 46, color: item.active ? "#fff" : "#735c68", transition: "color .2s,transform .18s", "&:hover": { bgcolor: item.active ? "transparent" : "rgba(139,34,82,.055)", color: item.active ? "#fff" : "#5b1140", transform: "translateX(2px)" }, "&.Mui-selected, &.Mui-selected:hover": { bgcolor: "transparent", color: "#fff", "& .MuiListItemIcon-root": { color: "#fff" } } }}>
          <ListItemIcon sx={{ minWidth: 38, color: item.active ? "#fff" : "#9a8490", transition: "color .2s" }}>{item.icon}</ListItemIcon>
          <ListItemText primary={item.label} slotProps={{ primary: { sx: { fontWeight: item.active ? 700 : 600 } } }} />
        </ListItemButton>
      ))}
    </List>
  );
}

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

  const drawer = { width: WIDTH, background: "rgba(255,255,255,.96)", color: "#321b2a", border: 0, borderRight: "1px solid rgba(139,34,82,.1)", overflowX: "hidden", boxShadow: "8px 0 28px rgba(65,1,49,.035)" };

  const items = NAV.filter((n) => !n.permission || can(n.permission)).map((n) => ({ ...n, label: n.label === "calendar" && me.stylist ? t("schedule") : t(n.label), active: n.href === "/admin" ? path === n.href : path.startsWith(n.href) }));

  return (
    <AdminContext.Provider value={{ me, can }}>
      <AppBar position="fixed" color="inherit" elevation={0} className="no-print" sx={{ zIndex: (th) => th.zIndex.drawer + 1, bgcolor: "rgba(255,255,255,.92)", backdropFilter: "blur(14px)", borderBottom: 1, borderColor: "divider" }}>
        <Toolbar variant="dense" disableGutters sx={{ ...gutter, gap: 1.25, minHeight: 68 }}>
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
        <NavigationMenu items={items} onNavigate={() => setOpen(false)} />
      </Drawer>
      <Drawer variant="permanent" className="no-print" sx={{ display: { xs: "none", md: "block" }, "& .MuiDrawer-paper": drawer }}>
        <Toolbar variant="dense" sx={{ minHeight: 60 }} />
        <NavigationMenu items={items} onNavigate={() => setOpen(false)} />
      </Drawer>
      <Box component="main" sx={{ position: "relative", isolation: "isolate", minHeight: "100dvh", bgcolor: "#faf8f8", ml: { md: `${WIDTH}px` }, ...gutter, width: "auto", py: { xs: 1.5, sm: 3 }, "& .MuiCard-root": { borderRadius: 1.5, borderColor: "rgba(139,34,82,.09)", boxShadow: "0 1px 6px rgba(65,1,49,.025)" }, "& .MuiButton-root": { borderRadius: 99, textTransform: "none", fontWeight: 650 }, "& .MuiOutlinedInput-root": { borderRadius: 1.5 }, "& .MuiTabs-root": { borderBottom: "1px solid rgba(139,34,82,.1)" }, "& .MuiTabs-indicator": { display: "none" }, "& .MuiTabs-flexContainer": { gap: .5 }, "& .MuiTab-root": { minHeight: 40, px: 2, borderRadius: 99, textTransform: "none", color: "#735c68", fontWeight: 650, transition: "color .2s,background .2s" }, "& .MuiTab-root.Mui-selected": { color: "#fff", background: "linear-gradient(110deg,#7b1650,#a8325f 60%,#cf6a72)" }, "& .MuiTableHead-root": { bgcolor: "rgba(139,34,82,.045)" }, "& .MuiTableCell-root": { borderColor: "rgba(139,34,82,.08)" }, "@media print": { ml: 0, bgcolor: "#fff" } }}>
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
