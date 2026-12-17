import type { Metadata } from "next";
import { ArrowLeft, ChartNoAxesCombined } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Workload analyzer in development",
  description: "The TokenLens analyzer is under development. Explore the illustrative report in the meantime.",
  robots: { index: false },
};

export default function AnalyzerPage() {
  return (
    <main id="main" className="shell flex flex-1 flex-col items-center justify-center gap-6 py-24 text-center">
      <ChartNoAxesCombined aria-hidden className="text-indigo-300" size={42} />
      <h1 className="section-title max-w-xl">The workload analyzer is under development.</h1>
      <p className="max-w-md leading-7 text-muted-foreground">
        Workload analysis isn’t available yet. Explore the sample report to see how a cost review will work.
      </p>
      <ButtonLink href="/#report" variant="outline">
        <ArrowLeft aria-hidden size={16} /> View sample report
      </ButtonLink>
    </main>
  );
}
