import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle, ArrowLeft } from "lucide-react";
import SubmissionOrderForm from "@/components/admin/v22/SubmissionOrderForm";
import PageHeader from "@/components/layout/PageHeader";
import { fetchSchemaHierarchy } from "@/lib/queries/admin";
import { getAuthContext } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function EmployeeNewAsinOrderPage() {
  const supabase = await createClient();
  const [auth, { data: brands, error }] = await Promise.all([
    getAuthContext(),
    fetchSchemaHierarchy(supabase),
  ]);

  if (!auth) {
    redirect("/login");
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/employee/orders"
          className="inline-flex items-center text-sm font-medium text-accent hover:text-accent-hover min-h-[36px]"
        >
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to All Orders
        </Link>
        <Link
          href="/employee/schema"
          className="text-sm font-medium text-muted hover:text-foreground min-h-[36px] inline-flex items-center"
        >
          Form Data Editor
        </Link>
      </div>

      <PageHeader
        title="New Order Limit"
        subtitle="Select or add a brand, product, and unique ASIN with a submission limit."
      />

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md bg-danger-soft border border-danger/30 px-4 py-3 text-sm text-danger"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>Failed to load brands and products: {error}</span>
        </div>
      ) : (
        <SubmissionOrderForm
          initialBrands={brands}
          currentUserId={auth.userId}
          basePath="/employee"
        />
      )}
    </div>
  );
}
