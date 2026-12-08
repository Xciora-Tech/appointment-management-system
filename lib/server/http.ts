import "server-only";
import { unstable_rethrow } from "next/navigation";
import { NextResponse, type NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { ZodError, type ZodType } from "zod";
import { getEnv } from "@/env";
import { localizeError } from "@/lib/server/errors-bn";

export class ApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
export const badRequest = (message: string) => new ApiError(400, "bad_request", message);
export const unauthorized = (message = "Sign in required") => new ApiError(401, "unauthenticated", message);
export const forbidden = (message = "You don't have permission to do that") => new ApiError(403, "forbidden", message);
export const notFound = (message = "Not found") => new ApiError(404, "not_found", message);
export const conflict = (message: string, code = "conflict") => new ApiError(409, code, message);

export function json<T>(data: T, init?: ResponseInit) {
  const res = NextResponse.json(data, init);
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}

export const clientIp = (req: NextRequest) =>
  req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";

export function oid(value: string): ObjectId {
  if (!/^[a-f\d]{24}$/i.test(value)) throw notFound();
  return new ObjectId(value);
}

/** CSRF defence: unsafe requests must come from this origin. */
function assertSameOrigin(req: NextRequest) {
  if (req.method === "GET" || req.method === "HEAD") return;
  const origin = req.headers.get("origin");
  const site = req.headers.get("sec-fetch-site");
  const ok = origin
    ? origin === new URL(getEnv().APP_URL).origin || origin === req.nextUrl.origin
    : !site || site === "same-origin" || site === "none";
  if (!ok) throw forbidden("Cross-origin request blocked");
}

export async function parseBody<T>(req: NextRequest, schema: ZodType<T>): Promise<T> {
  if (!req.headers.get("content-type")?.includes("application/json")) throw badRequest("Expected JSON");
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw badRequest("Malformed JSON");
  }
  return schema.parse(body);
}

type Params = Record<string, string>;

export function handler(fn: (req: NextRequest, params: Params) => Promise<unknown>) {
  return async (req: NextRequest, ctx: { params: Promise<Params> }): Promise<Response> => {
    try {
      assertSameOrigin(req);
      const out = await fn(req, await ctx.params);
      return out instanceof Response ? out : json(out ?? { ok: true });
    } catch (err) {
      unstable_rethrow(err);
      const e =
        err instanceof ApiError ? err
        : err instanceof ZodError ? badRequest(`${err.issues[0]?.path.join(".") || "input"}: ${err.issues[0]?.message}`)
        : null;
      if (!e) console.error(`[api] ${req.method} ${req.nextUrl.pathname}`, err);
      return json(
        { error: { code: e?.code ?? "internal_error", message: localizeError(e?.message ?? "Something went wrong", req.cookies.get("NEXT_LOCALE")?.value) } },
        { status: e?.status ?? 500 },
      );
    }
  };
}
