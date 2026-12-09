import { Inbox } from "lucide-react";

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export default function EmptyState({
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="bg-surface rounded-lg border border-border p-8 sm:p-12 text-center space-y-3">
      <div className="mx-auto w-11 h-11 rounded-full bg-accent-soft flex items-center justify-center text-accent">
        <Inbox className="w-5 h-5" />
      </div>
      <h3 className="text-sm sm:text-base font-semibold text-foreground">
        {title}
      </h3>
      {description && (
        <p className="text-xs sm:text-sm text-muted max-w-md mx-auto">
          {description}
        </p>
      )}
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}
