import { z } from "zod";
import { extraction, failureCodes, intakeRequest } from "../../schemas/intake";
import { maxOutput, modelId, usageCost } from "./cost";
import { reserveBudget } from "./ledger";
import { instructions, outputSchema } from "./prompt";
import { configSchema, ipBucket, upstash } from "./upstash";

const statuses = {
  invalid: 400, limited: 429, budget: 429, timeout: 504, failed: 502, unavailable: 503,
};
const headers = { "Cache-Control": "no-store" };
function failure(error: z.infer<typeof failureCodes>) {
  return Response.json({ error }, { status: statuses[error], headers });
}

async function readDescription(request: Request) {
  const size = 12_500; // 2,000 UTF-16 units even if escaped as JSON \uXXXX.
  if (!request.body || Number(request.headers.get("content-length")) > size ||
      request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json" ||
      request.headers.get("sec-fetch-site") === "cross-site") return null;
  const reader = request.body.getReader();
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; void reader.cancel().catch(() => {}); }, 3000);
  try {
    const bytes = new Uint8Array(size);
    let offset = 0;
    while (true) {
      const chunk = await reader.read();
      if (timedOut) return null;
      if (chunk.done) break;
      if (offset + chunk.value.length > size) return null;
      bytes.set(chunk.value, offset);
      offset += chunk.value.length;
    }
    const body = new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, offset));
    return intakeRequest.parse(JSON.parse(body)).description;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    void reader.cancel().catch(() => {});
  }
}

const completed = z.object({
  status: z.literal("completed"),
  output: z.array(z.object({ type: z.string() }).passthrough()),
});
const message = z.object({
  type: z.literal("message"), role: z.literal("assistant"),
  content: z.tuple([z.object({ type: z.literal("output_text"), text: z.string() })]),
});

async function extract(description: string, key: string, reconcile: (cost: bigint) => Promise<void>) {
  const signal = AbortSignal.timeout(15_000);
  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST", cache: "no-store", redirect: "error", signal,
      headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: modelId, service_tier: "default", store: false, max_output_tokens: maxOutput,
        reasoning: { effort: "none" }, instructions, input: description,
        text: { format: { type: "json_schema", name: "workloads", strict: true, schema: outputSchema } },
      }),
    });
    if (!response.ok) return failure("failed");
    const body: unknown = await response.json();
    const cost = usageCost(z.object({ usage: z.unknown() }).parse(body).usage);
    if (cost === null) return failure("failed");
    // Even refusals, truncated responses and invalid extractions can cost money.
    try {
      await reconcile(cost);
    } catch {
      return failure("unavailable");
    }
    const items = completed.parse(body).output.filter(item => item.type !== "reasoning");
    const [result] = z.tuple([message]).parse(items);
    return Response.json(extraction.parse(JSON.parse(result.content[0].text)), { headers });
  } catch {
    return failure(signal.aborted ? "timeout" : "failed");
  }
}

export async function handleIntake(request: Request, environment: unknown) {
  const description = await readDescription(request);
  if (!description) return failure("invalid");
  const config = configSchema.safeParse(environment);
  if (!config.success) return failure("unavailable");
  try {
    const granted = await reserveBudget(upstash(config.data), ipBucket(request.headers, config.data));
    if (typeof granted !== "function") return failure(granted);
    return await extract(description, config.data.OPENAI_API_KEY, granted);
  } catch {
    return failure("unavailable");
  }
}
