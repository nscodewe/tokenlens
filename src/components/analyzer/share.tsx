"use client";

import { useState, type FormEvent } from "react";
import { Copy } from "lucide-react";
import { savedLink, spendBands } from "@/schemas/report";
import type { Report } from "@/lib/analyzer/report";

export function ShareLink({ url }: { url: string }) {
  const [message, setMessage] = useState("");
  return <div className="min-w-0 space-y-2">
    <a href={url} className="source block break-all">{url}</a>
    <button className="action" type="button" onClick={async () => {
      try {
        await navigator.clipboard.writeText(url);
        setMessage("Link copied");
      } catch { setMessage("Select the link above and copy it manually."); }
    }}><Copy size={16} aria-hidden /> Copy link</button>
    <p role="status" className="caption">{message}</p>
  </div>;
}

export function SaveReport({ report }: { report: Report }) {
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<ReturnType<typeof savedLink.parse>>();
  const [error, setError] = useState("");
  async function submit(fields?: FormData) {
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/reports", {
        method: "POST", headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(18000),
        body: JSON.stringify({
          workload: { lines: report.lines.map(row => row.input) }, policy: report.policy,
          lead: fields ? { ...Object.fromEntries(fields), followUp: fields.has("followUp") } : undefined,
        }),
      });
      if (response.status === 429) return setError("Save limit reached. Try again later.");
      if (!response.ok) throw Error();
      setResult(savedLink.parse(await response.json()));
    } catch { setError("Couldn’t confirm the save. Your local results are still available."); }
    finally { setPending(false); }
  }

  if (result) return <div className="mt-5 space-y-3 border-t pt-4">
    <p role="status">{result.email === "accepted" ? "Saved. Email accepted for delivery."
      : result.email === "failed" ? "Report and contact saved. Email delivery couldn’t be confirmed. Copy your link below."
      : "Public report saved."}</p>
    <ShareLink url={result.url} />
  </div>;

  return <div className="mt-5 space-y-3 border-t pt-4">
    <h3 className="font-semibold">Save and share</h3>
    <p className="text-muted-foreground">Anyone with the link can see models, volumes and costs. Names and contact details stay private.</p>
    <button type="button" className="action w-full" disabled={pending} onClick={() => submit()}>Create public link</button>
    <details open={report.action !== "standard"}>
      <summary className="text-indigo-200">Email me a saved report +</summary>
      <form onSubmit={(e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        void submit(new FormData(e.currentTarget));
      }}>
        <fieldset disabled={pending} className="min-w-0 space-y-3">
          <label className="block">Email<input name="email" type="email" required maxLength={254} autoComplete="email" className="control mt-1" /></label>
          <details>
            <summary>Company details (optional)</summary>
            <label className="block">Company<input name="company" className="control mb-2" maxLength={120} /></label>
            <label className="block">Role<input name="role" className="control mb-2" maxLength={80} /></label>
            <label>Monthly LLM spend<select name="spend" className="control">
              <option value="">Prefer not to say</option>{spendBands.map(b => <option key={b}>{b}</option>)}
            </select></label>
          </details>
          {report.action !== "standard" && <label className="flex items-start gap-2">
            <input name="followUp" type="checkbox" className="mt-1 shrink-0" />
            {report.action === "consult" ? "Request a Meterline consultation" : "Tell me when prices drop for my stack"}
          </label>}
          <p className="caption">We store your contact details with the report and send the public link via Resend. Follow-up requests are recorded for manual review.</p>
          <button className="primary w-full" type="submit">Save and email link</button>
        </fieldset>
      </form>
    </details>
    {pending && <p role="status">Saving report…</p>}
    {error && <p role="alert" className="text-amber-200">{error}</p>}
  </div>;
}
