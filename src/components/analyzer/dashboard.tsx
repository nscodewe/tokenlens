import dynamic from "next/dynamic";
import { ArrowLeft, ArrowRight, ChevronDown, ExternalLink, TrendingDown } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { dollars, groupDigits, taskNames, type LineReport, type Report } from "@/lib/analyzer/report";
import { NextStep, ReportActions } from "./report-actions";

const SavingsChart = dynamic(() => import("./savings-chart"), { ssr: false });

function Metrics({ report }: { report: Report }) {
  return (
    <Card>
      <dl className="grid grid-cols-1 divide-border min-[390px]:grid-cols-2 lg:grid-cols-4">
        {([
          ["Current / month", report.baseline], ["Optimized / month", report.optimized],
          ["Monthly savings", report.monthly], ["Annual savings", report.annual],
        ] as const).map(([title, value], i) => (
          <div key={title} className="min-w-0 border-white/10 p-4 not-first:border-t min-[390px]:even:border-l min-[390px]:nth-2:border-t-0 sm:p-6 lg:not-first:border-t-0 lg:not-first:border-l">
            <dt className="text-muted-foreground">{title}</dt>
            <dd className={`amount mt-2 text-xl sm:text-2xl xl:text-3xl ${i > 1 ? "text-savings" : ""}`}>{dollars(value)}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

function Contributions({ report }: { report: Report }) {
  return (
    <Card className="min-w-0 p-5 sm:p-6">
      <h2>Where the savings come from</h2>
      <p className="mt-1 text-muted-foreground">Monthly change by strategy. Negative amounts increase cost.</p>
      <div className="mt-4 grid grid-cols-[auto_minmax(0,1fr)_minmax(4rem,auto)] gap-x-2 sm:gap-x-4">
        <div className="relative col-start-2 row-span-4 row-start-1">
          <SavingsChart items={report.contributions} />
        </div>
        <dl className="contents">
        {report.contributions.map(item => (
          <div key={item.name} className="contents">
            <dt className="col-start-1 flex h-11 items-center text-xs sm:text-sm">{item.name}</dt>
            <dd className={`amount col-start-3 my-auto max-w-32 text-right text-xs sm:text-sm ${item.amount.startsWith("-") ? "text-amber-300" : ""}`}>
              {dollars(item.amount)}
            </dd>
          </div>
        ))}
        </dl>
      </div>
    </Card>
  );
}

function Pricing({ model }: { model: LineReport["current"] }) {
  return (
    <div className="py-3 text-muted-foreground">
      <p className="mb-1 font-medium text-foreground">{model.provider} · {model.name}</p>
      <p>Input ${model.rates.input} · Output ${model.rates.output} per 1M tokens</p>
      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-2">
        <a className="source" href={model.priceSource} target="_blank" rel="noreferrer">Pricing</a>
        {model.cacheSource && <a className="source" href={model.cacheSource} target="_blank" rel="noreferrer">Cache rules</a>}
        {model.batchSource && <a className="source" href={model.batchSource} target="_blank" rel="noreferrer">Batch rates</a>}
        <a className="source" href={model.evidence} target="_blank" rel="noreferrer">Model evidence</a>
      </div>
    </div>
  );
}

function Breakdown({ row, index }: { row: LineReport; index: number }) {
  const { current, selected, input } = row;
  const sources = [...new Map([current, ...selected, ...row.alternatives].map(m => [m.id, m])).values()];
  return (
    <Card>
      <CardHeader className="flex-wrap">
        <div>
          <h3 className="text-lg font-semibold">{row.name}</h3>
          <p className="text-muted-foreground">{taskNames[input.task]} · {groupDigits(String(input.monthlyRequests))} requests · {input.quality} minimum</p>
        </div>
        <span className="amount text-savings">{dollars(row.monthly)}/mo savings</span>
      </CardHeader>
      <CardContent className="py-5">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center sm:gap-6">
          <div>
            <p className="caption">Current · {current.tier} tier</p>
            <p className="mt-1 font-medium">{current.provider} · {current.name}</p>
            <p className="amount">{dollars(row.baseline)}/mo</p>
          </div>
          <ArrowRight size={19} className="rotate-90 text-indigo-300 sm:rotate-0" aria-hidden />
          <div>
            <p className="caption">{selected.length ? "Recommended" : "No qualifying change"}</p>
            {selected.map(m => (
              <p key={m.id} className="mt-1 font-medium">{m.provider} · {m.name} · {m.tier}
                {selected.length > 1 && ` (${groupDigits(m.requests)} requests)`}
              </p>
            ))}
            <p className="amount">{dollars(row.optimized)}/mo</p>
          </div>
        </div>
        <p className="mt-5 rounded-lg bg-background/60 p-4 leading-6 text-indigo-100">{row.reason}</p>
        {selected.map(m => <p key={m.id} className="mt-3 leading-6 text-muted-foreground">
          {selected.length > 1 && <strong>{m.name} · </strong>}{m.tradeoff}
        </p>)}
        <div className="mt-4 divide-y border-t">
          <details>
            <summary>How this plan was chosen <ChevronDown className="toggle" size={16} aria-hidden /></summary>
            <div className="space-y-3 pb-5 text-muted-foreground">
              <p>{row.comparison}</p>
              {selected.map(m => <p key={m.id}><strong className="text-foreground">{m.name} · </strong>{m.strategy}</p>)}
              <p>{row.contributions.map(c => c.name + " " + dollars(c.amount)).join(" · ")}</p>
            </div>
          </details>
          <details open={index === 0}>
            <summary>Qualifying alternatives ({row.alternatives.length}) <ChevronDown className="toggle" size={16} aria-hidden /></summary>
            {!row.alternatives.length && <p className="pb-4 text-muted-foreground">No other verified model meets the quality and token limits.</p>}
            <ol className="divide-y divide-white/5">
              {row.alternatives.map(m => (
                <li key={m.id} className="grid gap-2 py-4 first:pt-1 lg:grid-cols-[1fr_2fr_auto] lg:gap-6">
                  <div>
                    <a href={m.evidence} target="_blank" rel="noreferrer" className="source">
                      {m.name} <ExternalLink className="inline" size={13} aria-hidden />
                    </a>
                    <p className="caption mt-1">{m.provider} · {m.tier} tier</p>
                  </div>
                  <p className="text-muted-foreground">{m.tradeoff}</p>
                  <div className="lg:max-w-44 lg:text-right">
                    <p className="amount">{dollars(m.cost)}/mo</p>
                    {selected.some(s => s.id === m.id) && selected.length === 1 && <span className="text-xs text-savings">Selected</span>}
                  </div>
                </li>
              ))}
            </ol>
          </details>
          <details>
            <summary>Inputs and pricing sources <ChevronDown className="toggle" size={16} aria-hidden /></summary>
            <p className="pb-3 text-muted-foreground">{groupDigits(String(input.avgInputTokens))} input and {groupDigits(String(input.avgOutputTokens))} output tokens per request · {input.repeatedPrefixPercent}% repeated · {input.batchEligiblePercent}% batch-eligible</p>
            <div className="divide-y">{sources.map(m => <Pricing key={m.id} model={m} />)}</div>
          </details>
        </div>
      </CardContent>
    </Card>
  );
}

export function Dashboard({ report, example, edit }: { report: Report; example: boolean; edit: () => void }) {
  const { policy } = report;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <button type="button" className="quiet" onClick={edit}><ArrowLeft size={16} aria-hidden /> Edit workloads</button>
        <ReportActions report={report} example={example} />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <h1 id="results" tabIndex={-1}>Optimization report</h1>
        {!report.emptyCost && <span className="inline-flex items-center gap-2 rounded-full bg-savings/10 px-3 py-1 font-medium text-emerald-300">
          <TrendingDown size={17} aria-hidden /> {report.reduction} cost reduction
        </span>}
      </div>
      <p className="-mt-3 text-muted-foreground">
        {example && <strong className="text-indigo-300">Example workload · </strong>}
        USD estimates · List prices checked {report.checked} · Annual savings assume 12 identical months.
      </p>
      <Metrics report={report} />
      {report.unresolved && <p role="status" className="text-amber-200">Some workloads have no cheaper qualifying plan. Their original spend remains in the total.</p>}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <Contributions report={report} />
        <NextStep report={report} />
      </div>
      <div className="pt-4">
        <h2 className="text-2xl!">Workload breakdown</h2>
        <p className="mt-1 text-muted-foreground">Tiers estimate task fit. Test quality and latency on your own prompts before switching.</p>
      </div>
      {report.lines.map((row, i) => <Breakdown row={row} index={i} key={i} />)}
      <section className="space-y-2 border-t pt-6 leading-6 text-muted-foreground">
        <h2 className="text-foreground">Assumptions and limits</h2>
        <p>Standard, uncached list prices form the baseline. Invoices can differ due to existing cache hits, contracts, fees, regional pricing and taxes. Estimates assume the same token counts across models. Tokenizers and reasoning usage can change actual costs.</p>
        <p>We compare keeping, replacing or routing {policy.routePercent}% of requests, then test batching and caching on the resulting traffic. Batch requests can wait 24 hours. The {policy.cacheHitPercent}% hit estimate applies after warm-up. Explicit Flash-Lite caching uses one shared prefix for {policy.storageHours} hours. DeepSeek uses {policy.deepSeekPeriod === "peak" ? "peak" : "off-peak"} prices.</p>
      </section>
    </div>
  );
}
