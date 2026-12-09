import { Loader2 } from "lucide-react";
import { Skeleton, TableSkeleton } from "@/components/ui/data-table";

export default function BuyerLoading() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm text-muted">
            <Loader2 className="w-4 h-4 animate-spin text-accent" />
            <span>Loading...</span>
          </div>
          <Skeleton className="h-7 w-40" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="h-10 w-40" />
      </div>

      <Skeleton className="h-24 w-full rounded-lg" />
      <TableSkeleton rows={4} />
    </div>
  );
}
