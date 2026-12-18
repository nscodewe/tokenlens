import { ChevronDown, Copy, SlidersHorizontal, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { findModel, models, providers } from "@/data/pricing";
import { requirements, tasks } from "@/data/quality";
import { providerFields, type DraftLine, type Policy } from "@/lib/analyzer/draft";
import { groupDigits, providerNames, taskNames } from "@/lib/analyzer/report";
import { Choice, Inferred, Numeric } from "./fields";

type Errors = Record<string, string>;
const qualities = {
  frontier: "Frontier · Must stay frontier",
  balanced: "Balanced · Good enough is fine",
  economy: "Economy · Cheapest that works",
};

export function Workload({ index, line, errors, change, duplicate, remove, inferred }: {
  index: number; line: DraftLine; errors: Errors; change: (update: Partial<DraftLine>) => void;
  duplicate?: () => void; remove?: () => void; inferred?: (keyof DraftLine)[];
}) {
  const options = models.filter(m => m.provider === line.provider);
  const model = findModel(line.provider, line.modelId)!;
  const field = (key: keyof DraftLine) => ({ inferred: inferred?.includes(key), id: index + "-" + key, error: errors[index + "-" + key] });
  const title = `Workload ${index + 1}`;
  return (
    <Card className="scroll-mt-5" id={"workload-" + index} role="group" aria-label={title}>
      <CardHeader className="gap-1 max-[420px]:flex-wrap sm:gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/15 font-mono text-indigo-200">
          {String(index + 1).padStart(2, "0")}
        </span>
        <label className="min-w-0 flex-1 max-[420px]:order-last max-[420px]:basis-full">
          <span className="sr-only">Workload name (optional)</span>
          {inferred?.includes("name") && <Inferred />}
          <input className="w-full rounded-md border border-transparent bg-transparent px-1.5 py-1.5 text-base font-semibold placeholder:font-normal placeholder:text-muted-foreground hover:border-border focus:bg-muted max-[420px]:border-border"
            maxLength={80} placeholder="Workload name (optional)" id={index + "-name"}
            value={line.name} onChange={e => change({ name: e.target.value })} />
        </label>
        {remove && <div className="flex gap-1">
          <button type="button" className="quiet" title="Duplicate workload" aria-label={"Duplicate " + title}
            disabled={!duplicate} onClick={duplicate}><Copy size={17} aria-hidden /></button>
          <button type="button" className="quiet hover:text-rose-300!" title="Remove workload" aria-label={"Remove " + title}
            onClick={remove}><Trash2 size={17} aria-hidden /></button>
        </div>}
      </CardHeader>
      <CardContent className="space-y-5 py-5 sm:py-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Choice {...field("provider")} label="Provider" value={line.provider} options={providers}
            display={p => providerNames[p]} change={provider => change(providerFields(provider))} />
          <Choice {...field("modelId")} label="Current model" value={line.modelId}
            options={options.map(m => m.id)} display={id => options.find(m => m.id === id)!.name}
            change={modelId => change({ modelId })} />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Numeric {...field("monthlyRequests")} label="Monthly requests" value={line.monthlyRequests}
            change={monthlyRequests => change({ monthlyRequests })} />
          <Numeric {...field("avgInputTokens")} label="Avg. input tokens" value={line.avgInputTokens}
            help="Tokens sent per request, including instructions, history and retrieved context."
            change={avgInputTokens => change({ avgInputTokens })} />
          <Numeric {...field("avgOutputTokens")} label="Avg. output tokens" value={line.avgOutputTokens}
            help="Billable tokens generated per request, including any charged reasoning tokens."
            change={avgOutputTokens => change({ avgOutputTokens })} />
        </div>
        <p className="caption -mt-2">
          Per request · {groupDigits(String(model.context))} {model.separateInputLimit ? "input" : "context"} tokens
          {model.maxInput && ` · ${groupDigits(String(model.maxInput))} max input`}
          {model.maxOutput ? ` · ${groupDigits(String(model.maxOutput))} max output` : " · Separate output cap unverified"}
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Choice {...field("task")} label="Task type" value={line.task} options={tasks}
            display={key => taskNames[key]} change={task => change({ task })} />
          <Choice {...field("quality")} label="Quality requirement" value={line.quality} options={requirements}
            help="The minimum estimated capability for this task. Always evaluate a new model on your own examples."
            display={key => qualities[key]} change={quality => change({ quality })} />
        </div>
        <div className="grid gap-4 border-t pt-5 sm:grid-cols-2">
          <Numeric {...field("repeatedPrefixPercent")} label="Repeated input prefix" percent
            help="Share of input tokens that repeat exactly at the start of each prompt, such as a system message."
            value={line.repeatedPrefixPercent} change={repeatedPrefixPercent => change({ repeatedPrefixPercent })} />
          <Numeric {...field("batchEligiblePercent")} label="Batch-eligible requests" percent
            help="Share of requests that can wait up to 24 hours for a response."
            value={line.batchEligiblePercent} change={batchEligiblePercent => change({ batchEligiblePercent })} />
        </div>
      </CardContent>
    </Card>
  );
}

export function Advanced({ policy, change, errors }: {
  policy: Policy; change: (policy: Policy) => void; errors: Errors;
}) {
  return (
    <details id="advanced" className="rounded-xl border bg-card/60 px-4 sm:px-6">
      <summary>
        <span className="flex items-center gap-2"><SlidersHorizontal size={17} aria-hidden /> Advanced settings</span>
        <ChevronDown className="toggle" size={17} aria-hidden />
      </summary>
      <div className="grid gap-5 border-t py-5 sm:grid-cols-2">
        <Numeric id="cacheHitPercent" label="Estimated cache hit rate" percent error={errors.cacheHitPercent}
          help="Expected reuse after warming each cache. Explicit Flash-Lite storage instead assumes one shared prefix."
          value={policy.cacheHitPercent} change={cacheHitPercent => change({ ...policy, cacheHitPercent })} />
        <Numeric id="routePercent" label="Routing share" percent error={errors.routePercent}
          help="Share of easy requests to test on a cheaper model. Both routes must meet your quality requirement."
          value={policy.routePercent} change={routePercent => change({ ...policy, routePercent })} />
        <Numeric id="storageHours" label="Cache storage duration" unit="hrs" error={errors.storageHours}
          help="Total hours per month for a single explicit Flash-Lite cache. Enter 1–744."
          value={policy.storageHours} change={storageHours => change({ ...policy, storageHours })} />
        <Choice id="deepSeekPeriod" label="DeepSeek pricing period" value={policy.deepSeekPeriod}
          help="Apply one direct DeepSeek rate to the whole estimate. Compare both settings if your traffic spans periods."
          options={["peak", "offPeak"] as const} display={p => p === "peak" ? "Peak" : "Off-peak"}
          change={deepSeekPeriod => change({ ...policy, deepSeekPeriod })} />
      </div>
    </details>
  );
}
