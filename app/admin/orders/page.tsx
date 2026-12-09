import { Suspense } from "react";
import Link from "next/link";
import { AlertCircle, Plus } from "lucide-react";
import FilterBar from "@/components/admin/FilterBar";
import PageHeader from "@/components/layout/PageHeader";
import { buttonClasses } from "@/components/ui/button";
import { TableSkeleton } from "@/components/ui/data-table";
import {
  fetchAsinOrders,
  fetchBrands,
  fetchProducts,
} from "@/lib/queries/admin";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const supabase = await createClient();

  const [ordersRes, brandsRes, productsRes] = await Promise.all([
    fetchAsinOrders(supabase),
    fetchBrands(supabase),
    fetchProducts(supabase),
  ]);

  const error = ordersRes.error || brandsRes.error || productsRes.error;
  const openOrders = ordersRes.data.filter(
    (o) => o.submission_count < o.submission_limit
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="All Orders"
        subtitle="Manage active ASIN order targets and submission limits."
        actions={
          <div className="flex flex-col sm:items-end gap-2 w-full sm:w-auto">
            <Link
              href="/admin/orders/new"
              className={buttonClasses({
                variant: "primary",
                className: "w-full sm:w-auto",
              })}
            >
              <Plus className="w-4 h-4" />
              New Submission Order
            </Link>
            <Link
              href="/admin/schema"
              className={buttonClasses({
                variant: "secondary",
                className: "w-full sm:w-auto",
              })}
            >
              Article Schema Management
            </Link>
          </div>
        }
      />

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md bg-danger-soft border border-danger/30 px-4 py-3 text-sm text-danger"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>Failed to load orders: {error}</span>
        </div>
      ) : (
        <Suspense fallback={<TableSkeleton rows={6} />}>
          <FilterBar
            orders={openOrders}
            brands={brandsRes.data}
            products={productsRes.data}
            emptyTitle="No open ASIN orders"
            emptyDescription="Create a New Submission Order or check Submissions for full-limit ASINs."
          />
        </Suspense>
      )}
    </div>
  );
}
