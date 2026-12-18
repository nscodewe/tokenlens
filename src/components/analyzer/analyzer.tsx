"use client";

import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { ArrowRight, CheckCheck, ChartNoAxesCombined, CirclePlus, FlaskConical, LockKeyhole, RotateCcw } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { snapshot } from "@/data/pricing";
import { lineLimit } from "@/schemas/workload";
import { appendLine, isExample, newDraft, persistDraft, restoreDraft, validateDraft, type Draft, type DraftStatus } from "@/lib/analyzer/draft";
import { analyze, dollars, groupDigits, preview } from "@/lib/analyzer/report";
import { Workload, Advanced } from "./workload";
import { AiIntake } from "./ai-intake";
import { Dashboard } from "./dashboard";

const statuses: Record<DraftStatus, string> = {
  example: "Editable example · Replace with your own usage",
  saved: "Draft saved in this browser",
  invalid: "Saved draft could not be read. Start again or load the example.",
  unavailable: "Local storage unavailable. Changes only last on this page.",
  unsaved: "Fix invalid fields to save your latest edits.",
  cleared: "Saved draft cleared",
};

function Summary({ totals, count }: { totals: ReturnType<typeof preview> | null; count: number }) {
  return (
    <aside className="min-w-0 space-y-4 lg:sticky lg:top-6">
      <Card className="border-indigo-300/20">
        <CardContent className="py-6">
          <h2 className="flex items-center gap-2">
            <ChartNoAxesCombined className="text-indigo-300" aria-hidden size={21} /> Monthly estimate
          </h2>
          <p className="mt-5 text-muted-foreground">Current list cost</p>
          <p className="amount mt-1 text-[clamp(1.8rem,3vw,2.4rem)] leading-tight">
            {totals ? dollars(totals.baseline) : "—"}
          </p>
          <p className="caption mt-2">USD / month · Before optimizations</p>
          <div className="my-6 space-y-3 border-y py-5">
            <div className="flex justify-between gap-3"><span>Workloads</span><span className="amount">{count}</span></div>
            <div className="flex justify-between gap-3"><span>Requests</span><span className="amount">{totals ? groupDigits(totals.requests) : "—"}</span></div>
            <div aria-hidden className="mt-5 flex h-2 overflow-hidden rounded-full bg-secondary">
              {totals && (totals.input !== "0" || totals.output !== "0") && <>
                <div className="bg-chart-1" style={{ width: totals.inputShare + "%" }} />
                <div className="flex-1 bg-sky-400" />
              </>}
            </div>
            {(["input", "output"] as const).map(key => (
              <div key={key} className="flex items-center justify-between gap-2">
                <span className="flex shrink-0 items-center gap-2 text-muted-foreground">
                  <span className={`size-2 rounded-full ${key === "input" ? "bg-chart-1" : "bg-sky-400"}`} />
                  {key === "input" ? "Input" : "Output"} tokens
                </span>
                <span className="amount text-right">{totals ? groupDigits(totals[key]) : "—"}</span>
              </div>
            ))}
          </div>
          <button className="primary w-full" type="submit">Analyze costs <ArrowRight size={18} aria-hidden /></button>
          <p className="mt-4 text-xs leading-5 text-muted-foreground">
            Based on standard uncached rates as of {snapshot.checked}. Your invoice may reflect other discounts and fees.
          </p>
        </CardContent>
      </Card>
      <p className="flex items-start gap-2 px-2 text-xs leading-5 text-muted-foreground">
        <LockKeyhole size={15} aria-hidden className="mt-0.5 shrink-0" />
        Calculated locally. No API keys or sign-in required.
      </p>
    </aside>
  );
}

const subscribeToHydration = () => () => {};

