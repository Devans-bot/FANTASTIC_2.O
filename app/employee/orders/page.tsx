import { Suspense } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Layers,
  Package,
  Plus,
  SlidersHorizontal,
  Tag,
} from "lucide-react";
import FilterBar from "@/components/admin/FilterBar";
import PageHeader from "@/components/layout/PageHeader";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TableSkeleton } from "@/components/ui/data-table";
import {
  fetchApprovedPhase1AsinIds,
  fetchAsinOrders,
  fetchBrands,
  fetchProducts,
} from "@/lib/queries/admin";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function EmployeeOrdersPage() {
  const supabase = await createClient();

  const [ordersRes, brandsRes, productsRes, approvedPhase1AsinIds] =
    await Promise.all([
      fetchAsinOrders(supabase),
      fetchBrands(supabase),
      fetchProducts(supabase),
      fetchApprovedPhase1AsinIds(supabase),
    ]);

  const error = ordersRes.error || brandsRes.error || productsRes.error;
  const openOrders = ordersRes.data.filter(
    (o) => o.submission_count < o.submission_limit
  );
  const closedCount = ordersRes.data.length - openOrders.length;
  const activeBrandsCount = brandsRes.data.filter((b) => !b.is_hidden).length;
  const openSlotsRemaining = openOrders.reduce(
    (sum, o) => sum + Math.max(0, o.submission_limit - o.submission_count),
    0
  );

  return (
    <div className="space-y-8">
      <PageHeader
        title="All Orders"
        subtitle="Manage active ASIN order targets and submission limits."
        actions={
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
            <Link
              href="/employee/schema"
              className={buttonClasses({
                variant: "secondary",
                className: "w-full sm:w-auto",
              })}
            >
              <SlidersHorizontal className="w-4 h-4" />
              Form Data Editor
            </Link>
            <Link
              href="/employee/orders/new"
              className={buttonClasses({
                variant: "primary",
                className: "w-full sm:w-auto",
              })}
            >
              <Plus className="w-4 h-4" />
              New Order Limit
            </Link>
          </div>
        }
      />

      {!error && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-5 flex items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <p className="text-xs font-medium text-muted">Open ASINs</p>
              <p className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                {openOrders.length}
              </p>
              <p className="text-xs text-faint">Accepting orders</p>
            </div>
            <div className="w-9 h-9 rounded-md bg-accent-soft text-accent flex items-center justify-center flex-shrink-0">
              <Package className="w-4 h-4" />
            </div>
          </Card>

          <Link href="/employee/submissions" className="block group">
            <Card
              className="p-5 flex items-start justify-between gap-3 h-full transition-colors group-hover:border-border-strong group-hover:bg-surface-2/40"
            >
              <div className="space-y-1 min-w-0">
                <p className="text-xs font-medium text-muted">Closed ASINs</p>
                <p className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                  {closedCount}
                </p>
                <p className="text-xs text-faint group-hover:text-accent transition-colors">
                  Limit reached →
                </p>
              </div>
              <div className="w-9 h-9 rounded-md bg-success-soft text-success flex items-center justify-center flex-shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </Card>
          </Link>

          <Card className="p-5 flex items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <p className="text-xs font-medium text-muted">Open Slots</p>
              <p className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                {openSlotsRemaining}
              </p>
              <p className="text-xs text-faint">Remaining capacity</p>
            </div>
            <div className="w-9 h-9 rounded-md bg-info-soft text-info flex items-center justify-center flex-shrink-0">
              <Layers className="w-4 h-4" />
            </div>
          </Card>

          <Card className="p-5 flex items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <p className="text-xs font-medium text-muted">Active Brands</p>
              <p className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                {activeBrandsCount}
              </p>
              <p className="text-xs text-faint">
                {brandsRes.data.length} total brands
              </p>
            </div>
            <div className="w-9 h-9 rounded-md bg-surface-2 text-muted flex items-center justify-center flex-shrink-0">
              <Tag className="w-4 h-4" />
            </div>
          </Card>
        </div>
      )}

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
            basePath="/employee"
            hideBuyerContact
            approvedPhase1AsinIds={approvedPhase1AsinIds}
            emptyTitle="No open ASIN orders"
            emptyDescription="Create a New Order Limit or check Closed Orders for full-limit ASINs."
          />
        </Suspense>
      )}
    </div>
  );
}
