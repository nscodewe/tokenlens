import type { Metadata } from "next";
import { Analyzer } from "@/components/analyzer/analyzer";
import "./analyzer.css";

export const metadata: Metadata = {
  title: "LLM workload analyzer",
  description: "Estimate monthly AI spend and compare model, prompt caching, batch and routing options. Calculations run in your browser.",
};

export default function AnalyzerPage() {
  return (
    <main id="main" className="shell analyzer flex-1 py-10 sm:py-14">
      <Analyzer />
    </main>
  );
}
