import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { handleIntake } from "./handler";
import { configSchema, ipBucket } from "./upstash";
import { instructions, outputSchema } from "./prompt";

const environment = {
  OPENAI_API_KEY: "mock",
  UPSTASH_REDIS_REST_URL: "https://example.upstash.io",
  UPSTASH_REDIS_REST_TOKEN: "mock",
  VERCEL: "1",
};
const data = { lines: [{
  provider: "openai", modelId: "gpt-6-luna", name: "", monthlyRequests: 40000,
  avgInputTokens: 1200, avgOutputTokens: 80, quality: "balanced", task: "chat",
  repeatedPrefixPercent: 0, batchEligiblePercent: 0, inferred: ["quality"],
}] };
const usage = { input_tokens: 1000, output_tokens: 100, total_tokens: 1100,
  input_tokens_details: { cached_tokens: 0, cache_write_tokens: 0 } };
const reply = {
  status: "completed", usage,
  output: [{ type: "message", role: "assistant", content: [{ type: "output_text", text: JSON.stringify(data) }] }],
};
const network = vi.fn<typeof fetch>();
const body = JSON.stringify({ description: "40k support chats per month" });
function post(payload = body, config: unknown = environment) {
  return handleIntake(new Request("https://example.org/api/intake", {
    method: "POST", body: payload, headers: { "Content-Type": "application/json" },
  }), config);
}
function reserve() {
  return network.mockResolvedValueOnce(Response.json({ result: "reserved" }));
}
beforeEach(() => {
  vi.useFakeTimers({ now: Date.UTC(2026, 11, 18, 12) });
  vi.stubGlobal("fetch", network.mockReset());
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("reserves first, sends one bounded structured request and settles the exact reported usage", async () => {
  reserve().mockResolvedValueOnce(Response.json(reply)).mockResolvedValueOnce(Response.json({ result: "settled" }));
  const response = await post();
  expect(await response.json()).toEqual(data);
  expect(response.headers.get("cache-control")).toBe("no-store");
  const [start, provider, finish] = network.mock.calls;
  expect(start[0]).toBe(environment.UPSTASH_REDIS_REST_URL);
  expect(JSON.parse(String(start[1]?.body))[0]).toBe("EVAL");
  expect(provider[0]).toBe("https://api.openai.com/v1/responses");
  expect(JSON.parse(String(provider[1]?.body))).toMatchObject({
    model: "gpt-6-luna", input: JSON.parse(body).description, store: false,
    max_output_tokens: 2048, text: { format: { type: "json_schema", strict: true } },
  });
  expect(JSON.parse(String(finish[1]?.body)).at(-1)).toBe("150000000");
  expect(network).toHaveBeenCalledTimes(3);
});

it("rejects malformed, extra, empty, oversized and chunked oversized inputs before any network call", async () => {
  for (const value of ["{", '{"description":" "}', '{"description":"hi","model":"x"}',
    JSON.stringify({ description: "a".repeat(2001) }), body + " ".repeat(13000)]) {
    expect((await post(value)).status).toBe(400);
  }
  expect(network).not.toHaveBeenCalled();
});

it("fails closed without credentials, including missing Redis configuration", async () => {
  for (const env of [{}, { OPENAI_API_KEY: "mock" }, { ...environment, OPENAI_API_KEY: "" }]) {
    expect((await post(body, env)).status).toBe(503);
  }
  expect(network).not.toHaveBeenCalled();
});

it.each(["limited", "budget", "unknown"])("does not call OpenAI after %s", async result => {
  network.mockResolvedValueOnce(Response.json({ result }));
  expect((await post()).status).toBe(result === "unknown" ? 503 : 429);
  expect(network).toHaveBeenCalledTimes(1);
});

it("fails closed on Upstash errors and hides internal details", async () => {
  network.mockRejectedValueOnce(Error("private details"));
  expect(await (await post()).json()).toEqual({ error: "unavailable" });
  expect(network).toHaveBeenCalledTimes(1);
});

it.each([
  { ...reply, status: "incomplete" },
  { ...reply, output: [{ type: "message", role: "assistant", content: [{ type: "refusal" }] }] },
  { ...reply, output: [{ type: "message", role: "assistant", content: [{ type: "output_text", text: "{" }] }] },
])("settles billed invalid output before returning manual fallback %#", async invalid => {
  reserve().mockResolvedValueOnce(Response.json(invalid)).mockResolvedValueOnce(Response.json({ result: "settled" }));
  expect(await (await post()).json()).toEqual({ error: "failed" });
  expect(network).toHaveBeenCalledTimes(3);
});

it("retains the hold on missing or inconsistent usage, HTTP failure and network error", async () => {
  for (const response of [Response.json({}), Response.json({ ...reply, usage: { ...usage, total_tokens: 0 } }),
    new Response(null, { status: 429 }), null]) {
    network.mockClear();
    reserve();
    if (response) network.mockResolvedValueOnce(response);
    else network.mockRejectedValueOnce(Error("network"));
    expect((await post()).status).toBe(502);
    expect(network).toHaveBeenCalledTimes(2);
  }
});

it("aborts a slow provider without a retry or refund", async () => {
  const controller = new AbortController();
  const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValue(controller.signal);
  try {
    reserve().mockImplementationOnce(async (_, init) => {
      controller.abort();
      init?.signal?.throwIfAborted();
      throw Error("Missing abort signal");
    });
    expect((await post()).status).toBe(504);
    expect(timeout).toHaveBeenCalledWith(15000);
    expect(network).toHaveBeenCalledTimes(2);
  } finally {
    timeout.mockRestore();
  }
});

it("returns manual fallback if settlement cannot be confirmed", async () => {
  reserve().mockResolvedValueOnce(Response.json(reply)).mockRejectedValueOnce(Error("lost response"));
  expect((await post()).status).toBe(503);
  expect(network).toHaveBeenCalledTimes(3);
});

it("uses only the trusted Vercel address and shares a fallback bucket elsewhere", () => {
  const config = configSchema.parse(environment);
  const address = new Headers({ "x-vercel-forwarded-for": "192.0.2.1" });
  const spoof = new Headers({ "x-forwarded-for": "192.0.2.2" });
  expect(ipBucket(address, config)).not.toBe(ipBucket(spoof, config));
  expect(ipBucket(address, { ...config, VERCEL: undefined })).toBe(ipBucket(spoof, config));
  expect(ipBucket(address, config)).not.toContain("192.0.2.1");
});

it("keeps the documented prompt and JSON schema synchronized", () => {
  const doc = readFileSync("PROMPTS.md", "utf8").replaceAll("\r\n", "\n");
  expect(doc).toContain(instructions);
  expect(doc).toContain(JSON.stringify(outputSchema, null, 2));
});
