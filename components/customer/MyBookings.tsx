"use client";
import Link from "next/link";
import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { useTranslations } from "next-intl";
import { Box, Button, Card, Menu, MenuItem, TextField, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/AddCircle";
import ChevronIcon from "@mui/icons-material/ChevronRight";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import HistoryIcon from "@mui/icons-material/History";
import EventBusyIcon from "@mui/icons-material/EventBusy";
import { useFormat, useLocalized, useSetLocale } from "@/components/common/i18n";
import { FONT_BODY, FONT_HEADING } from "@/components/common/theme";
import { FormDialog, Loading } from "@/components/common/ui";
import { SignIn } from "@/components/customer/SignIn";
import { LOCALE_NAMES, LOCALES } from "@/i18n/config";
import { useGet, useSend, useSession } from "@/redux/hooks";
import { toLocal } from "@/lib/time";
import type { AppointmentView, CustomerView, PublicData } from "@/types";

// Design tokens matching the reference prototype
const BG = "#fffcfa";
const INK = "#4a0f33";
const MUTED = "#6f5a68";
const LINE = "#eadfe0";
const PLUM = "#7b1650";
const BLOB = "#f9e4e6";
const GRAD = "linear-gradient(100deg,#7b1650 0%,#a3265c 55%,#f4a07a 100%)";
const CARD_SHADOW = "0 6px 22px rgba(123,22,80,.07)";
// Shared booking entry point — used by both the compact and the large CTA.
const BOOK_HREF = "/";

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((w) => w[0] ?? "").join("").toUpperCase() || "?";
}

function Profile({ me, onClose }: { me: CustomerView; onClose: () => void }) {
  const t = useTranslations("my");
  const c = useTranslations("common");
  const setLocale = useSetLocale();
  const [send] = useSend();
  const [form, setForm] = useState({ name: me.name, email: me.email, language: me.language });
  return (
    <FormDialog title={t("myProfile")} onClose={onClose} onSubmit={async () => { await send("me", form, "PATCH"); setLocale(form.language); }}>
      <TextField label={c("name")} required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      <TextField label={c("phone")} value={me.phone} disabled />
      <TextField label={t("emailOptional")} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
      <TextField select label={c("language")} value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value as "en" | "bn" })}>
        {LOCALES.map((l) => (
          <MenuItem key={l} value={l}>
            {LOCALE_NAMES[l]}
          </MenuItem>
        ))}
      </TextField>
    </FormDialog>
  );
}

type TabKey = "upcoming" | "past" | "cancelled";

const TABS: { key: TabKey; icon: React.ElementType; labelKey: TabKey }[] = [
  { key: "upcoming", icon: EventAvailableIcon, labelKey: "upcoming" },
  { key: "past", icon: HistoryIcon, labelKey: "past" },
  { key: "cancelled", icon: EventBusyIcon, labelKey: "cancelled" },
];

