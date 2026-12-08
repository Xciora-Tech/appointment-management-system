/** On a long-running server, deliver due notifications every 30s. Serverless hosts use /api/cron/tick. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.VERCEL) return;
  const g = globalThis as unknown as { _ticker?: NodeJS.Timeout };
  g._ticker ??= setInterval(async () => {
    try {
      const { processQueue } = await import("@/lib/server/notifications");
      await processQueue();
    } catch (err) {
      console.error("[ticker]", err);
    }
  }, 30_000);
}
