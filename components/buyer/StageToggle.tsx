"use client";

interface StageToggleProps {
  stage: 1 | 2;
  onChange: (stage: 1 | 2) => void;
}

export default function StageToggle({ stage, onChange }: StageToggleProps) {
  return (
    <div
      role="tablist"
      aria-label="Order phase"
      className="inline-flex rounded-lg border border-border bg-surface-2 p-1"
    >
      <button
        type="button"
        role="tab"
        aria-selected={stage === 1}
        onClick={() => onChange(1)}
        className={`px-4 py-2 rounded-md text-sm font-semibold transition-all duration-150 min-h-[38px] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
          stage === 1
            ? "bg-surface text-foreground border border-border shadow-sm"
            : "border border-transparent text-muted hover:text-foreground"
        }`}
      >
        Phase 1
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={stage === 2}
        onClick={() => onChange(2)}
        className={`px-4 py-2 rounded-md text-sm font-semibold transition-all duration-150 min-h-[38px] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
          stage === 2
            ? "bg-surface text-foreground border border-border shadow-sm"
            : "border border-transparent text-muted hover:text-foreground"
        }`}
      >
        Phase 2
      </button>
    </div>
  );
}