export function MyBookings({ data }: { data: PublicData }) {
  const t = useTranslations("my");
  const c = useTranslations("common");
  const f = useFormat();
  const local = useLocalized();
  const session = useSession("customer");
  const me = useGet<CustomerView>(session.signedIn ? "me" : null);
  const list = useGet<AppointmentView[]>(session.signedIn ? "me/appointments" : null);
  const [tab, setTab] = useState<TabKey>("upcoming");
  const [editing, setEditing] = useState(false);
  const [anchor, setAnchor] = useState<null | HTMLElement>(null);
  const [now] = useState(() => Date.now());

  // Refs for liquid tab highlight animation
  const tabsRef = useRef<HTMLDivElement>(null);
  const liquidRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Map<TabKey, HTMLButtonElement>>(new Map());
  const prevTabRef = useRef<TabKey>(tab);
  const still = useMemo(() => matchMedia("(prefers-reduced-motion: reduce)").matches, []);

  const placeLiquid = useCallback((tabEl: HTMLButtonElement) => {
    const liquid = liquidRef.current;
    const container = tabsRef.current;
    if (!liquid || !container || !tabEl) return;
    const rect = tabEl.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    liquid.style.left = `${rect.left - containerRect.left}px`;
    liquid.style.width = `${rect.width}px`;
    liquid.style.top = `${rect.top - containerRect.top}px`;
    liquid.style.height = `${rect.height}px`;
    liquid.style.borderRadius = getComputedStyle(tabEl).borderRadius;
  }, []);

  // Animate liquid highlight when the active tab changes
  useEffect(() => {
    const container = tabsRef.current;
    const liquid = liquidRef.current;
    const curEl = tabRefs.current.get(tab);
    if (!container || !liquid || !curEl) return;

    const prevEl = tabRefs.current.get(prevTabRef.current);
    prevTabRef.current = tab;

    if (prevEl && !still) {
      const a = prevEl.getBoundingClientRect();
      const b = curEl.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();

      // Resting position so the highlight stays after the animation
      placeLiquid(curEl);

      if (a.left !== b.left) {
        const l = Math.min(a.left, b.left) - containerRect.left;
        const r = Math.max(a.left + a.width, b.left + b.width) - containerRect.left;
        liquid.animate(
          [
            { left: `${a.left - containerRect.left}px`, width: `${a.width}px`, transform: "scale(1,1)" },
            { left: `${l}px`, width: `${r - l}px`, transform: "scale(1,.82)", offset: 0.45 },
            { left: `${b.left - containerRect.left}px`, width: `${b.width}px`, transform: "scale(1.05,.94)", offset: 0.82 },
            { left: `${b.left - containerRect.left}px`, width: `${b.width}px`, transform: "scale(1,1)" }
          ],
          { duration: 700, easing: "cubic-bezier(.6,0,.25,1)" }
        );
      }
    } else {
      placeLiquid(curEl);
    }
  }, [tab, still, placeLiquid]);

  // Position the highlight once the tablist actually mounts. The component shows
  // <Loading/> until the session and bookings are ready, so the effect above can
  // run before the tab elements exist.
  useEffect(() => {
    if (!list.data) return;
    const el = tabRefs.current.get(tab);
    const container = tabsRef.current;
    if (!el || !container) return;
    placeLiquid(el);
    const ro = new ResizeObserver(() => {
      const cur = tabRefs.current.get(tab);
      if (cur) placeLiquid(cur);
    });
    ro.observe(container);
    return () => ro.disconnect();
  }, [tab, list.data, placeLiquid]);

  if (!session.ready) return <Loading />;
  if (!session.signedIn) return <SignIn googleEnabled={data.googleEnabled} />;

  const group = (a: AppointmentView) =>
    a.status === "cancelled" ? "cancelled" : a.status === "completed" || a.status === "no_show" || Date.parse(a.endAt) < now ? "past" : "upcoming";
  const shown = (list.data ?? []).filter((a) => group(a) === tab);
  if (tab === "upcoming") shown.reverse();
  const name = me.data?.name || me.data?.phone || "";

  const emptyMessages = {
    upcoming: t("emptyUpcoming"),
    past: t("emptyPast"),
    cancelled: t("emptyCancelled"),
  };

  return (
    <Box
      component="section"
      sx={{
        background: "transparent",
        display: "flex",
        flexDirection: "column",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Background blobs matching the reference radial gradients */}
      <Box sx={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, pointerEvents: "none", zIndex: 0 }}>
        <Box sx={{ position: "absolute", top: "6%", right: "100%", transform: "translateX(-50%)", width: "16%", height: "55%", borderRadius: "50%", background: BLOB, filter: "blur(48px)" }} />
        <Box sx={{ position: "absolute", top: "8%", left: "0%", transform: "translateY(-50%)", width: "11%", height: "30%", borderRadius: "50%", background: "rgba(249,228,230,0.4)", filter: "blur(48px)" }} />
        <Box sx={{ position: "absolute", bottom: "0%", left: "0%", width: "16%", height: "30%", borderRadius: "50%", background: "rgba(249,228,230,0.4)", filter: "blur(48px)" }} />
        <Box sx={{ position: "absolute", bottom: "0%", right: "100%", transform: "translateX(50%)", width: "19%", height: "55%", borderRadius: "50%", background: BLOB, filter: "blur(48px)" }} />
      </Box>

      <Box
        sx={{
          position: "relative",
          zIndex: 1,
          maxWidth: 800,
          mx: "auto",
          width: "100%",
          px: { xs: "16px", sm: "20px" },
          pt: { xs: "32px", sm: "56px" },
          pb: { xs: "40px", sm: "52px" },
        }}
      >
        {/* Greeting section */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "16px",
            mb: { xs: 4, sm: 6 },
            // Not enough room for avatar + name + button on one line: stack them.
            "@media (max-width:420px)": { flexDirection: "column", alignItems: "stretch" },
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: { xs: 2, sm: 3 }, minWidth: 0 }}>
            <Box
              component="button"
              type="button"
              sx={{
                width: { xs: 72, sm: 100 },
                height: { xs: 72, sm: 100 },
                flex: "none",
                borderRadius: "50%",
                border: 0,
                appearance: "none",
                background: GRAD,
                color: "#fff",
                display: "grid",
                placeItems: "center",
                fontFamily: FONT_HEADING,
                fontWeight: 600,
                fontSize: { xs: "2.4rem", sm: "2.4rem" },
                zIndex: 1,
                cursor: "pointer",
                boxShadow: `0 0 0 10px ${BLOB}`,
                ...(still ? {} : { transition: "transform .15s" }),
                "&:hover": { ...(still ? {} : { transform: "translateY(-2px)" }) },
                "&:focus-visible": { outline: "3px solid #AE2168", outlineOffset: 4 },
              }}
              aria-label="profile-menu"
              onClick={(e) => {
                e.stopPropagation();
                setAnchor(e.currentTarget);
              }}
            >
              {initials(name)}
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography
                component="h1"
                sx={{
                  fontFamily: FONT_HEADING,
                  fontWeight: 700,
                  fontSize: { xs: "clamp(1.5rem,4.5vw,2.1rem)", sm: "2.1rem" },
                  lineHeight: 1.15,
                  color: INK,
                  mb: 0.5,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {t("hello", { name })}
              </Typography>
              <Typography
                sx={{
                  fontFamily: FONT_BODY,
                  fontSize: { xs: "clamp(1rem,3vw,1.3rem)", sm: "1.3rem" },
                  color: MUTED,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {me.data?.phone}
              </Typography>
            </Box>
          </Box>

          {/* Booking CTA — reuses the shared booking href */}
          <Button
            component={Link}
            href={BOOK_HREF}
            aria-label={t("bookNew")}
            sx={{
              flex: "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "9px",
              minWidth: 0,
              whiteSpace: "nowrap",
              padding: "12px 22px",
              border: 0,
              borderRadius: "99px",
              background: GRAD,
              color: "#fff",
              fontFamily: FONT_BODY,
              fontSize: "1rem",
              fontWeight: 600,
              lineHeight: 1.2,
              boxShadow: "0 8px 20px rgba(123,22,80,.25)",
              textTransform: "none",
              ...(still ? {} : { transition: "transform .15s" }),
              "&:hover": { ...(still ? {} : { transform: "translateY(-2px)" }) },
              "&:active": { transform: "translateY(0)" },
              "&:focus-visible": { outline: "3px solid #f4a07a", outlineOffset: "2px" },
              "@media (max-width:720px)": { padding: "9px 16px", gap: "8px", fontSize: ".9rem" },
              "@media (max-width:420px)": { width: "100%" },
            }}
          >
            <Box
              sx={{
                width: 22,
                height: 22,
                borderRadius: "50%",
                background: "#fff",
                color: PLUM,
                display: "grid",
                placeItems: "center",
                flex: "none",
                "@media (max-width:720px)": { width: 20, height: 20 },
              }}
            >
              <AddIcon sx={{ fontSize: 14, width: 14, height: 14, "@media (max-width:720px)": { fontSize: 13, width: 13, height: 13 } }} />
            </Box>
            <Box component="span">{t("bookNew")}</Box>
          </Button>
        </Box>

        {/* Profile menu */}
        <Menu
          anchorEl={anchor}
          open={Boolean(anchor)}
          onClose={() => setAnchor(null)}
          sx={{
            "& .MuiMenu-paper": {
              borderRadius: "16px",
              border: `1px solid #f3e8ec`,
              boxShadow: CARD_SHADOW,
              backgroundColor: "#fff",
            },
          }}
        >
          <MenuItem
            onClick={() => {
              setAnchor(null);
              setEditing(true);
            }}
            sx={{ fontFamily: FONT_BODY, fontSize: "16px", fontWeight: 600, color: INK }}
          >
            {t("myProfile")}
          </MenuItem>
          <MenuItem
            onClick={() => {
              setAnchor(null);
              session.signOut();
            }}
            sx={{ fontFamily: FONT_BODY, fontSize: "16px", fontWeight: 600, color: INK }}
          >
            {c("signOut")}
          </MenuItem>
        </Menu>

        {/* Tabs with liquid highlight */}
        <Box
          ref={tabsRef}
          role="tablist"
          aria-label="Bookings"
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            mb: { xs: 3, sm: 4 },
            position: "relative",
          }}
        >
          <Box
            ref={liquidRef}
            aria-hidden="true"
            sx={{
              position: "absolute",
              zIndex: 0,
              left: 0,
              top: 0,
              width: 0,
              height: 0,
              background: GRAD,
              boxShadow: `0 6px 16px rgba(123,22,80,.25)`,
              pointerEvents: "none",
              willChange: "left,width,transform",
              ...(still ? { transition: "none" } : {}),
            }}
          />

          {TABS.map((tabConfig) => {
            const Icon = tabConfig.icon;
            const isActive = tab === tabConfig.key;
            return (
              <Box
                key={tabConfig.key}
                component="button"
                type="button"
                ref={(el) => {
                  if (el) tabRefs.current.set(tabConfig.key, el as HTMLButtonElement);
                }}
                role="tab"
                aria-selected={isActive}
                data-tab={tabConfig.key}
                onClick={() => {
                  setTab(tabConfig.key);
                }}
                sx={{
                  position: "relative",
                  zIndex: 1,
                  fontFamily: FONT_BODY,
                  fontWeight: 600,
                  color: isActive ? "#fff" : MUTED,
                  background: "none",
                  border: 0,
                  borderRadius: "99px",
                  padding: "10px 4px",
                  width: "100%",
                  maxWidth: "200px",
                  justifySelf: "center",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "4px",
                  cursor: "pointer",
                  "@media (min-width:721px)": { flexDirection: "row", gap: "10px", padding: "14px 0" },
                  ...(still ? {} : { transition: "color .3s ease .12s, transform .15s" }),
                  "&:hover": { ...(still ? {} : { transform: "translateY(-2px)" }) },
                }}
              >
                <Icon sx={{ width: 22, height: 22, color: isActive ? "#fff" : MUTED, flex: "none", "@media (min-width:721px)": { width: 26, height: 26 } }} />
                <Box component="span" sx={{ fontSize: ".82rem", whiteSpace: "nowrap", "@media (min-width:721px)": { fontSize: "1rem" } }}>
                  {t(tabConfig.labelKey)}
                </Box>
              </Box>
            );
          })}
        </Box>

        {/* Bookings list */}
        <Box sx={{ minHeight: "120px" }}>
        {!list.data ? (
          <Loading error={list.error} />
        ) : shown.length === 0 ? (
          <Box sx={{ textAlign: "center", py: 4 }}>
            <Typography sx={{ fontFamily: FONT_BODY, color: MUTED, fontSize: "1.02rem" }}>{emptyMessages[tab]}</Typography>
          </Box>
        ) : (
          <Box sx={{ display: "grid", gap: { xs: 1.5, sm: 2 } }}>
            {shown.map((a) => {
              const date = toLocal(new Date(a.startAt)).date;
              const dayNum = f.day(date, { day: "numeric" });
              const month = f.day(date, { month: "short" });
              const weekday = f.weekday(new Date(`${date}T00:00:00Z`).getUTCDay(), "long");
              const time = f.time(a.startAt);
              const services = a.lines.map((l) => local(l.name, l.nameBn)).join(", ");
              return (
                <Card
                  key={a.id}
                  component={Link}
                  href={`/m/${a.token}`}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: { xs: "14px", sm: "22px" },
                    width: "100%",
                    textAlign: "left",
                    background: "#fff",
                    border: `1px solid ${LINE}`,
                    borderRadius: { xs: "22px", sm: "26px" },
                    padding: { xs: "16px", sm: "22px 26px" },
                    boxShadow: CARD_SHADOW,
                    color: "inherit",
                    textDecoration: "none",
                    ...(still ? {} : { transition: "transform .15s" }),
                    "&:hover": { ...(still ? {} : { transform: "translateY(-2px)" }) },
                    cursor: "pointer",
                  }}
                >
                  <Box
                    sx={{
                      width: { xs: 44, sm: 60 },
                      flexShrink: 0,
                      textAlign: "center",
                      color: PLUM,
                      paddingRight: { xs: "14px", sm: "22px" },
                      borderRight: `1px solid ${LINE}`,
                      boxSizing: "content-box",
                    }}
                  >
                    <Typography
                      component="span"
                      sx={{
                        fontFamily: FONT_HEADING,
                        fontWeight: 700,
                        fontSize: { xs: "1.9rem", sm: "2.3rem" },
                        lineHeight: 1,
                        display: "block",
                        mb: 0.25,
                      }}
                    >
                      {dayNum}
                    </Typography>
                    <Typography sx={{ fontFamily: FONT_BODY, fontSize: { xs: ".95rem", sm: "1.1rem" }, color: MUTED, display: "block" }}>
                      {month}
                    </Typography>
                  </Box>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography
                      sx={{
                        fontFamily: FONT_BODY,
                        fontWeight: 700,
                        fontSize: { xs: "1rem", sm: "1.25rem" },
                        lineHeight: 1.2,
                        color: INK,
                        mb: "6px",
                        display: "block",
                      }}
                    >
                      {weekday} · {time}
                    </Typography>
                    <Typography sx={{ fontFamily: FONT_BODY, fontSize: { xs: ".92rem", sm: "1.02rem" }, color: MUTED, lineHeight: 1.4 }}>
                      {services}
                    </Typography>
                  </Box>
                  <ChevronIcon sx={{ color: MUTED, fontSize: 20, flex: "none" }} />
                </Card>
              );
            })}
          </Box>
        )}
        </Box>
      </Box>

      {editing && me.data && <Profile me={me.data} onClose={() => setEditing(false)} />}
    </Box>
  );
}

export default MyBookings;
