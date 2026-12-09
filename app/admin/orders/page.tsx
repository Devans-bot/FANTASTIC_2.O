import { Suspense } from "react";
import Link from "next/link";
import { AlertCircle, Plus } from "lucide-react";
import FilterBar from "@/components/admin/FilterBar";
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
            All Orders
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Manage ASIN order targets and submission limits.
          </p>
        </div>

        <div className="flex flex-col sm:items-end gap-2 w-full sm:w-auto">
          <Link
            href="/admin/orders/new"
            className="w-full sm:w-auto inline-flex items-center justify-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            Create New ASIN Order
          </Link>
          <Link
            href="/admin/schema"
            className="w-full sm:w-auto inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            Article Schema Management
          </Link>
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>Failed to load orders: {error}</span>
        </div>
      ) : (
        <Suspense
          fallback={
            <div className="bg-white rounded-lg border border-gray-200 p-8 text-center text-sm text-gray-500">
              Loading orders...
            </div>
          }
        >
          <FilterBar
            orders={ordersRes.data}
            brands={brandsRes.data}
            products={productsRes.data}
          />
        </Suspense>
      )}
    </div>
  );
}
