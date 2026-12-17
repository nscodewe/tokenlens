import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type ButtonLinkProps = ComponentProps<typeof Link> & {
  variant?: "primary" | "outline";
};

export function ButtonLink({ variant = "primary", className, ...props }: ButtonLinkProps) {
  return (
    <Link
      data-slot="button"
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-3 rounded-lg border font-semibold transition-colors",
        variant === "primary"
          ? "min-h-13 border-primary bg-action px-6 text-base text-primary-foreground shadow-[inset_0_1px_0_#ffffff24] hover:bg-indigo-600"
          : "min-h-10 border-white/20 bg-white/4 px-4 text-sm hover:border-indigo-300/60 hover:bg-primary/10",
        className,
      )}
      {...props}
    />
  );
}
