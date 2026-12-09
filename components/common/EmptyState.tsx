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
    <div className="bg-white rounded-lg border border-dashed border-gray-300 p-8 sm:p-12 text-center space-y-3">
      <div className="mx-auto w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-400">
        <Inbox className="w-5 h-5" />
      </div>
      <h3 className="text-sm sm:text-base font-semibold text-gray-900">
        {title}
      </h3>
      {description && (
        <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto">
          {description}
        </p>
      )}
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}
