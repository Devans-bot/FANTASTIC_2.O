import * as React from "react";
import { cn } from "@/lib/utils";

interface FormFieldProps {
  id: string;
  label: string;
  required?: boolean;
  helperText?: string;
  error?: string | null;
  className?: string;
  labelRight?: React.ReactNode;
  children: React.ReactNode;
}

export function FormField({
  id,
  label,
  required = false,
  helperText,
  error,
  className,
  labelRight,
  children,
}: FormFieldProps) {
  const helperId = helperText ? `${id}-helper` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="block text-[13px] font-medium text-foreground"
        >
          {label}
          {required && (
            <span className="text-accent ml-0.5" aria-hidden="true">
              *
            </span>
          )}
        </label>
        {labelRight}
      </div>

      {children}

      {helperText && !error && (
        <p id={helperId} className="text-[12px] text-muted">
          {helperText}
        </p>
      )}

      {error && (
        <p id={errorId} role="alert" className="text-[12px] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
