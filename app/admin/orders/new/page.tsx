import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle, ArrowLeft } from "lucide-react";
import SubmissionOrderForm from "@/components/admin/v22/SubmissionOrderForm";
import { fetchSchemaHierarchy } from "@/lib/queries/admin";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function NewAsinOrderPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: brands, error } = await fetchSchemaHierarchy(supabase);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/orders"
          className="inline-flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-800"
        >
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to All Orders
        </Link>
        <Link
          href="/admin/schema"
          className="text-sm font-medium text-gray-600 hover:text-gray-900"
        >
          Article Schema Management
        </Link>
      </div>

      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
          Create New ASIN Order
        </h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Select or add a brand, product, and unique ASIN with a submission
          limit.
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>Failed to load brands and products: {error}</span>
        </div>
      ) : (
        <SubmissionOrderForm
          initialBrands={brands}
          currentUserId={user.id}
        />
      )}
    </div>
  );
}
