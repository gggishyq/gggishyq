import { type HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export default function Badge({
  className,
  tone = "neutral",
  ...props
}: HTMLAttributes<HTMLSpanElement> & { tone?: "neutral" | "a0" | "a1" | "bad" }) {
  const toneClass =
    tone === "a0"
      ? "border-[rgba(var(--a-0),0.35)] bg-[rgba(var(--a-0),0.12)] text-[rgb(var(--a-0))]"
      : tone === "a1"
        ? "border-[rgba(var(--a-1),0.35)] bg-[rgba(var(--a-1),0.10)] text-[rgb(var(--a-1))]"
        : tone === "bad"
          ? "border-[rgba(var(--bad),0.35)] bg-[rgba(var(--bad),0.10)] text-[rgb(var(--bad))]"
          : "border-white/10 bg-white/5 text-white/80";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium",
        toneClass,
        className,
      )}
      {...props}
    />
  );
}