function Editor() {
  const [state, setState] = useState(restoreDraft);
  const { draft, status } = state;
  const [assisted, setAssisted] = useState(false);
  const [fallback, setFallback] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [touched, setTouched] = useState<string[]>([]);
  const { valid, errors } = validateDraft(draft);
  const [showReport, setShowReport] = useState(() => location.hash === "#results" && !!valid);
  const visible = submitted ? errors : Object.fromEntries(Object.entries(errors).filter(([key]) => touched.includes(key)));
  const report = showReport ? analyze(draft) : null;

  useEffect(() => {
    // The skip link and footer also use fragments. Keep the active view for those.
    function navigate() {
      if (location.hash === "#results") setShowReport(!!valid);
      if (!location.hash || location.hash === "#configure") setShowReport(false);
    }
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, [valid]);

  useEffect(() => {
    if (showReport) {
      document.getElementById("results")?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }, [showReport]);

  function update(next: Draft) {
    setState({ draft: next, status: persistDraft(next) });
  }

  function replace(example: boolean) {
    if (status !== "example" && draft.lines.length && !window.confirm("Replace the current workloads and settings?")) return;
    setSubmitted(false);
    setTouched([]);
    const next = newDraft(example);
    const saved = persistDraft(example ? next : null);
    setState({ draft: next, status: example && saved === "saved" ? "example" : saved });
  }

  function append(index?: number) {
    update(appendLine(draft, index === undefined ? undefined : draft.lines[index]));
    requestAnimationFrame(() => document.getElementById(draft.lines.length + "-name")?.focus());
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    if (valid) {
      setShowReport(true);
      location.hash = "results";
      return;
    }
    requestAnimationFrame(() => {
      const first = document.querySelector<HTMLElement>('.analyzer [aria-invalid="true"]');
      const details = first?.closest("details");
      if (details) details.open = true;
      (first ?? document.getElementById("add-workload"))?.focus();
    });
  }

  if (report) return <Dashboard report={report} example={isExample(draft)} edit={() => {
    setShowReport(false);
    location.hash = "configure";
    requestAnimationFrame(() => document.getElementById("configure")?.focus());
  }} />;

  return (
    <>
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 tabIndex={-1} id="configure">Workload analyzer</h1>
          <p className="mt-2 text-base text-muted-foreground">Estimate your AI spend and compare lower-cost options for each task.</p>
        </div>
        <div role="group" aria-label="Input mode" className="inline-flex gap-1 rounded-xl border bg-card p-1">
          {["Manual", "AI-assisted"].map((title, index) => (
            <button type="button" key={title} aria-pressed={assisted === !!index}
              className={assisted === !!index ? "action bg-indigo-500/20! text-indigo-100" : "quiet"}
              onClick={() => { setAssisted(!!index); setFallback(""); }}>{title}</button>
          ))}
        </div>
      </div>
      {assisted ? <AiIntake
        fallback={reason => {
          setAssisted(false);
          setFallback(reason);
          requestAnimationFrame(() => document.getElementById("fallback")?.focus());
        }}
        accept={lines => {
          update({ ...draft, lines });
          setSubmitted(false);
          setTouched([]);
          setAssisted(false);
          requestAnimationFrame(() => document.getElementById("configure")?.focus());
        }}
      /> : <form noValidate onSubmit={submit} onBlur={e => {
        const id = e.target.id;
        if (id && !touched.includes(id)) setTouched([...touched, id]);
      }}>
        {fallback && <p id="fallback" tabIndex={-1} role="alert" className="mb-5 rounded-lg border border-amber-300/30 bg-amber-300/5 p-4 text-amber-100">
          {fallback} Continue manually below. Your draft is unchanged.
        </p>}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p role="status" className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            {isExample(draft) && <span className="text-indigo-300">{statuses.example}</span>}
            {status === "saved" && <CheckCheck size={16} className="text-savings" aria-hidden />}
            {status !== "example" && statuses[status]}
          </p>
          <div className="flex gap-2">
            <button type="button" className="quiet" onClick={() => replace(false)}>
              <RotateCcw size={15} aria-hidden /> Clear all
            </button>
            <button type="button" className="action" onClick={() => replace(true)}>
              <FlaskConical size={16} aria-hidden /> Load example
            </button>
          </div>
        </div>

        <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(19rem,1fr)] lg:gap-8">
          <div className="min-w-0 space-y-4">
            {draft.lines.map((line, index) => (
              <Workload key={index} line={line} index={index} errors={visible}
                change={patch => update({ ...draft, lines: draft.lines.map((l, i) => i === index ? { ...l, ...patch } : l) })}
                duplicate={draft.lines.length < lineLimit ? () => append(index) : undefined}
                remove={() => {
                  update({ ...draft, lines: draft.lines.filter((_, i) => i !== index) });
                  setTouched([]);
                  requestAnimationFrame(() => document.getElementById("add-workload")?.focus());
                }} />
            ))}
            {!draft.lines.length && <p className="rounded-lg border p-6 text-center">No workloads yet. Add a workload or load the example.</p>}
            <button className="action w-full border-dashed! py-3 text-indigo-200" id="add-workload" type="button"
              disabled={draft.lines.length >= lineLimit} onClick={() => append()}>
              <CirclePlus aria-hidden size={17} /> {draft.lines.length >= lineLimit ? "Workload limit reached" : "Add workload"}
            </button>
            <Advanced policy={draft.policy} errors={visible} change={policy => update({ ...draft, policy })} />
            {submitted && !valid && <p role="alert" className="text-rose-300">{errors.lines || "Check the highlighted fields before analyzing."}</p>}
          </div>
          <Summary totals={valid ? preview(valid.workload.lines, valid.policy) : null} count={draft.lines.length} />
        </div>
      </form>}
    </>
  );
}

export function Analyzer() {
  const mounted = useSyncExternalStore(subscribeToHydration, () => true, () => false);
  return mounted ? <Editor /> : <p role="status">Loading workloads…</p>;
}
