/** Starts the dev server on the throwaway `<db>_e2e` database that `pnpm test:e2e` drops (port 3100, own .next dir). */
import { spawn } from "node:child_process";
import { e2eUri } from "../lib/mongo-uri.ts";

const { MONGODB_URI } = process.env;
if (!MONGODB_URI) throw new Error("MONGODB_URI is required");

const child = spawn("pnpm", ["dev", "-p", "3100"], {
  stdio: "inherit",
  env: { ...process.env, MONGODB_URI: e2eUri(MONGODB_URI), NEXT_DIST_DIR: process.env.NEXT_DIST_DIR ?? ".next-e2e" },
});
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => child.kill(signal));
child.on("exit", (code) => process.exit(code ?? 0));
