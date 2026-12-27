import { TableSkeleton } from "@/components/ui/data-table";

export default function EmployeeLoading() {
  return (
    <div className="space-y-6">
      <div className="h-8 w-48 rounded-md bg-surface-2 animate-pulse" />
      <TableSkeleton rows={6} />
    </div>
  );
}
