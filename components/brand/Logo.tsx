interface LogoProps {
  variant?: "mark" | "full";
  className?: string;
}

export function LogoMark({ className = "" }: { className?: string }) {
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`flex-shrink-0 ${className}`}
    >
      <rect width="32" height="32" rx="9" fill="var(--accent)" />
      <path
        d="M11 9h10M11 9v14M11 16h7"
        stroke="var(--accent-fg)"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="22.5" cy="22.5" r="2.2" fill="var(--accent-fg)" />
    </svg>
  );
}

export default function Logo({ variant = "full", className = "" }: LogoProps) {
  if (variant === "mark") {
    return <LogoMark className={className} />;
  }

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark />
      <span className="text-[18px] leading-none tracking-[-0.02em] select-none">
        <span className="font-semibold text-foreground">Fantastic</span>
        <span className="font-medium text-muted">_2.O</span>
      </span>
    </span>
  );
}
