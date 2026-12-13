"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Skeleton, Stack, Typography, type ChipProps } from "@mui/material";
import PendingIcon from "@mui/icons-material/HourglassTop";
import BookedIcon from "@mui/icons-material/Event";
import ConfirmedIcon from "@mui/icons-material/Verified";
import CheckedIcon from "@mui/icons-material/HowToReg";
import ProgressIcon from "@mui/icons-material/ContentCut";
import DoneIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import NoShowIcon from "@mui/icons-material/PersonOff";
import { EmptyArt } from "@/components/art/Illustrations";
import { useToast } from "@/components/common/Providers";
import { rise } from "@/components/common/theme";
import type { Status } from "@/lib/policy";

export const STATUS_STYLE: Record<Status, { color: ChipProps["color"]; hex: string; icon: React.ReactElement }> = {
  pending: { color: "warning", hex: "#e08a1e", icon: <PendingIcon /> },
  booked: { color: "info", hex: "#2f7fc1", icon: <BookedIcon /> },
  confirmed: { color: "primary", hex: "#8b2252", icon: <ConfirmedIcon /> },
  checked_in: { color: "secondary", hex: "#b87a22", icon: <CheckedIcon /> },
  in_progress: { color: "secondary", hex: "#7c4dbc", icon: <ProgressIcon /> },
  completed: { color: "success", hex: "#2e8b57", icon: <DoneIcon /> },
  cancelled: { color: "default", hex: "#9a8c94", icon: <CancelIcon /> },
  no_show: { color: "error", hex: "#c62f3b", icon: <NoShowIcon /> },
};

export function StatusChip({ status }: { status: Status }) {
  const t = useTranslations("status");
  return <Chip size="small" color={STATUS_STYLE[status].color} icon={STATUS_STYLE[status].icon} label={t(status)} />;
}

export function Loading({ error }: { error?: string }) {
  if (error) return <Alert severity="error">{error}</Alert>;
  return (
    <Stack spacing={1.5} sx={{ py: 2 }} role="status" aria-busy>
      {[96, 72, 72].map((h, i) => <Skeleton key={i} variant="rounded" height={h} animation="wave" sx={{ borderRadius: 4 }} />)}
    </Stack>
  );
}

export function EmptyState({ text, children }: { text: string; children?: React.ReactNode }) {
  return (
    <Stack spacing={1.5} sx={{ alignItems: "center", py: 5, textAlign: "center", ...rise() }}>
      <EmptyArt />
      <Typography color="text.secondary">{text}</Typography>
      {children}
    </Stack>
  );
}

export function PageTitle({ title, subtitle, eyebrow, icon, illustration, children, className }: { title: string; subtitle?: string; eyebrow?: string; icon?: React.ReactNode; illustration?: React.ReactNode; children?: React.ReactNode; className?: string }) {
  return (
    <Box className={className} sx={{ position: "relative", overflow: "hidden", display: "flex", flexDirection: { xs: "column", sm: "row" }, flexWrap: "wrap", gap: { xs: 1.5, sm: 2 }, alignItems: { xs: "stretch", sm: "center" }, justifyContent: "space-between", mb: 2.5, px: { xs: 2.5, sm: 3.5 }, py: { xs: 2.25, sm: 2.75 }, border: "1px solid rgba(139,34,82,.12)", borderRadius: 3, background: "linear-gradient(120deg,rgba(255,255,255,.92),rgba(248,232,238,.78) 58%,rgba(244,160,122,.24))", backdropFilter: "blur(18px)", boxShadow: "0 14px 36px rgba(65,1,49,.065)", minHeight: { sm: 126 }, ...rise() }}>
      <Box aria-hidden sx={{ position: "absolute", width: 260, height: 260, right: { xs: -100, sm: 120 }, top: -178, borderRadius: "50%", border: "1px solid rgba(139,34,82,.09)", pointerEvents: "none" }} />
      <Box sx={{ flex: 1, minWidth: 0, position: "relative" }}>
        {eyebrow && <Typography sx={{ fontSize: ".72rem", letterSpacing: ".16em", textTransform: "uppercase", fontWeight: 700, color: "primary.main", mb: .5 }}>{eyebrow}</Typography>}
        <Typography variant="h4" component="h1" sx={{ color: "#410131", fontSize: { xs: "1.5rem", sm: "2rem" }, lineHeight: 1.2 }}>{title}</Typography>
        {subtitle && <Typography color="text.secondary" sx={{ mt: .25 }}>{subtitle}</Typography>}
      </Box>
      {(children || icon || illustration) && <Stack direction="row" useFlexGap className="no-print" sx={{ position: "relative", flexWrap: "wrap", gap: 1, alignItems: "center", justifyContent: { xs: "flex-start", sm: "flex-end" }, pl: { sm: 1 } }}>
        {children}
        {illustration}
        {!illustration && icon && <Box sx={{ width: 52, height: 52, display: { xs: "none", sm: "grid" }, placeItems: "center", flex: "none", color: "primary.main", bgcolor: "rgba(139,34,82,.08)", borderRadius: 2, "& svg": { fontSize: 25 } }}>{icon}</Box>}
      </Stack>}
    </Box>
  );
}

export const Row = ({ label, value, strong }: { label: React.ReactNode; value: React.ReactNode; strong?: boolean }) => (
  <Stack direction="row" sx={{ justifyContent: "space-between", gap: 2, py: 0.4 }}>
    <Typography variant="body2" component="div" color={strong ? "text.primary" : "text.secondary"} sx={{ fontWeight: strong ? 700 : 400 }}>{label}</Typography>
    <Typography variant="body2" component="div" sx={{ fontWeight: strong ? 800 : 500, textAlign: "right" }}>{value}</Typography>
  </Stack>
);

/** A dialog whose primary action is async: shows progress, errors, and closes on success. */
export function FormDialog({ title, submitLabel, onClose, onSubmit, children, disabled, color }: {
  title: string; submitLabel?: string; onClose: () => void; onSubmit: () => Promise<unknown>;
  children: React.ReactNode; disabled?: boolean; color?: "primary" | "error";
}) {
  const t = useTranslations("common");
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <Dialog open onClose={busy ? undefined : onClose} scroll="paper">
      <Box
        component="form"
        sx={{ display: "contents" }}
        onSubmit={async (e: React.FormEvent) => {
          e.preventDefault();
          e.stopPropagation();
          setBusy(true);
          setError("");
          try {
            await onSubmit();
            toast(t("saved"));
            onClose();
          } catch (err) {
            setError((err as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <DialogTitle variant="h6">{title}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            {error && <Alert severity="error">{error}</Alert>}
            {children}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 2.5, py: 1.5 }}>
          <Button onClick={onClose} disabled={busy}>{t("close")}</Button>
          <Button type="submit" variant="contained" color={color} disabled={disabled} loading={busy}>{submitLabel ?? t("save")}</Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

/** Runs an action and toasts the outcome. */
export function useAction() {
  const t = useTranslations("common");
  const toast = useToast();
  return async (fn: () => Promise<unknown>, success?: string) => {
    try {
      await fn();
      toast(success ?? t("done"));
    } catch (err) {
      toast((err as Error).message, "error");
    }
  };
}
