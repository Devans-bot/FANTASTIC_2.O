import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle, ArrowLeft } from "lucide-react";
import SchemaManager from "@/components/admin/schema/SchemaManager";
import {
  fetchAllFormOptions,
  fetchSchemaHierarchy,
} from "@/lib/queries/admin";
import { getAuthContext } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function EmployeeSchemaPage() {
  const supabase = await createClient();
  const [auth, { data: brands, error }, { data: formOptions, error: optError }] =
    await Promise.all([
      getAuthContext(),
      fetchSchemaHierarchy(supabase),
      fetchAllFormOptions(supabase),
    ]);

  const loadError = error || optError;

  if (!auth) {
    redirect("/login");
  }

  return (
    <div className="space-y-4">
      <div>
        <Link
          href="/employee/orders"
          className="inline-flex items-center text-sm font-medium text-accent hover:text-accent-hover"
        >
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to All Orders
        </Link>
      </div>

      {loadError ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md bg-danger-soft border border-danger/30 px-4 py-3 text-sm text-danger"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>Failed to load form data from database: {loadError}</span>
        </div>
      ) : (
        <SchemaManager
          initialBrands={brands}
          initialFormOptions={formOptions}
          currentUserId={auth.userId}
        />
      )}
    </div>
  );
}
