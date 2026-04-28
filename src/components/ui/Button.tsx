import { type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "ghost" | "outline" | "danger";
type Size = "sm" | "md" | "lg";

export default function Button({
  className,
  variant = "primary",
  size = "md",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--a-0))] focus-visible:ring-offset-2 focus-visible:ring-offset-[rgb(var(--bg-0))]",
        size === "sm" && "px-3 py-1.5 text-xs rounded-lg",
        size === "lg" && "px-5 py-3 text-base rounded-2xl",
        variant === "primary" &&
          "border-transparent bg-[rgb(var(--a-0))] text-[rgb(var(--bg-0))] hover:brightness-110 active:brightness-95",
        variant === "ghost" &&
          "border-transparent bg-transparent text-[rgb(var(--fg-0))] hover:bg-white/5 active:bg-white/10",
        variant === "outline" &&
          "border-white/10 bg-white/0 text-[rgb(var(--fg-0))] hover:bg-white/5 active:bg-white/10",
        variant === "danger" &&
          "border-transparent bg-[rgb(var(--bad))] text-[rgb(var(--bg-0))] hover:brightness-110 active:brightness-95",
        className,
      )}
      {...props}
    />
  );
}

