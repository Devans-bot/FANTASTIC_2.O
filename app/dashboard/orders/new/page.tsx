import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle, ArrowLeft } from "lucide-react";
import OrderForm from "@/components/buyer/OrderForm";
import { getBrands, getFormOptions } from "@/lib/queries/buyer";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function NewBuyerOrderPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [brandsRes, platformsRes, dealTypesRes, managersRes] =
    await Promise.all([
      getBrands(supabase),
      getFormOptions(supabase, "platform"),
      getFormOptions(supabase, "deal_type"),
      getFormOptions(supabase, "manager"),
    ]);

  const error =
    brandsRes.error ||
    platformsRes.error ||
    dealTypesRes.error ||
    managersRes.error;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
            Add New Order
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Enter the order information below to submit it for approval.
          </p>
        </div>
        <Link
          href="/dashboard"
          className="inline-flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-800"
        >
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Dashboard
        </Link>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>Failed to load order options: {error}</span>
        </div>
      ) : (
        <OrderForm
          userId={user.id}
          brands={brandsRes.data}
          platforms={platformsRes.data}
          dealTypes={dealTypesRes.data}
          managers={managersRes.data}
        />
      )}
    </div>
  );
}
