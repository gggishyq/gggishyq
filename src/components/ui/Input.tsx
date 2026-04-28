import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={cn(
          "h-11 w-full rounded-xl border border-white/10 bg-white/5 px-4 text-sm text-[rgb(var(--fg-0))] placeholder:text-white/35",
          "outline-none focus:border-white/20 focus:ring-2 focus:ring-[rgb(var(--a-0))]/25",
          className,
        )}
        {...props}
      />
    );
  },
);

Input.displayName = "Input";

export default Input;

