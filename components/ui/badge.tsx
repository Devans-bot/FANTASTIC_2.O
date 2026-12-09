import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?:
    | "default"
    | "success"
    | "warning"
    | "destructive"
    | "info"
    | "neutral"
    | "outline";
  dot?: boolean;
}

const variantClasses: Record<NonNullable<BadgeProps["variant"]>, string> = {
  default: "bg-accent-soft text-accent border-border",
  success: "bg-success-soft text-success border-success/20",
  warning: "bg-warning-soft text-warning border-warning/20",
  destructive: "bg-danger-soft text-danger border-danger/20",
  info: "bg-info-soft text-info border-info/20",
  neutral: "bg-surface-2 text-muted border-border",
  outline: "bg-surface text-muted border-border-strong",
};

const dotClasses: Record<NonNullable<BadgeProps["variant"]>, string> = {
  default: "bg-accent",
  success: "bg-success",
  warning: "bg-warning",
  destructive: "bg-danger",
  info: "bg-info",
  neutral: "bg-muted",
  outline: "bg-muted",
};

export function Badge({
  className,
  variant = "default",
  dot = true,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-semibold leading-5 whitespace-nowrap",
        variantClasses[variant],
        className
      )}
      {...props}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={cn("w-1.5 h-1.5 rounded-full flex-shrink-0", dotClasses[variant])}
        />
      )}
      {children}
    </span>
  );
}
