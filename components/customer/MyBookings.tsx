"use client";
import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  Box,
  Button,
  Card,
  Menu,
  MenuItem,
  TextField,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/AddCircle";
import ChevronIcon from "@mui/icons-material/ChevronRight";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import HistoryIcon from "@mui/icons-material/History";
import EventBusyIcon from "@mui/icons-material/EventBusy";
import { useFormat, useLocalized, useSetLocale } from "@/components/common/i18n";
import { FONT_BODY, FONT_HEADING, RADIUS } from "@/components/common/theme";
import { EmptyState, FormDialog, Loading } from "@/components/common/ui";
import { SignIn } from "@/components/customer/SignIn";
import { LOCALE_NAMES, LOCALES } from "@/i18n/config";
import { useGet, useSend, useSession } from "@/redux/hooks";
import { toLocal } from "@/lib/time";
import type { AppointmentView, CustomerView, PublicData } from "@/types";

/** Design tokens matching the target design. */
const BG_CREAM = "#FDF8F5";
const BLOB_PINK = "rgba(249, 221, 226, 0.5)";
const DIVIDER_LINE = "#EADDE0";
const DIVIDER_VERTICAL = "#E5DDE0";
const CARD_BORDER = "#F3E8EC";
const TEXT_PLUM = "#4A0F33";
const TEXT_MUTED = "#6B5B6E";
const DATE_CRIMSON = "#A01D5C";
const GRADIENT_ACTIVE_TAB = "linear-gradient(90deg,#8B1A5B,#F0907A)";
const GRADIENT_BOOK_BUTTON = "linear-gradient(90deg,#7A1650,#F4A07A)";
const GRADIENT_AVATAR = "linear-gradient(135deg,#8B1A5B,#E8896F)";
const HALO_PINK = "rgba(249, 221, 226, 0.3)";
const SHADOW_CARD = "0 8px 30px rgba(120,30,80,0.08)";
const SHADOW_CARD_HOVER = "0 14px 40px rgba(120,30,80,0.12)";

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

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((w) => w[0] ?? "").join("").toUpperCase() || "?";
}

function Blob({ sx }: { sx: Record<string, unknown> }) {
  return (
    <Box
      aria-hidden
      sx={{ position: "absolute", borderRadius: "50%", filter: "blur(48px)", pointerEvents: "none", ...sx }}
    />
  );
}

function TabButton({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ElementType;
  label: string;
}) {
  return (
    <Button
      onClick={onClick}
      sx={{
        flex: 1,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 1,
        height: { xs: 40, sm: 52 },
        px: { xs: 16, sm: 24 },
        borderRadius: RADIUS.pill,
        fontFamily: FONT_BODY,
        fontWeight: active ? 700 : 500,
        fontSize: { xs: "14px", sm: "16px" },
        color: active ? "#fff" : TEXT_MUTED,
        background: active ? GRADIENT_ACTIVE_TAB : "transparent",
        boxShadow: active ? "0 4px 12px rgba(139,26,91,0.25)" : "none",
        "&:hover": { background: active ? GRADIENT_ACTIVE_TAB : "rgba(139,26,91,0.08)" },
        textTransform: "none",
      }}
    >
      <Icon sx={{ fontSize: { xs: 18, sm: 20 } }} />
      <Typography sx={{ display: { xs: "none", sm: "inline" } }}>{label}</Typography>
    </Button>
  );
}

