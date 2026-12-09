"use client";
import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Box, Button, Stack } from "@mui/material";
import UploadIcon from "@mui/icons-material/CloudUpload";
import { PersonAvatar } from "@/components/art/Illustrations";
import { LogoMark } from "@/components/art/Logo";
import { useAction } from "@/components/common/ui";
import { cdn, type UploadKind } from "@/lib/cloudinary";
import { useSend } from "@/redux/hooks";

const LIMITS: Record<UploadKind, { max: number; type: "image/png" | "image/jpeg" }> = {
  logo: { max: 512, type: "image/png" },
  cover: { max: 1600, type: "image/jpeg" },
  stylist: { max: 800, type: "image/jpeg" },
  avatar: { max: 800, type: "image/jpeg" },
};

/** Shrinks the picture in the browser first, so phone photos don't take long to upload. */
async function shrink(file: File, max: number, type: string) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not read that image"))), type, 0.86));
}

interface Signed { cloudName: string; apiKey: string; timestamp: number; folder: string; signature: string }

/**
 * Picks a picture and uploads it straight to Cloudinary with a one-time signature from our server.
 * `onChange` receives the Cloudinary URL (or "" when removed); saving it is up to the form.
 */
export function ImageUpload({ kind, value, onChange, name = "", shape = "circle", size = 72 }: {
  kind: UploadKind; value: string; onChange: (url: string) => void; name?: string; shape?: "circle" | "square" | "wide"; size?: number;
}) {
  const t = useTranslations("common");
  const [send] = useSend();
  const act = useAction();
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const pick = (file: File) =>
    act(async () => {
      setBusy(true);
      try {
        const { max, type } = LIMITS[kind];
        const [blob, signed] = await Promise.all([shrink(file, max, type), send<Signed>("admin/upload", { kind })]);
        const form = new FormData();
        form.append("file", blob);
        form.append("api_key", signed.apiKey);
        form.append("timestamp", String(signed.timestamp));
        form.append("folder", signed.folder);
        form.append("signature", signed.signature);
        const res = await fetch(`https://api.cloudinary.com/v1_1/${signed.cloudName}/image/upload`, { method: "POST", body: form });
        const body = (await res.json()) as { secure_url?: string; error?: { message: string } };
        if (!res.ok || !body.secure_url) throw new Error(body.error?.message ?? t("genericError"));
        onChange(body.secure_url);
      } finally {
        setBusy(false);
        if (input.current) input.current.value = "";
      }
    }, t("photoReady"));

  const width = shape === "wide" ? "100%" : size;
  return (
    <Stack direction={shape === "wide" ? "column" : "row"} sx={{ gap: 1.5, alignItems: shape === "wide" ? "stretch" : "center" }}>
      {shape === "circle" ? (
        <PersonAvatar name={name || "?"} src={value} size={size} />
      ) : value ? (
        <Box component="img" src={cdn(value, shape === "wide" ? { w: 600 } : { w: size, h: size })} alt="" sx={{ width, height: shape === "wide" ? 160 : size, objectFit: "cover", borderRadius: shape === "wide" ? 4 : 3 }} />
      ) : shape === "square" ? (
        <LogoMark size={size} />
      ) : (
        <Box sx={{ height: 100, borderRadius: 4, border: "2px dashed", borderColor: "divider", display: "grid", placeItems: "center", color: "text.secondary" }}><UploadIcon /></Box>
      )}
      <Stack direction="row" useFlexGap sx={{ gap: 1, flexWrap: "wrap" }}>
        <Button variant="outlined" component="label" loading={busy} startIcon={<UploadIcon />}>
          {value ? t("changePhoto") : t("uploadPhoto")}
          <input ref={input} hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => { const f = e.target.files?.[0]; if (f) void pick(f); }} />
        </Button>
        {value && <Button color="error" onClick={() => onChange("")}>{t("remove")}</Button>}
      </Stack>
    </Stack>
  );
}
