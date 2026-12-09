import * as React from "react";
import { cn } from "@/lib/utils";

/* ---------- ProgressBar ---------- */
interface ProgressBarProps {
  used: number;
  limit: number;
  className?: string;
}

export function ProgressBar({ used, limit, className }: ProgressBarProps) {
  const pct =
    limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  const isFull = used >= limit;
  const isHigh = !isFull && pct >= 80;

  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div className="w-20 h-1.5 rounded-full bg-surface-2 overflow-hidden flex-shrink-0">
        <div
          className={cn(
            "h-full rounded-full transition-all",
            isFull ? "bg-danger" : isHigh ? "bg-warning" : "bg-accent"
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-xs font-mono tabular-nums font-medium text-foreground whitespace-nowrap">
        {used}/{limit}
      </span>
    </div>
  );
}

/* ---------- StatCard ---------- */
interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  tone?: "default" | "warning" | "danger" | "success";
}

const statTones: Record<NonNullable<StatCardProps["tone"]>, string> = {
  default: "text-foreground",
  warning: "text-warning",
  danger: "text-danger",
  success: "text-success",
};

export function StatCard({
  label,
  value,
  hint,
  tone = "default",
}: StatCardProps) {
  return (
    <div className="bg-surface rounded-lg border border-border px-4 py-3.5">
      <p className="text-xs font-medium text-muted">{label}</p>
      <p
        className={cn(
          "text-2xl font-semibold font-mono tabular-nums mt-1",
          statTones[tone]
        )}
      >
        {value}
      </p>
      {hint && <p className="text-[11px] text-faint mt-0.5">{hint}</p>}
    </div>
  );
}

/* ---------- Skeleton ---------- */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-md bg-surface-2", className)}
    />
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="bg-surface rounded-lg border border-border overflow-hidden p-4 space-y-3">
      <Skeleton className="h-9 w-full" />
      {Array.from({ length: rows }).map((_, idx) => (
        <Skeleton key={idx} className="h-12 w-full" />
      ))}
    </div>
  );
}

/* ---------- AsinPill (Regular font + highlighted background) ---------- */
export function AsinPill({ asin }: { asin: string }) {
  return (
    <span className="inline-block font-mono font-normal text-xs sm:text-sm bg-accent-soft text-accent px-2 py-0.5 rounded-sm border border-border">
      {asin}
    </span>
  );
}
