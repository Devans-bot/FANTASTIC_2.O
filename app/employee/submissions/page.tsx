import { Suspense } from "react";
import { AlertCircle } from "lucide-react";
import FilterBar from "@/components/admin/FilterBar";
import PageHeader from "@/components/layout/PageHeader";
import { TableSkeleton } from "@/components/ui/data-table";
import {
  fetchAsinOrders,
  fetchBrands,
  fetchProducts,
} from "@/lib/queries/admin";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function EmployeeSubmissionsPage() {
  const supabase = await createClient();

  const [ordersRes, brandsRes, productsRes] = await Promise.all([
    fetchAsinOrders(supabase),
    fetchBrands(supabase),
    fetchProducts(supabase),
  ]);

  const error = ordersRes.error || brandsRes.error || productsRes.error;
  const fullOrders = ordersRes.data.filter(
    (o) => o.submission_count >= o.submission_limit
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Closed Orders"
        subtitle="ASIN orders that have reached their submission limit."
      />

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md bg-danger-soft border border-danger/30 px-4 py-3 text-sm text-danger"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>Failed to load closed orders: {error}</span>
        </div>
      ) : (
        <Suspense fallback={<TableSkeleton rows={5} />}>
          <FilterBar
            orders={fullOrders}
            brands={brandsRes.data}
            products={productsRes.data}
            basePath="/employee"
            hideBuyerContact
            emptyTitle="No closed orders yet"
            emptyDescription="ASIN orders that reach their submission limit will move here automatically."
          />
        </Suspense>
      )}
    </div>
  );
}
