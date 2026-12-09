"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

interface NumberStepperProps {
  id?: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  disabled?: boolean;
  className?: string;
}

export function NumberStepper({
  id = "number-stepper",
  value,
  onChange,
  min = 1,
  disabled = false,
  className,
}: NumberStepperProps) {
  const handleDecrement = () => {
    if (disabled) return;
    onChange(Math.max(min, value - 1));
  };

  const handleIncrement = () => {
    if (disabled) return;
    onChange(Math.max(min, value + 1));
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw === "") {
      onChange(min);
      return;
    }
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isNaN(parsed)) {
      onChange(Math.max(min, parsed));
    }
  };

  return (
    <div
      className={cn(
        "inline-flex h-11 items-center rounded-md border border-border bg-surface hover:border-border-strong focus-within:border-accent focus-within:ring-[3px] focus-within:ring-ring",
        disabled && "bg-surface-2 opacity-60 cursor-not-allowed",
        className
      )}
    >
      <button
        type="button"
        onClick={handleDecrement}
        disabled={disabled || value <= min}
        aria-label="Decrease value"
        className="h-full px-3.5 text-muted hover:bg-surface-2 hover:text-foreground disabled:opacity-40 disabled:cursor-not-allowed rounded-l-md border-r border-border focus:outline-none"
      >
        <Minus className="w-4 h-4" />
      </button>

      <input
        id={id}
        type="number"
        min={min}
        disabled={disabled}
        value={value}
        onChange={handleInputChange}
        aria-label="Submission limit"
        className="w-20 h-full text-center text-sm font-mono tabular-nums font-medium bg-transparent text-foreground focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
      />

      <button
        type="button"
        onClick={handleIncrement}
        disabled={disabled}
        aria-label="Increase value"
        className="h-full px-3.5 text-muted hover:bg-surface-2 hover:text-foreground disabled:opacity-40 disabled:cursor-not-allowed rounded-r-md border-l border-border focus:outline-none"
      >
        <Plus className="w-4 h-4" />
      </button>
    </div>
  );
}
