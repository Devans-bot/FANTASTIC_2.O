import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  error?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, error = false, children, ...props }, ref) => {
    return (
      <div className="relative">
        <select
          ref={ref}
          aria-invalid={error || undefined}
          className={cn(
            "h-11 w-full appearance-none rounded-md border bg-surface pl-3.5 pr-10 text-sm text-foreground transition-colors",
            "hover:border-border-strong",
            "focus:outline-none focus:border-accent focus:ring-[3px] focus:ring-ring",
            "disabled:bg-surface-2 disabled:text-muted disabled:cursor-not-allowed",
            error
              ? "border-danger focus:border-danger focus:ring-danger/25"
              : "border-border",
            className
          )}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="w-4 h-4 text-muted absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
        />
      </div>
    );
  }
);
Select.displayName = "Select";
