"use client";
import { Box, Button, Typography } from "@mui/material";
import { useTranslations } from "next-intl";
import { EmptyState, Loading } from "@/components/common/ui";
import { useFormat } from "@/components/common/i18n";
import { rise } from "@/components/common/theme";
import { addDays, toLocal, weekday } from "@/lib/time";
import { useGet } from "@/redux/hooks";

export function DayStrip({ value, onChange, days, closed }: { value: string; onChange: (d: string) => void; days: number; closed?: (d: string) => boolean }) {
  const f = useFormat();
  const today = toLocal(new Date()).date;
  return (
    <Box sx={{ display: "flex", gap: 1, overflowX: "auto", py: 0.5, scrollSnapType: "x proximity", scrollbarWidth: "thin" }}>
      {Array.from({ length: days + 1 }, (_, i) => addDays(today, i)).map((d) => (
        <Button key={d} variant={d === value ? "contained" : "outlined"} disabled={closed?.(d)} onClick={() => onChange(d)}
          sx={{ minWidth: 66, flexShrink: 0, flexDirection: "column", borderRadius: 4, py: 1, scrollSnapAlign: "start", lineHeight: 1.2 }}>
          <Typography variant="caption">{f.weekday(weekday(d))}</Typography>
          <Typography variant="h6" component="span" sx={{ lineHeight: 1.2 }}>{f.day(d, { day: "numeric" })}</Typography>
          <Typography variant="caption">{f.day(d, { month: "short" })}</Typography>
        </Button>
      ))}
    </Box>
  );
}

/** Times from an availability endpoint; refreshes every 20s so taken slots disappear. */
export function SlotGrid({ url, selected, onPick }: { url: string; selected: number | null; onPick: (m: number) => void }) {
  const t = useTranslations("common");
  const f = useFormat();
  const { data, error } = useGet<{ slots: number[] }>(url, { pollingInterval: 20_000 });
  if (!data) return <Loading error={error} />;
  if (!data.slots.length) return <EmptyState text={t("noFreeTimes")} />;
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(96px, 1fr))", gap: 1 }}>
      {data.slots.map((m, i) => (
        <Button key={m} variant={m === selected ? "contained" : "outlined"} onClick={() => onPick(m)} sx={rise(i / 3)}>{f.minutes(m)}</Button>
      ))}
    </Box>
  );
}
