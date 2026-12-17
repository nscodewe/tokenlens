import {
  ArrowLeftRight, ChartNoAxesCombined, ChevronRight, Database,
  FlaskConical, Layers, Split, TrendingDown,
} from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

// Illustrative artwork only. The curves depict two scenarios for the same usage.
const curves = [
  {
    id: "current",
    color: "var(--color-chart-1)",
    path: "M0 80 C17 79 26 62 44 65 S70 77 88 64 S115 40 134 46 S160 59 181 50 S206 32 224 35 S247 50 266 44 S299 14 321 20 S346 37 368 31 S399 15 420 18 S446 30 467 20 S486 7 500 6",
  },
  {
    id: "optimized",
    color: "var(--savings)",
    path: "M0 104 C18 104 27 92 44 95 S70 104 88 96 S115 80 134 84 S159 93 181 88 S206 75 224 78 S247 87 266 84 S299 64 321 69 S346 81 368 78 S399 65 420 68 S446 77 467 71 S486 64 500 63.6",
  },
];

function SpendingChart() {
  return (
    <figure className="mt-6 mb-5 text-[11px] text-muted-foreground">
      <figcaption className="sr-only">
        Illustrative monthly spend from January through June. The optimized scenario stays below current spend, ending at $2,880 versus $4,800.
      </figcaption>
      <div aria-hidden className="flex gap-3 pr-2">
        <div className="-my-2 flex flex-col justify-between font-mono">
          {["$5k", "$4k", "$3k", "$2k", "$1k"].map((tick) => <span key={tick}>{tick}</span>)}
        </div>
        <svg viewBox="0 0 500 120" preserveAspectRatio="none" className="h-28 w-0 min-w-0 flex-1 overflow-visible sm:h-32">
          {[0, 30, 60, 90, 120].map((y) => (
            <line key={y} x2="500" y1={y} y2={y} stroke="#394358" strokeDasharray="3 5" />
          ))}
          {curves.map(({ id, path, color }) => (
            <g key={id}>
              <defs>
                <linearGradient id={id} x2="0" y2="1">
                  <stop stopColor={color} stopOpacity=".24" />
                  <stop offset="1" stopColor={color} stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={`${path} V120 H0 Z`} fill={`url(#${id})`} />
              <path d={path} stroke={color} strokeWidth="2.5" fill="none" vectorEffect="non-scaling-stroke" />
              <path d={id === "current" ? "M500 6h.01" : "M500 63.6h.01"} stroke={color} strokeWidth="8" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            </g>
          ))}
        </svg>
      </div>
      <div aria-hidden className="mt-3 ml-5 flex justify-between">
        {["Jan", "Feb", "Mar", "Apr", "May", "Jun"].map((month) => <span key={month}>{month}</span>)}
      </div>
    </figure>
  );
}

const opportunities = [
  {
    name: "Model replacement", icon: ArrowLeftRight, amount: "$840",
    detail: "Test a smaller model on routine classification tasks. Compare results against your quality threshold before switching.",
  },
  {
    name: "Prompt caching", icon: Database, amount: "$520",
    detail: "Keep shared instructions at the start of each prompt so repeated requests can qualify for cached input rates.",
  },
  {
    name: "Batch processing", icon: Layers, amount: "$360",
    detail: "Move overnight summaries to a discounted batch endpoint when the delivery window allows it.",
  },
  {
    name: "Smart routing", icon: Split, amount: "$200",
    detail: "Route straightforward questions to a lighter model and reserve the larger model for complex requests.",
  },
];

export function ReportPreview() {
  return (
    <section id="report" aria-labelledby="report-title" className="report-backdrop relative isolate w-full min-w-0 scroll-mt-6">
      <Card className="border-[#35405a] shadow-[0_22px_60px_#03061166]">
        <CardHeader>
          <h2 id="report-title" className="flex items-center gap-2 text-sm font-semibold tracking-tight max-[370px]:text-xs sm:text-base">
            <ChartNoAxesCombined aria-hidden className="text-indigo-300" size={20} />
            Optimization report
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/4 px-2 py-1 text-[11px] font-medium whitespace-nowrap text-muted-foreground sm:text-xs">
            <FlaskConical aria-hidden size={13} className="hidden sm:block" /> Sample data
          </span>
        </CardHeader>
        <CardContent className="pt-5">
          <dl className="grid grid-cols-3 divide-x text-[11px] text-muted-foreground sm:text-[13px]">
            <div>
              <dt className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-chart-1" />Current<span className="sr-only"> monthly cost</span></dt>
              <dd className="mt-1 font-mono text-[clamp(0.9rem,4.6vw,1.125rem)] font-medium tracking-tight text-white sm:text-2xl">$4,800<span className="text-[10px] text-muted-foreground sm:text-xs">/mo</span></dd>
            </div>
            <div className="pl-2 sm:pl-5">
              <dt className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-savings" />Optimized<span className="sr-only"> monthly cost</span></dt>
              <dd className="mt-1 font-mono text-[clamp(0.9rem,4.6vw,1.125rem)] font-medium tracking-tight text-white sm:text-2xl">$2,880<span className="text-[10px] text-muted-foreground sm:text-xs">/mo</span></dd>
            </div>
            <div className="pl-2 sm:pl-5">
              <dt className="max-[370px]:text-[10px]">Annual savings</dt>
              <dd className="mt-1 flex items-center gap-2 font-mono text-[clamp(0.9rem,4.6vw,1.125rem)] font-medium tracking-tight text-savings sm:text-2xl">
                $23,040 <TrendingDown aria-hidden size={18} className="hidden xl:block" />
              </dd>
            </div>
          </dl>
          <SpendingChart />
        </CardContent>
        <CardContent className="border-t pt-4 pb-2">
          <h3 className="mb-1 text-[13px] font-semibold">Optimization opportunities</h3>
          <div className="divide-y divide-white/6">
            {opportunities.map(({ name, icon: Icon, amount, detail }) => (
              <details key={name} name="opportunities" className="group">
                <summary className="flex min-h-11 items-center gap-2 text-xs font-medium hover:text-indigo-200 sm:gap-3 sm:text-sm">
                  <Icon aria-hidden size={16} className="text-indigo-300" />
                  {name}
                  <span className="ml-auto font-mono text-savings">−{amount}<span className="text-xs">/mo</span></span>
                  <ChevronRight aria-hidden size={15} className="text-muted-foreground group-open:rotate-90" />
                </summary>
                <p className="pb-4 pl-6 text-sm leading-6 text-muted-foreground sm:pl-7">{detail}</p>
              </details>
            ))}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
