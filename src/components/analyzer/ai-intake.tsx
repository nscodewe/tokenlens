import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, FilePenLine, ShieldCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { newDraft, validateDraft, type DraftLine } from "@/lib/analyzer/draft";
import { descriptionLimit, extraction, failureCodes, type Extraction } from "@/schemas/intake";
import { Workload } from "./workload";

const example = "Our support bot uses Claude Sonnet 5.5 for 40k chats per month. Each chat averages 2,400 input tokens and 350 output tokens. Half the input is a fixed prompt. We also tag 200k tickets each month in a nightly job using GPT-6 Luna.";
const messages = {
  invalid: "Check the description length and format.",
  unavailable: "AI intake is currently unavailable.",
  limited: "AI intake is busy or you’ve reached the request limit. Try again in a minute.",
  budget: "There’s too little AI budget left for another request. The daily limit resets at 00:00 UTC.",
  timeout: "AI intake took too long.",
  failed: "We couldn’t extract a valid workload from that description.",
};

function toReview({ lines }: Extraction): { inferred: (keyof DraftLine)[]; values: DraftLine }[] {
  return lines.map(({ inferred, ...line }) => ({
    inferred,
    values: {
      ...line,
      monthlyRequests: String(line.monthlyRequests),
      avgInputTokens: String(line.avgInputTokens),
      avgOutputTokens: String(line.avgOutputTokens),
      repeatedPrefixPercent: String(line.repeatedPrefixPercent),
      batchEligiblePercent: String(line.batchEligiblePercent),
    },
  }));
}

type Props = { fallback: (message: string) => void; accept: (lines: DraftLine[]) => void };

export function AiIntake({ fallback, accept }: Props) {
  const [description, setDescription] = useState("");
  const [pending, setPending] = useState(false);
  const [review, setReview] = useState<ReturnType<typeof toReview> | null>(null);
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (active.current || !description.trim()) return;
    const controller = new AbortController();
    active.current = controller;
    setPending(true);
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(27_000)]);
    try {
      const response = await fetch("/api/intake", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description }), signal,
      });
      const body = await response.json();
      if (controller.signal.aborted) return;
      if (!response.ok) {
        const code = failureCodes.safeParse(body?.error);
        fallback(messages[code.data ?? "failed"]);
        return;
      }
      setReview(toReview(extraction.parse(body)));
      requestAnimationFrame(() => document.getElementById("review-title")?.focus());
    } catch {
      if (!controller.signal.aborted) fallback(signal.aborted ? messages.timeout : messages.failed);
    } finally {
      active.current = null;
      setPending(false);
    }
  }

  if (review) {
    const lines = review.map(row => row.values);
    const { valid, errors } = validateDraft({ ...newDraft(), lines });
    return (
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(19rem,1fr)] lg:gap-8">
        <div className="min-w-0 space-y-4">
          <h2 id="review-title" tabIndex={-1}>Review extracted workloads</h2>
          <p className="text-muted-foreground">
            <span className="text-amber-200">Inferred</span> marks AI estimates and defaults. Verify every field, especially model names and token counts. The AI can miss details or choose a substitute model.
          </p>
          {review.map(({ values, inferred }, index) => (
            <Workload key={index} index={index} line={values} inferred={inferred} errors={errors}
              change={patch => setReview(review.map((row, i) => i !== index ? row : {
                values: { ...row.values, ...patch },
                inferred: row.inferred.filter(key => !(key in patch)),
              }))} />
          ))}
        </div>
        <Card className="min-w-0 lg:sticky lg:top-6">
          <CardContent className="space-y-4 py-6">
            <h2>Original description</h2>
            <p className="max-h-52 overflow-auto whitespace-pre-wrap text-muted-foreground">{description}</p>
            <p className="border-t pt-4">Confirming replaces your manual workloads and updates the estimate. Advanced settings stay the same.</p>
            {!valid && <p role="alert" className="text-rose-300">Fix the highlighted fields to continue.</p>}
            <button className="primary w-full" type="button" disabled={!valid} onClick={() => accept(lines)}>
              Use reviewed workloads <ArrowRight size={17} aria-hidden />
            </button>
            <button type="button" className="action w-full" onClick={() => {
              setReview(null);
              requestAnimationFrame(() => document.getElementById("description")?.focus());
            }}>Edit description</button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(19rem,1fr)] lg:gap-8">
      <Card className="min-w-0">
        <CardContent className="py-6">
          <form onSubmit={submit} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2><label htmlFor="description">Describe your workloads</label></h2>
              <button className="action" type="button" disabled={pending} onClick={() => setDescription(example)}>Try example</button>
            </div>
            <textarea id="description" className="control min-h-48! resize-y" rows={7} required
              aria-describedby="intake-privacy" maxLength={descriptionLimit} readOnly={pending}
              placeholder="We run a support bot and a nightly job that tags tickets…"
              value={description} onChange={event => setDescription(event.target.value)} />
            <p className="caption text-right">{description.length} / {descriptionLimit}</p>
            <p id="intake-privacy" className="text-muted-foreground">Submitting sends this description to OpenAI. Leave out API keys, personal data and confidential prompts.</p>
            <button className="primary w-full sm:w-auto" disabled={pending || !description.trim()} type="submit" aria-live="polite">
              <FilePenLine aria-hidden size={18} />
              {pending ? "Extracting workloads…" : "Extract workloads"}
            </button>
          </form>
        </CardContent>
      </Card>
      <aside className="min-w-0 space-y-4 rounded-xl border bg-card/50 p-6">
        <h2>What to include</h2>
        <ul className="list-disc space-y-2 pl-5 text-muted-foreground marker:text-indigo-300">
          <li>Up to six tasks and the models you use</li>
          <li>Monthly volume and typical input and output lengths</li>
          <li>Quality needs, repeated instructions and tasks that can wait</li>
        </ul>
        <p className="flex items-start gap-2 border-t pt-4"><ShieldCheck className="mt-0.5 shrink-0 text-savings" size={18} aria-hidden />
          Review estimates before any calculation. Manual mode keeps your description off the network.</p>
      </aside>
    </div>
  );
}
