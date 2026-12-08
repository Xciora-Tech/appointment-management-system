import { configureStore, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { createApi, fetchBaseQuery, type BaseQueryFn, type FetchArgs, type FetchBaseQueryError } from "@reduxjs/toolkit/query/react";

export type Audience = "customer" | "admin";
/** undefined = not checked yet, null = signed out. Access tokens live in memory only. */
type AuthState = Record<Audience, string | null | undefined>;

const auth = createSlice({
  name: "auth",
  initialState: { customer: undefined, admin: undefined } as AuthState,
  reducers: {
    setToken: (state, { payload }: PayloadAction<{ audience: Audience; token: string | null }>) => {
      state[payload.audience] = payload.token;
    },
  },
});
export const { setToken } = auth.actions;

const audienceOf = (url: string): Audience => (url.startsWith("admin/") ? "admin" : "customer");

const inflight: Partial<Record<Audience, Promise<string | null>>> = {};
type Dispatch = (action: ReturnType<typeof setToken>) => unknown;

/** One shared refresh per audience: parallel refreshes would trip reuse detection. */
export function refreshSession(audience: Audience, dispatch: Dispatch) {
  return (inflight[audience] ??= (async () => {
    let token: string | null = null;
    try {
      if (document.cookie.split("; ").includes(`sb_${audience}_auth=1`)) {
        const res = await fetch(`/api/auth/${audience}/refresh`, { method: "POST" });
        if (res.ok) token = ((await res.json()) as { accessToken: string }).accessToken;
      }
    } catch {
      /* offline: treated as signed out until the next attempt */
    }
    dispatch(setToken({ audience, token }));
    return token;
  })().finally(() => delete inflight[audience]));
}

const raw = fetchBaseQuery({ baseUrl: "/api/" });

const baseQuery: BaseQueryFn<FetchArgs, unknown, FetchBaseQueryError> = async (args, api, extra) => {
  const audience = audienceOf(args.url);
  const isPublic = args.url.startsWith("public") || args.url.startsWith("manage/") || args.url.startsWith("auth/");
  let token = (api.getState() as { auth: AuthState }).auth[audience];
  if (token === undefined && !isPublic) token = await refreshSession(audience, api.dispatch);
  const send = (t: string | null | undefined) =>
    raw({ ...args, headers: t && !isPublic ? { authorization: `Bearer ${t}` } : undefined }, api, extra);
  let result = await send(token);
  if (result.error?.status === 401 && token && !isPublic) {
    const fresh = await refreshSession(audience, api.dispatch);
    if (fresh) result = await send(fresh);
  }
  return result;
};

export const api = createApi({
  reducerPath: "api",
  baseQuery,
  tagTypes: ["Data"],
  endpoints: (build) => ({
    get: build.query<unknown, string>({ query: (url) => ({ url }), providesTags: ["Data"] }),
    send: build.mutation<unknown, { url: string; method?: "POST" | "PUT" | "PATCH" | "DELETE"; body?: unknown }>({
      query: ({ url, method = "POST", body }) => ({ url, method, body }),
      // Everything on screen may depend on a change; refetching what's mounted is cheap here.
      invalidatesTags: (_r, error, arg) => (arg.url.startsWith("auth/") && error ? [] : ["Data"]),
    }),
  }),
});

export const makeStore = () =>
  configureStore({
    reducer: { auth: auth.reducer, [api.reducerPath]: api.reducer },
    middleware: (m) => m().concat(api.middleware),
  });
export type Store = ReturnType<typeof makeStore>;
export type RootState = ReturnType<Store["getState"]>;
