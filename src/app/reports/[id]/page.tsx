import { cache, Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShareLink } from "@/components/analyzer/share";
import { dollars, groupDigits } from "@/lib/analyzer/report";
import { loadReport } from "@/services/reports";
import "../../analyzer/analyzer.css";

const read = cache((id: string) => loadReport(id, process.env));
type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await read((await params).id);
  const robots = { index: false, follow: false };
  if (!data || data === "unavailable") return { robots, title: "Report unavailable" };
  const title = (data.example ? "Example · " : "") + dollars(data.monthly) + " estimated monthly AI savings";
  const description = "Compare list-price costs and optimized spend across " + data.lines.length + " workloads.";
  const images = [data.url + "/image"];
  return { title, description, robots,
    openGraph: { title, description, url: data.url, images, type: "website" },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

async function Saved({ params }: Props) {
  const report = await read((await params).id);
  if (!report) notFound();
  if (report === "unavailable") return <h1>Report temporarily unavailable. Please try again later.</h1>;
  return <>
    <p className="eyebrow">{report.example && "Example · "}Saved estimate · Rates checked {report.checked}</p>
    <h1>Optimization report</h1>
    <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Object.entries({ "Current / month": report.baseline, "Optimized / month": report.optimized,
        "Monthly savings": report.monthly, "Annual savings": report.annual }).map(([key, amount]) =>
        <div key={key} className="min-w-0 rounded-xl border bg-card p-5">
          <dt className="text-muted-foreground">{key}</dt>
          <dd className={"amount mt-2 text-2xl " + (key.includes("savings") ? "text-savings" : "")}>{dollars(amount)}</dd>
        </div>)}
    </dl>
    <p>List-price estimates in USD. Annual savings assume unchanged usage and rates. Test quality before switching. A hypothetical Meterline commitment could save another {dollars(report.commitment)}/month, excluded above.</p>
    <h2>Monthly workload breakdown</h2>
    {report.lines.map((line, i) => <section key={i} className="space-y-2 rounded-xl border bg-card p-5">
      <h3 className="text-base font-semibold">{i+1}. {line.current}</h3>
      <p className="text-muted-foreground">{groupDigits(String(line.requests))} requests · {line.input} input / {line.output} output tokens per request</p>
      <p>{line.selected.length ? "Plan · " + line.selected.map(item => item.model + " (" + groupDigits(String(item.requests)) + " requests)").join(" + ")
        : "No cheaper qualifying plan. Review quality requirements."}</p>
      <p className="amount">{dollars(line.baseline)} → {dollars(line.optimized)} · <span className="text-savings">{dollars(line.monthly)} saved</span></p>
      <p className="caption">Includes {dollars(line.caching)} from caching and {dollars(line.batching)} from batching.</p>
    </section>)}
    <p className="text-muted-foreground">Assumed cache hits {report.policy.cacheHitPercent}% · Routing share {report.policy.routePercent}% · Storage {report.policy.storageHours} hours · DeepSeek {report.policy.deepSeekPeriod}</p>
    <ShareLink url={report.url} />
    <a className="primary" href="/analyzer">Analyze your own workload</a>
  </>;
}

export default function Page(props: Props) {
  return <main className="shell analyzer flex-1 space-y-6 py-12" id="main">
    <Suspense fallback={<p role="status">Loading saved report…</p>}><Saved {...props} /></Suspense>
  </main>;
}
