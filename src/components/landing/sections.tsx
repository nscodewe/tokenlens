import {
  Calculator, CheckCheck, FileChartColumn, ListFilter, Network,
  Plus, ScanSearch, SlidersHorizontal,
} from "lucide-react";

const providers = [
  ["OpenAI", "openai"], ["Anthropic", "anthropic"], ["Google", "google"],
  ["Mistral", "mistral"], ["DeepSeek", "deepseek"], ["Together AI", "together"],
];

export function Providers() {
  return (
    <section className="shell border-y py-10 text-center">
      <h2 className="font-mono text-xs tracking-[0.14em] text-muted-foreground uppercase">
        Providers in the price catalog
      </h2>
      <ul className="mt-7 grid grid-cols-2 gap-y-6 sm:grid-cols-3 lg:flex lg:justify-between">
        {providers.map(([name, file]) => (
          <li key={file} className="flex items-center justify-center gap-2 text-base font-semibold tracking-tight text-[#c0c8da] sm:text-xl">
            <span
              aria-hidden
              className="size-6 shrink-0 bg-current sm:size-7"
              style={{ mask: `url(/providers/${file}.svg) center / contain no-repeat` }}
            />
            {name}
          </li>
        ))}
      </ul>
    </section>
  );
}

const steps = [
  {
    icon: SlidersHorizontal, title: "Describe your workload",
    body: "Choose a model and task, then enter monthly requests and average input and output tokens per request.",
  },
  {
    icon: ScanSearch, title: "Review optimization opportunities",
    body: "Compare model swaps, caching, batching and routing against your quality and latency needs.",
  },
  {
    icon: FileChartColumn, title: "Get an actionable cost report",
    body: "See estimated savings by change, the assumptions behind them and what to test first.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="shell py-20 sm:py-26">
      <h2 className="section-title">How it works</h2>
      <ol className="mt-12 grid gap-10 lg:grid-cols-3">
        {steps.map(({ icon: Icon, title, body }, i) => (
          <li key={title}>
            <div className="mb-5 flex items-center gap-4 text-indigo-300">
              <Icon aria-hidden size={26} strokeWidth={1.7} />
              <span className="h-px flex-1 bg-border" />
              <span className="font-mono text-sm">0{i + 1}</span>
            </div>
            <h3 className="text-xl font-semibold tracking-tight">{title}</h3>
            <p className="mt-3 leading-7 text-muted-foreground">{body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

const features = [
  {
    icon: CheckCheck, title: "Quality-aware model recommendations",
    body: "Shortlist cheaper models for each task and check their output on representative examples before switching.",
  },
  {
    icon: Calculator, title: "Transparent calculations",
    body: "Trace each estimate back to token counts, unit prices and the discounts applied.",
  },
  {
    icon: Network, title: "Multi-model workload analysis",
    body: "Compare spend across models in one workload to see which tasks drive the bill.",
  },
  {
    icon: ListFilter, title: "Explainable optimization strategies",
    body: "See why a change could help, when it applies and what it means for latency or implementation effort.",
  },
];

export function Features() {
  return (
    <section className="border-y bg-muted">
      <div className="shell grid gap-12 py-20 sm:py-26 lg:grid-cols-[1fr_2fr]">
        <h2 className="section-title">What’s inside the report</h2>
        <ul className="grid gap-5 sm:grid-cols-2 sm:gap-10">
          {features.map(({ icon: Icon, title, body }) => (
            <li key={title} className="py-2">
              <Icon aria-hidden className="mb-4 text-indigo-300" size={24} />
              <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
              <p className="mt-2 leading-7 text-muted-foreground">{body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const questions = [
  ["How accurate is this?", "The preview uses illustrative figures. Actual savings will depend on your usage, negotiated rates and eligibility for discounts. Check estimates against a recent invoice before making a change."],
  ["Is my data stored?", "TokenLens saves your draft in this browser when local storage is available. Clear all erases the local draft only. Saving creates a public link showing models, volumes and estimated costs. Email and company details are stored privately if supplied. If you choose AI-assisted entry, we send your description to OpenAI for extraction. Never include secrets."],
  ["Is TokenLens free?", "Yes. Configure workloads and see the full estimate without signing in or entering an email address."],
  ["Will cheaper models reduce quality?", "They can. Test a candidate on your own examples, especially edge cases. Keep the current model for tasks where the alternative misses your quality target."],
  ["How are model prices sourced?", "The analyzer uses a dated snapshot of public provider rates. Each report includes links to pricing sources so you can check for changes."],
];

export function Faq() {
  return (
    <section id="faq" className="shell grid gap-10 py-20 sm:py-26 lg:grid-cols-[1fr_2fr] lg:gap-12">
      <h2 className="section-title">Frequently asked questions</h2>
      <div className="divide-y border-y">
        {questions.map(([question, answer]) => (
          <details key={question} className="group">
            <summary className="flex items-center justify-between gap-4 py-5 font-medium tracking-tight hover:text-indigo-200 sm:text-lg">
              {question}
              <Plus aria-hidden size={20} className="shrink-0 text-indigo-300 group-open:rotate-45" />
            </summary>
            <p className="max-w-prose pb-6 leading-7 text-muted-foreground">{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
