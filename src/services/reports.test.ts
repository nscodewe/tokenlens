import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { newDraft, validateDraft } from "../lib/analyzer/draft";
import { analyze } from "../lib/analyzer/report";
import { publicSnapshot, saveRequest } from "../schemas/report";
import { loadReport, saveReport, verifyReport } from "./reports";

const id = "12345678-abcd-4def-8000-123456789abc";
const draft = newDraft(true);
const valid = validateDraft(draft).valid!;
const body = { ...valid, lead: { email: "user@example.com", company: "Private company", role: "CTO", followUp: true } };
const env = {
  SUPABASE_URL: "https://example.supabase.co", SUPABASE_SECRET_KEY: "mock",
  SITE_URL: "https://example.org", RESEND_API_KEY: "mock", RESEND_FROM_EMAIL: "reports@example.org",
  UPSTASH_REDIS_REST_URL: "https://example.upstash.io", UPSTASH_REDIS_REST_TOKEN: "mock",
};
const http = vi.fn<typeof fetch>();
beforeEach(() => { vi.stubGlobal("fetch", http.mockReset()); });
afterEach(() => vi.unstubAllGlobals());
function post(input: unknown = body, config: unknown = env) {
  return saveReport(new Request("https://example.org/api/reports", {
    method: "POST", body: JSON.stringify(input), headers: { "Content-Type": "application/json" },
  }), config);
}
function permit() {
  return http.mockResolvedValueOnce(Response.json({ result: "ok" }));
}
it("recomputes exact totals and excludes contact information from snapshots", () => {
  const { payload, contact } = verifyReport(saveRequest.parse(body));
  expect(payload.monthly).toBe(analyze(draft)!.monthly);
  expect(payload.example).toBe(true);
  expect(contact?.email).toBe(body.lead.email);
  expect(JSON.stringify(payload)).not.toMatch(/Private company|user@|CTO|Support assistant/);
  expect(publicSnapshot.safeParse({ ...payload, email: "leak" }).success).toBe(false);
});

it("rejects forged prices, names, invalid contact and oversized JSON before I/O", async () => {
  for (const value of [{ ...body, monthly: 123 }, { ...body, lead: { email: "invalid" } },
    { ...body, workload: { lines: [{ ...valid.workload.lines[0], name: "private" }] } },
    { ...body, lead: { ...body.lead, role: "x".repeat(66000) } }]) {
    expect((await post(value)).status).toBe(400);
  }
  expect(http).not.toHaveBeenCalled();
});

it("stores private contact separately and emails only the canonical report link", async () => {
  permit().mockResolvedValueOnce(Response.json(id)).mockResolvedValueOnce(Response.json({ id: "accepted" }));
  expect(await (await post()).json()).toEqual({ email: "accepted", url: env.SITE_URL + "/reports/" + id });
  expect(String(http.mock.calls[0][1]?.body)).not.toContain(body.lead.email);
  expect(JSON.parse(String(http.mock.calls[1][1]?.body)).contact.company).toBe(body.lead.company);
  const email = JSON.parse(String(http.mock.calls[2][1]?.body));
  expect(email.text).toContain(env.SITE_URL + "/reports/" + id);
  expect(email.text).not.toContain(body.lead.company);
});

it("saves a link without collecting email", async () => {
  permit().mockResolvedValueOnce(Response.json(id));
  expect(await (await post(valid)).json()).toMatchObject({ email: "none" });
  expect(http).toHaveBeenCalledTimes(2);
});

it("retains the link when Resend is missing or fails", async () => {
  for (const key of ["", "mock"]) {
    http.mockReset();
    permit().mockResolvedValueOnce(Response.json(id)).mockRejectedValueOnce(Error("timeout"));
    expect(await (await post(body, { ...env, RESEND_API_KEY: key })).json())
      .toEqual({ email: "failed", url: env.SITE_URL + "/reports/" + id });
  }
});

it("blocks missing configuration, Redis outages and rate limits before storage", async () => {
  expect((await post(body, {})).status).toBe(503);
  http.mockRejectedValueOnce(Error("down")).mockResolvedValueOnce(Response.json({ result: "limited" }));
  expect((await post()).status).toBe(503);
  expect((await post()).status).toBe(429);
  expect(http).toHaveBeenCalledTimes(2);
});

it("never sends mail after a database failure", async () => {
  permit().mockResolvedValueOnce(new Response(null, { status: 403 }));
  expect((await post()).status).toBe(503);
  expect(http).toHaveBeenCalledTimes(2);
});

it("reads only validated saved snapshots and rejects polluted records", async () => {
  const snapshot = verifyReport(saveRequest.parse(body)).payload;
  expect(await loadReport("bad", env)).toBeNull();
  http.mockResolvedValueOnce(Response.json([{ snapshot }]))
    .mockResolvedValueOnce(Response.json([{ snapshot: { ...snapshot, company: "leak" } }]))
    .mockResolvedValueOnce(Response.json([]));
  expect(await loadReport(id, env)).toMatchObject(snapshot);
  expect(await loadReport(id, env)).toBe("unavailable");
  expect(await loadReport(id, env)).toBeNull();
  expect(http).toHaveBeenCalledTimes(3);
});
