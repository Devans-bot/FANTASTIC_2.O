import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle, ArrowLeft } from "lucide-react";
import SchemaManager from "@/components/admin/schema/SchemaManager";
import { fetchSchemaHierarchy } from "@/lib/queries/admin";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminSchemaPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: brands, error } = await fetchSchemaHierarchy(supabase);

  return (
    <div className="space-y-4">
      <div>
        <Link
          href="/admin/orders"
          className="inline-flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-800"
        >
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to All Orders
        </Link>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>Failed to load schema from database: {error}</span>
        </div>
      ) : (
        <SchemaManager initialBrands={brands} currentUserId={user.id} />
      )}
    </div>
  );
}
