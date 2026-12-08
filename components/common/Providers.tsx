"use client";
import { createContext, useCallback, useContext, useState } from "react";
import { Provider } from "react-redux";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import { Alert, CssBaseline, GlobalStyles, Snackbar, ThemeProvider } from "@mui/material";
import { globalStyles, theme } from "@/components/common/theme";
import { makeStore } from "@/redux/store";

type Toast = { message: string; severity: "success" | "error" };
const ToastContext = createContext<(message: string, severity?: Toast["severity"]) => void>(() => {});
export const useToast = () => useContext(ToastContext);

export function Providers({ children }: { children: React.ReactNode }) {
  const [store] = useState(makeStore);
  const [toast, setToast] = useState<Toast | null>(null);
  const show = useCallback((message: string, severity: Toast["severity"] = "success") => setToast({ message, severity }), []);
  return (
    <Provider store={store}>
      <AppRouterCacheProvider>
        <ThemeProvider theme={theme}>
          <CssBaseline />
          <GlobalStyles styles={globalStyles} />
          <ToastContext.Provider value={show}>{children}</ToastContext.Provider>
          <Snackbar open={!!toast} autoHideDuration={5000} onClose={() => setToast(null)} anchorOrigin={{ vertical: "top", horizontal: "center" }}>
            <Alert severity={toast?.severity ?? "success"} variant="filled" onClose={() => setToast(null)}>
              {toast?.message}
            </Alert>
          </Snackbar>
        </ThemeProvider>
      </AppRouterCacheProvider>
    </Provider>
  );
}
