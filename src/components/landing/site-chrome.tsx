import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, ShieldCheck } from "lucide-react";
import mark from "@/app/icon.svg";
import { ButtonLink } from "@/components/ui/button";

export function Wordmark() {
  return (
    <Link href="/" className="inline-flex items-center gap-2 text-lg min-[360px]:text-[22px] font-semibold tracking-[-0.045em]">
      <Image src={mark} width={34} height={34} alt="" unoptimized />
      TokenLens
    </Link>
  );
}

export function SiteHeader() {
  return (
    <header className="border-b border-white/8">
      <a href="#main" className="sr-only focus:fixed focus:top-4 focus:left-4 focus:z-10 focus:not-sr-only focus:bg-card focus:p-3">
        Skip to content
      </a>
      <nav aria-label="Main" className="shell flex flex-wrap items-center justify-between gap-y-2 py-3 sm:min-h-20">
        <Wordmark />
        <div className="order-last flex w-full justify-center gap-8 text-sm font-medium text-muted-foreground sm:order-none sm:ml-auto sm:mr-9 sm:w-auto">
          <Link className="py-2 hover:text-white" href="/#how-it-works">How it works</Link>
          <Link className="py-2 hover:text-white" href="/#faq">FAQ</Link>
        </div>
        <ButtonLink href="/analyzer" variant="outline" className="gap-1.5 px-2 max-[360px]:text-[11px] text-xs sm:gap-2 sm:px-4 sm:text-sm">
          Analyze Workload <ArrowUpRight aria-hidden size={16} />
        </ButtonLink>
      </nav>
    </header>
  );
}

export function AnalyzeLink() {
  return (
    <div className="flex flex-col items-center gap-3.5 sm:flex-row sm:gap-5 lg:max-xl:flex-col lg:max-xl:items-start lg:max-xl:gap-3.5">
      <ButtonLink href="/analyzer">
        Analyze my AI costs <ArrowRight aria-hidden size={19} />
      </ButtonLink>
      <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <ShieldCheck aria-hidden size={16} /> No account required
      </span>
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="shell flex flex-wrap items-center justify-between gap-5 py-8">
        <Wordmark />
        <a href="#top" className="inline-flex items-center gap-2 py-2 text-sm text-muted-foreground hover:text-white">
          Back to top <ArrowRight aria-hidden size={16} className="-rotate-90" />
        </a>
      </div>
    </footer>
  );
}
