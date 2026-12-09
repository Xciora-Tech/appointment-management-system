"use client";
import { useTranslations } from "next-intl";
import { Box, Button, Typography } from "@mui/material";
import PrintIcon from "@mui/icons-material/PictureAsPdf";
import { Brand } from "@/components/art/Logo";
import { useFormat } from "@/components/common/i18n";
import { useGet } from "@/redux/hooks";
import type { PublicData } from "@/types";

/**
 * Opens the browser's print dialog, where "Save as PDF" is a destination. That keeps Bangla text
 * and the salon's fonts intact, which a generated PDF would not. The page title becomes the file name.
 */
export function PrintButton({ title, variant = "outlined" }: { title?: string; variant?: "outlined" | "contained" }) {
  const t = useTranslations("common");
  return (
    <Button variant={variant} startIcon={<PrintIcon />} onClick={() => {
      const previous = document.title;
      if (title) document.title = title;
      window.print();
      document.title = previous;
    }}>
      {t("printPdf")}
    </Button>
  );
}

/** Letterhead that only appears on paper: salon details and when it was printed. The page title follows it. */
export function PrintHeader({ subtitle }: { subtitle?: string }) {
  const t = useTranslations("common");
  const f = useFormat();
  const { data } = useGet<PublicData>("public");
  return (
    <Box className="print-only" sx={{ mb: 2, pb: 1.5, borderBottom: "2px solid #8b2252" }}>
      <Brand name={data?.business.name} logo={data?.business.logo} size={44} subtitle={[data?.business.address, data?.business.phone].filter(Boolean).join(" · ")} />
      <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: "block" }}>{[subtitle, t("printedOn", { date: f.dateTime(new Date().toISOString()) })].filter(Boolean).join(" · ")}</Typography>
    </Box>
  );
}
