import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { LuaFactory, type LuaEngine } from "wasmoon";
import { reserveBudget, type Evaluate } from "./ledger";
import { dailyLimit, reservation, usageCost } from "./cost";

// Execute the actual EVAL scripts. Only the single-threaded Redis command
// surface is simulated. Expiration and Upstash transport are not emulated.
let lua: LuaEngine;
beforeAll(async () => { lua = await new LuaFactory().createEngine(); });
afterAll(() => lua.global.close());
beforeEach(() => {
  vi.useFakeTimers({ now: Date.UTC(2026, 11, 18, 12) });
  lua.doStringSync(`
    db = {}
    redis = {}
    function redis.call(op, k, a, b, c, d)
      if op == 'INCR' then db[k] = (db[k] or 0) + 1 return db[k] end
      if op == 'EXPIRE' then return 1 end
      if op == 'GET' then return db[k] or false end
      if op == 'EXISTS' then return db[k] and 1 or 0 end
      if op == 'SET' then db[k] = a return 'OK' end
      if op == 'DEL' then db[k] = nil return 1 end
      local hash = db[k] or {}
      if op == 'HGET' then return hash[a] or false end
      if op == 'HEXISTS' then return hash[a] and 1 or 0 end
      if op == 'HDEL' then hash[a] = nil return 1 end
      if op == 'HSET' then
        db[k] = hash
        hash[a] = b
        if c then hash[c] = d end
        return 1
      end
      error(op)
    end
  `);
});
afterEach(() => vi.useRealTimers());

const list = (values: string[]) => "{" + values.map(v => JSON.stringify(v)).join(",") + "}";
const evaluate: Evaluate = async (script, keys, args) =>
  lua.doStringSync("KEYS=" + list(keys) + "\nARGV=" + list(args) + "\n" + script);

async function grant(bucket: string) {
  const result = await reserveBudget(evaluate, bucket);
  if (typeof result !== "function") throw Error(result);
  return result;
}

it("limits concurrent callers across IPs to funded holds even without any responses", async () => {
  expect(reservation).toBe(BigInt("264036000000"));
  expect(dailyLimit).toBe(BigInt("5000000000000"));
  const results = await Promise.all(Array.from({ length: 100 }, (_, i) => reserveBudget(evaluate, String(i))));
  expect(results.filter(r => typeof r === "function")).toHaveLength(18);
  expect(results.filter(r => r === "budget")).toHaveLength(82);
});

it("admits one simultaneous call per IP, releasing it after settlement", async () => {
  const results = await Promise.all([grant("a"), reserveBudget(evaluate, "a"), grant("b")]);
  expect(results[1]).toBe("limited");
  await results[0](BigInt(100));
  await grant("a");
});

it("blocks the sixth attempt in a rate window", async () => {
  for (let i = 0; i < 5; i++) await (await grant("ip"))(BigInt(1));
  expect(await reserveBudget(evaluate, "ip")).toBe("limited");
});

it("releases only the unused part once, admitting exactly $5 but no more", async () => {
  const settle = await grant("first");
  const remainder = dailyLimit % reservation;
  await expect(settle(reservation + BigInt(1))).rejects.toThrow();
  await settle(remainder);
  await expect(settle(BigInt(0))).rejects.toThrow();
  for (let i = 0; i < 18; i++) await grant(String(i));
  expect(await reserveBudget(evaluate, "last")).toBe("budget");
});

it("refuses a midnight dispatch and isolates late settlement from the next UTC day", async () => {
  const late = await grant("first");
  vi.setSystemTime(Date.UTC(2026, 11, 18, 23, 59, 55));
  expect(await reserveBudget(evaluate, "late")).toBe("unavailable");
  vi.setSystemTime(Date.UTC(2026, 11, 19));
  for (let i = 0; i < 18; i++) await grant(String(i));
  await late(BigInt(1));
  expect(await reserveBudget(evaluate, "last")).toBe("budget");
});

it("prices ordinary, cached, write and output tokens without overlap at both thresholds", () => {
  const bill = (n: number, writes?: number) => usageCost({
    input_tokens: n, output_tokens: 10, total_tokens: n + 10,
    input_tokens_details: { cached_tokens: 50, cache_write_tokens: writes },
  });
  expect(bill(272000, 20)).toBe(BigInt(271930 * 100000 + 50 * 10000 + 20 * 125000 + 10 * 500000));
  expect(bill(272001, 20)).toBe(BigInt(271931 * 200000 + 50 * 20000 + 20 * 250000 + 10 * 750000));
  expect(bill(100)).toBe(BigInt(50 * 10000 + 50 * 125000 + 10 * 500000));
  expect(bill(100, 51)).toBeNull();
});
