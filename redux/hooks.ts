"use client";
import { useCallback, useEffect } from "react";
import { useTranslations } from "next-intl";
import { useDispatch, useSelector } from "react-redux";
import { api, refreshSession, setToken, type Audience, type RootState, type Store } from "@/redux/store";

/** The server localises its own messages; the fallback covers network failures. */
function errorMessage(error: unknown, fallback: string) {
  const data = (error as { data?: { error?: { message?: string } } } | undefined)?.data;
  return data?.error?.message ?? fallback;
}

export function useGet<T>(url: string | null, options?: { pollingInterval?: number }) {
  const t = useTranslations("common");
  const q = api.useGetQuery(url ?? "", { skip: url === null, refetchOnMountOrArgChange: true, ...options });
  return { data: q.currentData as T | undefined, error: q.error ? errorMessage(q.error, t("genericError")) : "", loading: q.isFetching, refetch: q.refetch };
}

export function useSend() {
  const t = useTranslations("common");
  const [trigger, state] = api.useSendMutation();
  const send = useCallback(
    async <T = unknown>(url: string, body?: unknown, method?: "POST" | "PUT" | "PATCH" | "DELETE"): Promise<T> => {
      const res = await trigger({ url, body, method });
      if ("error" in res) throw new Error(errorMessage(res.error, t("genericError")));
      return res.data as T;
    },
    [trigger, t],
  );
  return [send, state.isLoading] as const;
}

export function useSession(audience: Audience) {
  const token = useSelector((s: RootState) => s.auth[audience]);
  const dispatch = useDispatch<Store["dispatch"]>();
  useEffect(() => {
    if (token === undefined) void refreshSession(audience, dispatch);
  }, [audience, token, dispatch]);
  // Don't reset the cache here: it would unmount the booking flow mid-way. Sign-out clears it.
  const signIn = (accessToken: string) => void dispatch(setToken({ audience, token: accessToken }));
  const signOut = async () => {
    await fetch(`/api/auth/${audience}/logout`, { method: "POST" });
    dispatch(setToken({ audience, token: null }));
    dispatch(api.util.resetApiState());
  };
  return { ready: token !== undefined, signedIn: !!token, signIn, signOut };
}
