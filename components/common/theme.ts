import { alpha, createTheme } from "@mui/material";

export const BRAND_GRADIENT = "linear-gradient(135deg,#4a0d34 0%,#8b2252 45%,#c4506a 78%,#e8946f 100%)";
const BODY = '"Plus Jakarta Sans Variable", "Hind Siliguri", system-ui, sans-serif';
const DISPLAY = '"Playfair Display Variable", "Hind Siliguri", Georgia, serif';
const plum = "#8b2252";

export const theme = createTheme({
  palette: {
    primary: { main: plum, light: "#b44a76", dark: "#5b1140" },
    secondary: { main: "#b87a22", contrastText: "#fff" },
    success: { main: "#2e8b57" },
    background: { default: "#fdf8f6", paper: "#ffffff" },
    text: { primary: "#2a1622", secondary: "#735c68" },
    divider: alpha(plum, 0.12),
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: BODY,
    h1: { fontFamily: DISPLAY, fontWeight: 700 },
    h2: { fontFamily: DISPLAY, fontWeight: 700 },
    h3: { fontFamily: DISPLAY, fontWeight: 700 },
    h4: { fontFamily: DISPLAY, fontWeight: 700 },
    h5: { fontFamily: DISPLAY, fontWeight: 700 },
    h6: { fontFamily: DISPLAY, fontWeight: 700 },
    button: { textTransform: "none", fontWeight: 700 },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 999, paddingInline: 18, transition: "transform .18s, box-shadow .18s, background .18s", "&:active": { transform: "scale(.97)" } },
        contained: ({ ownerState }) =>
          ownerState.color === "primary" && !ownerState.disabled
            ? { background: "linear-gradient(135deg,#6d1747,#a8325f 60%,#cb5f6c)", "&:hover": { boxShadow: `0 8px 20px ${alpha(plum, 0.35)}`, transform: "translateY(-1px)" } }
            : {},
      },
    },
    MuiCard: {
      defaultProps: { variant: "outlined" },
      styleOverrides: { root: { borderRadius: 18, boxShadow: `0 2px 14px ${alpha("#5b1140", 0.05)}` } },
    },
    MuiTextField: { defaultProps: { size: "small", fullWidth: true } },
    MuiOutlinedInput: { styleOverrides: { root: { backgroundColor: "#fff" } } },
    MuiDialog: { defaultProps: { fullWidth: true, maxWidth: "sm" }, styleOverrides: { paper: { borderRadius: 20, margin: 12 } } },
    MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
    MuiTab: { styleOverrides: { root: { textTransform: "none", fontWeight: 700 } } },
  },
});

/** Staggered entrance: sx={rise(index)} */
export const rise = (i = 0) => ({ animation: "rise .5s cubic-bezier(.2,.7,.3,1) both", animationDelay: `${Math.min(i, 12) * 55}ms` });

export const hoverLift = {
  transition: "transform .2s, box-shadow .2s, border-color .2s",
  "&:hover": { transform: "translateY(-3px)", boxShadow: `0 12px 28px ${alpha("#5b1140", 0.12)}`, borderColor: alpha(plum, 0.4) },
};

export const globalStyles = {
  "@keyframes rise": { from: { opacity: 0, transform: "translateY(14px)" }, to: { opacity: 1, transform: "none" } },
  "@keyframes float": { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-10px)" } },
  "@keyframes twinkle": { "0%,100%": { opacity: 0.3, transform: "scale(.7)" }, "50%": { opacity: 1, transform: "scale(1.1)" } },
  "@keyframes pop": { from: { transform: "scale(0)" }, "70%": { transform: "scale(1.12)" }, to: { transform: "scale(1)" } },
  "@keyframes draw": { from: { strokeDashoffset: 80 }, to: { strokeDashoffset: 0 } },
  "@keyframes pulse": { "0%,100%": { transform: "scale(.85)" }, "50%": { transform: "scale(1)" } },
  "@keyframes drift": { "0%,100%": { transform: "translate(0,0) scale(1)" }, "50%": { transform: "translate(30px,-20px) scale(1.12)" } },
  ".float": { animation: "float 5s ease-in-out infinite" },
  ".twinkle": { animation: "twinkle 2.4s ease-in-out infinite", transformBox: "fill-box" as const, transformOrigin: "center" },
  ".pop": { animation: "pop .55s ease-out both", transformBox: "fill-box" as const, transformOrigin: "center" },
  ".draw": { strokeDasharray: 80, animation: "draw .7s .35s ease-out both" },
  ".pulse": { animation: "pulse 2.2s ease-in-out infinite", transformBox: "fill-box" as const, transformOrigin: "center" },
  "@media (prefers-reduced-motion: reduce)": { "*, *::before, *::after": { animation: "none !important", transition: "none !important", scrollBehavior: "auto !important" } },
  "@media print": {
    ".no-print": { display: "none !important" },
    body: { background: "#fff !important" },
    "*": { animation: "none !important" },
  },
};
