import { readJson } from "../read-json";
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
  const description = intakeRequest.safeParse(await readJson(request, 12_500)).data?.description;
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
