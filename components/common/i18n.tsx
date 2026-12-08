"use client";
import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Button, Menu, MenuItem } from "@mui/material";
import TranslateIcon from "@mui/icons-material/Translate";
import { useState } from "react";
import { LOCALE_COOKIE, LOCALE_NAMES, LOCALES, type Locale } from "@/i18n/config";
import { makeFormat } from "@/lib/format";

export function useFormat() {
  const locale = useLocale();
  return useMemo(() => makeFormat(locale), [locale]);
}

/** Picks the Bangla variant of salon-entered content when there is one. */
export function useLocalized() {
  const locale = useLocale();
  return (en: string, bn?: string) => (locale === "bn" && bn ? bn : en);
}

export function useSetLocale() {
  const router = useRouter();
  return (locale: Locale) => {
    document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
    // Re-renders server output in the new language; client state (e.g. a held slot) survives.
    router.refresh();
  };
}

export function LanguageSwitcher({ color = "inherit" }: { color?: "inherit" | "primary" }) {
  const locale = useLocale() as Locale;
  const t = useTranslations("common");
  const setLocale = useSetLocale();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  return (
    <>
      <Button size="small" color={color} aria-label={t("language")} onClick={(e) => setAnchor(e.currentTarget)} startIcon={<TranslateIcon />} sx={{ minWidth: 0, px: 1, flexShrink: 0 }}>
        {locale === "bn" ? "বাং" : "EN"}
      </Button>
      <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}>
        {LOCALES.map((l) => (
          <MenuItem key={l} lang={l} selected={l === locale} onClick={() => { setAnchor(null); setLocale(l); }}>{LOCALE_NAMES[l]}</MenuItem>
        ))}
      </Menu>
    </>
  );
}
