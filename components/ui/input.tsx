"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
  leftIcon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", error = false, leftIcon, ...props }, ref) => {
    const [showPassword, setShowPassword] = React.useState(false);
    const isPassword = type === "password";
    const resolvedType = isPassword && showPassword ? "text" : type;

    return (
      <div className="relative flex items-center">
        {leftIcon && (
          <span className="absolute left-3.5 text-faint pointer-events-none inline-flex items-center">
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          type={resolvedType}
          aria-invalid={error || undefined}
          className={cn(
            "h-11 w-full rounded-md border bg-surface px-3.5 text-sm text-foreground placeholder:text-faint transition-colors",
            "hover:border-border-strong",
            "focus:outline-none focus:border-accent focus:ring-[3px] focus:ring-ring",
            "disabled:bg-surface-2 disabled:text-muted disabled:cursor-not-allowed",
            error
              ? "border-danger focus:border-danger focus:ring-danger/25"
              : "border-border",
            leftIcon ? "pl-10" : "",
            isPassword ? "pr-11" : "",
            className
          )}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            title={showPassword ? "Hide password" : "Show password"}
            className="absolute right-2 p-2 rounded-sm text-muted hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {showPassword ? (
              <EyeOff className="w-4 h-4" />
            ) : (
              <Eye className="w-4 h-4" />
            )}
          </button>
        )}
      </div>
    );
  }
);
Input.displayName = "Input";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, error = false, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        aria-invalid={error || undefined}
        className={cn(
          "min-h-[96px] w-full rounded-md border bg-surface px-3.5 py-2.5 text-sm text-foreground placeholder:text-faint transition-colors",
          "hover:border-border-strong",
          "focus:outline-none focus:border-accent focus:ring-[3px] focus:ring-ring",
          "disabled:bg-surface-2 disabled:text-muted disabled:cursor-not-allowed",
          error
            ? "border-danger focus:border-danger focus:ring-danger/25"
            : "border-border",
          className
        )}
        {...props}
      />
    );
  }
);
Textarea.displayName = "Textarea";
