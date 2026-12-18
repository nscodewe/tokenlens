import { useState } from "react";
import { Bell, Check, ChevronDown, Copy, Handshake } from "lucide-react";
import { Card } from "@/components/ui/card";
import { dollars, type Report } from "@/lib/analyzer/report";

export function ReportActions({ report, example }: { report: Report; example: boolean }) {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const text = [
    (example ? "TokenLens example" : "TokenLens") + " · Monthly list-price estimate in USD · " + report.checked,
    `Current ${dollars(report.baseline)} → optimized ${dollars(report.optimized)}`,
    `Potential savings: ${dollars(report.monthly)}/month, ${dollars(report.annual)}/year`,
    "Excludes Meterline. Validate model quality and actual token usage before switching.",
  ].join("\n");

  return (
    <div className="max-w-full">
      <button className="action" type="button" onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setState("copied");
        } catch { setState("manual"); }
      }}>
        {state === "copied" ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
        <span aria-live="polite">{state === "copied" ? "Copied" : "Copy summary"}</span>
      </button>
      {state === "manual" && <label className="mt-2 block">Copy this estimate manually
        <textarea readOnly className="control mt-1 block" rows={6} value={text} onFocus={e => e.target.select()} />
      </label>}
    </div>
  );
}

export function NextStep({ report }: { report: Report }) {
  const { commitment, action } = report;
  const alerts = action === "alerts";
  const consult = action === "consult";
  return (
    <Card className={`p-5 sm:p-6 ${consult ? "border-indigo-400/60 bg-accent" : ""}`}>
      <p className="eyebrow flex items-center gap-2">
        {alerts ? <Bell size={16} aria-hidden /> : <Handshake size={17} aria-hidden />}
        {alerts ? "Price watch" : "Meterline · hypothetical"}
      </p>
      <h2 className="mt-3">
        {report.emptyCost ? "No current spend to reduce" : report.efficient ? "Already efficient at these rates"
          : alerts ? "Limited savings at this volume" : consult ? "Explore a Meterline consultation" : "Committed capacity"}
      </h2>
      {alerts && <p className="mt-2 text-muted-foreground">
        {report.emptyCost ? "Check request and token counts before comparing plans."
          : report.unresolved ? "Some workloads lack a cheaper qualifying option. Review their quality targets."
          : report.efficient ? "No tested change reduces this estimate." : "Weigh the savings against the engineering time to switch."}
      </p>}
      <p className="mt-3 leading-6 text-muted-foreground">
        {alerts && "Separately, "}Meterline’s assumed {commitment.percent}% discount on optimized spend would save an additional{" "}
        <strong className="amount text-foreground">{dollars(commitment.monthly)}/mo</strong>, bringing the estimate to{" "}
        <span className="amount text-foreground">{dollars(commitment.cost)}/mo</span>. Excluded from the totals above.
      </p>
      {(alerts || consult) && <details className="mt-3 border-t border-white/15">
        <summary className="text-indigo-200">
          {alerts ? "Tell me when prices drop · Coming soon" : "Prepare for a consultation"}
          <ChevronDown className="toggle shrink-0" size={16} aria-hidden />
        </summary>
        <p className="text-muted-foreground">
          {alerts ? "Email alerts aren’t available yet. Check the provider pricing links below for changes, then revisit this estimate when the snapshot updates."
            : "Booking isn’t available here yet. Copy your estimate and bring a recent invoice, minimum monthly volume and latency requirements to a pricing discussion."}
        </p>
      </details>}
    </Card>
  );
}
