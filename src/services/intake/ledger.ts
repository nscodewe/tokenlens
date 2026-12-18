import { randomUUID } from "node:crypto";
import { dailyLimit, reservation } from "./cost";

export type Evaluate = (script: string, keys: string[], args: string[]) => Promise<unknown>;

// Same hash tag for all keys. EVAL serializes the checks and writes on the
// primary. Store the hold and total together, so they expire as one unit.
const reserve = `
local count = redis.call('INCR', KEYS[1])
if count == 1 then redis.call('EXPIRE', KEYS[1], 60) end
if count > 5 or redis.call('EXISTS', KEYS[2]) == 1 then return 'limited' end
local used = tonumber(redis.call('HGET', KEYS[3], 'used') or '0')
local amount = tonumber(ARGV[2])
if used + amount > tonumber(ARGV[3]) then return 'budget' end
if redis.call('HEXISTS', KEYS[3], ARGV[1]) == 1 then return 'unavailable' end
redis.call('HSET', KEYS[3], 'used', string.format('%.0f', used + amount), ARGV[1], ARGV[2])
redis.call('EXPIRE', KEYS[3], 172800)
redis.call('SET', KEYS[2], ARGV[1], 'EX', 25)
return 'reserved'`;

const settle = `
local held = tonumber(redis.call('HGET', KEYS[2], ARGV[1]))
local actual = tonumber(ARGV[2])
if not held or actual < 0 or actual > held then return 'invalid' end
local used = tonumber(redis.call('HGET', KEYS[2], 'used'))
if not used or used < held then return 'invalid' end
redis.call('HDEL', KEYS[2], ARGV[1])
redis.call('HSET', KEYS[2], 'used', string.format('%.0f', used - held + actual))
if redis.call('GET', KEYS[1]) == ARGV[1] then redis.call('DEL', KEYS[1]) end
return 'settled'`;

const dayMs = 86_400_000;
const day = () => Math.floor(Date.now() / dayMs);

export async function reserveBudget(evaluate: Evaluate, ipKey: string) {
  const today = day();
  if ((today + 1) * dayMs - Date.now() < 30_000) return "unavailable";
  const id = randomUUID();
  const busy = "{intake}:busy:" + ipKey;
  const ledger = "{intake}:usd:" + today;
  const result = await evaluate(reserve, ["{intake}:rate:" + ipKey, busy, ledger],
    [id, String(reservation), String(dailyLimit)]);
  if (result === "limited" || result === "budget") return result;
  // Do not dispatch a stale grant or start close to the UTC rollover.
  if (result !== "reserved" || day() !== today || (today + 1) * dayMs - Date.now() < 30_000) {
    return "unavailable";
  }
  return async (cost: bigint) => {
    if (await evaluate(settle, [busy, ledger], [id, String(cost)]) !== "settled") {
      throw new Error("Unconfirmed settlement");
    }
  };
}