export function MyBookings({ data }: { data: PublicData }) {
  const t = useTranslations("my");
  const c = useTranslations("common");
  const f = useFormat();
  const local = useLocalized();
  const session = useSession("customer");
  const me = useGet<CustomerView>(session.signedIn ? "me" : null);
  const list = useGet<AppointmentView[]>(session.signedIn ? "me/appointments" : null);
  const [tab, setTab] = useState<"upcoming" | "past" | "cancelled">("upcoming");
  const [editing, setEditing] = useState(false);
  const [anchor, setAnchor] = useState<null | HTMLElement>(null);
  const [now] = useState(() => Date.now());

  if (!session.ready) return <Loading />;
  if (!session.signedIn) return <SignIn googleEnabled={data.googleEnabled} />;

  const group = (a: AppointmentView) =>
    a.status === "cancelled" ? "cancelled" : a.status === "completed" || a.status === "no_show" || Date.parse(a.endAt) < now ? "past" : "upcoming";
  const shown = (list.data ?? []).filter((a) => group(a) === tab);
  if (tab === "upcoming") shown.reverse();
  const name = me.data?.name || me.data?.phone || "";

  return (
    <>
      <Box component="main" sx={{ background: BG_CREAM, minHeight: "100dvh", display: "flex", flexDirection: "column" }}>
      <Box sx={{ position: "relative", overflow: "hidden" }}>
        {/* Decorative corner blobs */}
        <Blob sx={{ top: { xs: "-30px", sm: "-50px" }, left: { xs: "-20px", sm: "-40px" }, width: { xs: "140px", sm: "200px" }, height: { xs: "140px", sm: "200px" }, bgcolor: BLOB_PINK } } />
        <Blob sx={{ top: { xs: "-40px", sm: "-60px" }, right: { xs: "-20px", sm: "-40px" }, width: { xs: "160px", sm: "240px" }, height: { xs: "160px", sm: "240px" }, bgcolor: BLOB_PINK } } />
        <Blob sx={{ bottom: { xs: "-30px", sm: "-50px" }, left: { xs: "-20px", sm: "-30px" }, width: { xs: "130px", sm: "180px" }, height: { xs: "130px", sm: "180px" }, bgcolor: BLOB_PINK } } />
        <Blob sx={{ bottom: { xs: "-40px", sm: "-60px" }, right: { xs: "-20px", sm: "-40px" }, width: { xs: "150px", sm: "220px" }, height: { xs: "150px", sm: "220px" }, bgcolor: BLOB_PINK } } />

        <Box sx={{ maxWidth: 800, mx: "auto", width: "100%", pt: { xs: 2, sm: 3 }, pb: 5, px: { xs: 2, sm: 3 }, flex: 1 }}>
          {/* Profile Header */}
          <Box sx={{ display: "flex", alignItems: "center", gap: { xs: 2, sm: 3 }, mb: 5 }}>
            <Box sx={{ position: "relative", display: "inline-flex" }}>
              <Box
                component="button"
                sx={{
                  width: { xs: 72, sm: 100 },
                  height: { xs: 72, sm: 100 },
                  borderRadius: "50%",
                  background: GRADIENT_AVATAR,
                  color: "#fff",
                  display: "grid",
                  placeItems: "center",
                  fontFamily: FONT_HEADING,
                  fontWeight: 700,
                  fontSize: { xs: "24px", sm: "32px" },
                  zIndex: 1,
                  cursor: "pointer",
                }}
                aria-label="profile-menu"
                onClick={(e) => {
                  e.stopPropagation();
                  setAnchor(e.currentTarget);
                }}
              >
                {initials(name)}
              </Box>
              <Box
                aria-hidden
                sx={{
                  position: "absolute",
                  top: { xs: "-8px", sm: "-10px" },
                  left: { xs: "-8px", sm: "-10px" },
                  width: { xs: "88px", sm: "120px" },
                  height: { xs: "88px", sm: "120px" },
                  borderRadius: "50%",
                  bgcolor: HALO_PINK,
                  filter: "blur(12px)",
                  zIndex: 0,
                }}
              />
            </Box>
            <Box>
              <Typography
                component="h2"
                sx={{
                  fontFamily: FONT_HEADING,
                  fontWeight: 700,
                  fontSize: { xs: "28px", sm: "36px" },
                  lineHeight: 1.2,
                  color: TEXT_PLUM,
                  mb: 0.5,
                }}
              >
                {t("hello", { name })}
              </Typography>
              <Typography sx={{ fontFamily: FONT_BODY, fontSize: { xs: "16px", sm: "20px" }, color: TEXT_MUTED }}>
                {me.data?.phone}
              </Typography>
            </Box>
          </Box>

          <Menu
            anchorEl={anchor}
            open={Boolean(anchor)}
            onClose={() => setAnchor(null)}
            sx={{
              "& .MuiMenu-paper": {
                borderRadius: RADIUS.card,
                border: `1px solid ${CARD_BORDER}`,
                boxShadow: SHADOW_CARD,
                backgroundColor: "#fff",
              },
            }}
          >
            <MenuItem
              onClick={() => {
                setAnchor(null);
                setEditing(true);
              }}
              sx={{ fontFamily: FONT_BODY, fontSize: "16px", fontWeight: 600, color: TEXT_PLUM }}
            >
              {t("myProfile")}
            </MenuItem>
            <MenuItem
              onClick={() => {
                setAnchor(null);
                session.signOut();
              }}
              sx={{ fontFamily: FONT_BODY, fontSize: "16px", fontWeight: 600, color: TEXT_PLUM }}
            >
              {c("signOut")}
            </MenuItem>
          </Menu>

          {/* Tabs */}
          <Box sx={{ display: "flex", gap: { xs: 0.5, sm: 1 }, mb: { xs: 3, sm: 5 } }}>
            <TabButton active={tab === "upcoming"} onClick={() => setTab("upcoming")} icon={EventAvailableIcon} label={t("upcoming")} />
            <TabButton active={tab === "past"} onClick={() => setTab("past")} icon={HistoryIcon} label={t("past")} />
            <TabButton active={tab === "cancelled"} onClick={() => setTab("cancelled")} icon={EventBusyIcon} label={t("cancelled")} />
          </Box>

          {/* Hairline divider */}
          <Box sx={{ borderBottom: `1px solid ${DIVIDER_LINE}`, mb: { xs: 3, sm: 4 } }} />

          {!list.data ? (
            <Loading error={list.error} />
          ) : shown.length === 0 ? (
            <EmptyState text={t("empty")} />
          ) : (
            <>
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
                      borderRadius: { xs: "20px", sm: "24px" },
                      border: `1px solid ${CARD_BORDER}`,
                      boxShadow: SHADOW_CARD,
                      bgcolor: "#fff",
                      p: { xs: "16px", sm: "24px 32px" },
                      transition: "transform .2s, box-shadow .2s",
                      "&:hover": {
                        transform: "translateY(-2px)",
                        boxShadow: SHADOW_CARD_HOVER,
                        cursor: "pointer",
                      },
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", gap: { xs: 2, sm: 3 }, width: "100%" }}>
                      {/* Date block */}
                      <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", minWidth: { xs: "56px", sm: "72px" } }}>
                        <Typography
                          component="span"
                          sx={{
                            fontFamily: FONT_HEADING,
                            fontWeight: 700,
                            fontSize: { xs: "32px", sm: "40px" },
                            lineHeight: 1.1,
                            color: DATE_CRIMSON,
                          }}
                        >
                          {dayNum}
                        </Typography>
                        <Typography
                          sx={{
                            fontFamily: FONT_BODY,
                            fontSize: { xs: "15px", sm: "18px" },
                            fontWeight: 400,
                            color: TEXT_MUTED,
                            mt: 0.25,
                          }}
                        >
                          {month}
                        </Typography>
                      </Box>

                      {/* Vertical divider */}
                      <Box sx={{ borderLeft: `1px solid ${DIVIDER_VERTICAL}`, height: { xs: "40px", sm: "56px" }, mx: { xs: 1.5, sm: 2 } }} />

                      {/* Details block */}
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography
                          sx={{
                            fontFamily: FONT_BODY,
                            fontWeight: 700,
                            fontSize: { xs: "18px", sm: "22px" },
                            lineHeight: 1.2,
                            color: TEXT_PLUM,
                            mb: 0.25,
                          }}
                        >
                          {weekday} · {time}
                        </Typography>
                        <Typography
                          sx={{
                            fontFamily: FONT_BODY,
                            fontWeight: 400,
                            fontSize: { xs: "15px", sm: "18px" },
                            lineHeight: 1.4,
                            color: TEXT_MUTED,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {services}
                        </Typography>
                      </Box>

                      {/* Chevron */}
                      <ChevronIcon sx={{ color: TEXT_MUTED, fontSize: { xs: 18, sm: 20 } }} />
                    </Box>
                  </Card>
                );
              })}
            </>
          )
        }
        {/* Book button */}
          <Box sx={{ mt: { xs: 3, sm: 4 }, textAlign: "center" }}>
            <Button
              component={Link}
              href="/"
              sx={{
                width: { xs: "100%", sm: "530px" },
                maxWidth: "100%",
                height: { xs: 48, sm: 52 },
                background: GRADIENT_BOOK_BUTTON,
                color: "#fff",
                borderRadius: RADIUS.pill,
                fontFamily: FONT_BODY,
                fontWeight: 700,
                fontSize: { xs: "15px", sm: "16px" },
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 1,
                px: { xs: 2, sm: 3 },
                textTransform: "none",
                "&:hover": {
                  filter: "brightness(1.05)",
                  transform: "translateY(-1px)",
                },
              }}
            >
              <Box
                sx={{
                  width: { xs: 24, sm: 28 },
                  height: { xs: 24, sm: 28 },
                  borderRadius: "50%",
                  background: "#fff",
                  color: "#8B1A5B",
                  display: "grid",
                  placeItems: "center",
                  fontSize: { xs: 16, sm: 18 },
                  fontWeight: 700,
                }}
              >
                <AddIcon sx={{ fontSize: { xs: 16, sm: 18 } }} />
              </Box>
              {t("bookNew")}
            </Button>
          </Box>
        </Box>
      </Box>
    </Box>
    {editing && me.data && <Profile me={me.data} onClose={() => setEditing(false)} />}
  </>
);
}

export default MyBookings;
