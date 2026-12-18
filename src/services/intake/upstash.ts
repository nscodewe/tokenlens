import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { z } from "zod";
import type { Evaluate } from "./ledger";

export const redisConfig = z.object({
  UPSTASH_REDIS_REST_URL: z.url({ protocol: /^https$/, hostname: /^[a-z0-9-]+\.upstash\.io$/ }),
  UPSTASH_REDIS_REST_TOKEN: z.string().trim().min(1),
  VERCEL: z.string().optional(),
});
export const configSchema = redisConfig.extend({ OPENAI_API_KEY: z.string().trim().min(1) });
export type Config = z.infer<typeof redisConfig>;

export function ipBucket(headers: Headers, config: Config) {
  // Only Vercel's edge may supply an address. Untrusted hosts share a
  // single restrictive bucket instead of trusting visitor-supplied headers.
  const ip = config.VERCEL === "1" && headers.get("x-vercel-forwarded-for");
  const address = ip && isIP(ip) ? ip : "shared";
  return createHmac("sha256", config.UPSTASH_REDIS_REST_TOKEN).update(address).digest("hex");
}

export function upstash(config: Config): Evaluate {
  return async (lua, keys, args) => {
    const response = await fetch(config.UPSTASH_REDIS_REST_URL, {
      method: "POST", cache: "no-store", redirect: "error",
      headers: {
        Authorization: "Bearer " + config.UPSTASH_REDIS_REST_TOKEN,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(["EVAL", lua, keys.length, ...keys, ...args]),
      signal: AbortSignal.timeout(2500),
    });
    if (!response.ok) throw new Error("Redis unavailable");
    return z.strictObject({ result: z.string() }).parse(await response.json()).result;
  };
}
