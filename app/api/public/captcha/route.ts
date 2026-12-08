import { handler } from "@/lib/server/http";
import { newChallenge } from "@/lib/server/captcha";

export const GET = handler(async () => newChallenge());
