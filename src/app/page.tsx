import { ReportPreview } from "@/components/landing/report-preview";
import { AnalyzeLink } from "@/components/landing/site-chrome";
import { Providers, HowItWorks, Features, Faq } from "@/components/landing/sections";

export default function Home() {
  return (
    <main id="main" className="overflow-clip">
      <section className="shell grid grid-cols-1 items-center gap-12 py-14 sm:py-18 lg:grid-cols-[minmax(0,0.91fr)_minmax(0,1.09fr)] lg:gap-10 lg:py-20 xl:gap-16">
        <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
          <p className="flex items-center gap-3 font-mono text-xs font-medium tracking-[0.13em] text-indigo-300 uppercase">
            <span className="h-0.5 w-7 bg-primary" /> LLM cost intelligence
          </p>
          <h1 className="mt-6 text-[clamp(2.75rem,11vw,4.5rem)] leading-[1.035] font-semibold tracking-[-0.06em] lg:text-[clamp(3.75rem,5.65vw,5rem)]">
            Your AI bill<br /> shouldn&apos;t be<br /> <span className="text-chart-1">this high.</span>
          </h1>
          <p className="mt-6 mb-8 max-w-[28rem] text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
            See how TokenLens can match tasks to lower-cost models and flag unused discounts for prompt caching and batch processing.
          </p>
          <AnalyzeLink />
        </div>
        <ReportPreview />
      </section>
      <Providers />
      <HowItWorks />
      <Features />
      <Faq />
      <section className="flex flex-col items-center gap-8 border-t bg-muted px-5 py-20 text-center sm:py-24">
        <h2 className="section-title">Where could you cut your AI bill?</h2>
        <AnalyzeLink />
      </section>
    </main>
  );
}
