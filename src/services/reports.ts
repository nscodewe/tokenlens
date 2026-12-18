import { createHmac } from "node:crypto";
import { z } from "zod";
import { optimizeWorkload } from "../engine/optimizer";
import { decimal, nextStep } from "../lib/analyzer/report";
import { newDraft, validateDraft } from "../lib/analyzer/draft";
import { publicSnapshot, saveRequest } from "../schemas/report";
import { redisConfig, upstash, ipBucket } from "./intake/upstash";
import { readJson } from "./read-json";

const database = z.object({
  SUPABASE_URL: z.string().regex(/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/),
  SUPABASE_SECRET_KEY: z.string().trim().min(1),
  SITE_URL: z.string().regex(/^https:\/\/[a-zA-Z0-9.-]+\/?$|^http:\/\/localhost(:\d+)?\/?$/),
});
const mail = z.object({ RESEND_API_KEY: z.string().trim().min(1), RESEND_FROM_EMAIL: z.email() });
const noStore = { "Cache-Control": "no-store" };
const error = (status: number) => Response.json({ error: status === 429 ? "limited" : "unavailable" }, { status, headers: noStore });

async function query(config: z.infer<typeof database>, path: string, body?: unknown) {
  const res = await fetch(new URL("/rest/v1/" + path, config.SUPABASE_URL), {
    method: body ? "POST" : "GET", cache: "no-store", redirect: "error",
    headers: { apikey: config.SUPABASE_SECRET_KEY, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) throw Error("Report storage unavailable");
  return await res.json() as unknown;
}

const limiter = `
local function allowed(key, limit, seconds)
  local count = redis.call('INCR', key)
  if count == 1 then redis.call('EXPIRE', key, seconds) end
  return count <= limit
end
if not allowed(KEYS[1], 5, 600) then return 'limited' end
if KEYS[2] and not allowed(KEYS[2], 3, 3600) then return 'limited' end
return 'ok'`;

export function verifyReport(input: z.infer<typeof saveRequest>) {
  const report = optimizeWorkload(input.workload, input.policy);
  const action = nextStep(report.monthly, report.alreadyEfficient);
  const sample = validateDraft(newDraft(true)).valid!;
  const payload = publicSnapshot.parse({
    version: 1, checked: report.snapshot.checked,
    example: JSON.stringify(input.workload) === JSON.stringify(sample.workload),
    baseline: decimal(report.baseline), optimized: decimal(report.optimized), monthly: decimal(report.monthly),
    annual: decimal(report.annual), commitment: decimal(report.meterline.additionalMonthly), policy: report.policy,
    lines: report.lines.map(row => ({
      current: row.line.modelId, requests: row.line.monthlyRequests,
      input: row.line.avgInputTokens, output: row.line.avgOutputTokens,
      selected: row.selected.map(item => ({ model: item.model.id, requests: Number(item.requests) })),
      baseline: decimal(row.baseline), optimized: decimal(row.optimized), monthly: decimal(row.monthly),
      caching: decimal(row.contributions.caching), batching: decimal(row.contributions.batching),
    })),
  });
  const lead = input.lead;
  const contact = lead ? {
    email: lead.email, company: lead.company, role: lead.role, spend: lead.spend,
    interest: lead.followUp && action !== "standard" ? action : "report",
  } : null;
  return { payload, contact };
}

export async function saveReport(request: Request, env: unknown) {
  const input = saveRequest.safeParse(await readJson(request, 65536));
  if (!input.success) return error(400);
  const config = database.extend(redisConfig.shape).safeParse(env).data;
  if (!config) return error(503);
  const lead = input.data.lead;
  try {
    const keys = ["{reports}:ip:" + ipBucket(request.headers, config)];
    if (lead) keys.push("{reports}:to:" + createHmac("sha256", config.UPSTASH_REDIS_REST_TOKEN)
      .update(lead.email.toLowerCase()).digest("hex"));
    const result = await upstash(config)(limiter, keys, []);
    if (result !== "ok") return error(result === "limited" ? 429 : 503);
    const id = z.uuidv4().parse(await query(config, "rpc/save_report", verifyReport(input.data)));
    const url = new URL("/reports/" + id, config.SITE_URL).href;
    let email = lead ? "failed" : "none";
    const sender = mail.safeParse(env).data;
    if (lead && sender) {
      try {
        const response = await fetch("https://api.resend.com/emails", {
          method: "POST", redirect: "error", signal: AbortSignal.timeout(5000),
          headers: { Authorization: "Bearer " + sender.RESEND_API_KEY,
            "Content-Type": "application/json", "Idempotency-Key": "report/" + id },
          body: JSON.stringify({ from: sender.RESEND_FROM_EMAIL, to: [lead.email],
            subject: "Your TokenLens cost report",
            text: "View your saved TokenLens estimate:\n" + url + "\n\nAnyone with this link can view your models, usage and estimated costs." }),
        });
        if (response.ok && z.object({ id: z.string().min(1) }).safeParse(await response.json()).success) email = "accepted";
      } catch { /* The transaction committed. Always return the usable link. */ }
    }
    return Response.json({ url, email }, { headers: noStore });
  } catch {
    return error(503);
  }
}

export async function loadReport(id: string, env: unknown) {
  if (!z.uuidv4().safeParse(id).success) return null;
  try {
    const config = database.parse(env);
    const rows = z.array(z.strictObject({ snapshot: publicSnapshot })).max(1).parse(
      await query(config, "reports?select=snapshot&id=eq." + id));
    if (!rows.length) return null;
    return { ...rows[0].snapshot, url: new URL("/reports/" + id, config.SITE_URL).href };
  } catch { return "unavailable"; }
}
