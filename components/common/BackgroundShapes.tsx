import { Box } from "@mui/material";

export function BackgroundShapes({ zIndex = -1 }: { zIndex?: number }) {
  return (
    <Box aria-hidden sx={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none", zIndex }}>
      <Box sx={{ position: "absolute", width: { xs: 180, md: 280 }, height: { xs: 180, md: 280 }, borderRadius: "48% 52% 62% 38% / 42% 43% 57% 58%", bgcolor: "rgba(230,203,211,.28)", filter: "blur(2px)", top: { xs: 160, md: 190 }, left: { xs: -125, md: -190 } }} />
      <Box sx={{ position: "absolute", width: { xs: 210, md: 330 }, height: { xs: 210, md: 330 }, borderRadius: "57% 43% 38% 62% / 52% 58% 42% 48%", bgcolor: "rgba(244,160,122,.16)", filter: "blur(3px)", top: { xs: "48%", md: "42%" }, right: { xs: -155, md: -230 } }} />
    </Box>
  );
}
