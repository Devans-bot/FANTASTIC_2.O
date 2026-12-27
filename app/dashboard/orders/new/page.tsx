import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle, ArrowLeft } from "lucide-react";
import OrderForm from "@/components/buyer/OrderForm";
import PageHeader from "@/components/layout/PageHeader";
import { getBrands, getFormOptions } from "@/lib/queries/buyer";
import { getAuthContext } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function NewBuyerOrderPage() {
  const supabase = await createClient();
  const [auth, brandsRes, platformsRes, dealTypesRes, managersRes] =
    await Promise.all([
      getAuthContext(),
      getBrands(supabase),
      getFormOptions(supabase, "platform"),
      getFormOptions(supabase, "deal_type"),
      getFormOptions(supabase, "manager"),
    ]);

  if (!auth) {
    redirect("/login");
  }

  const error =
    brandsRes.error ||
    platformsRes.error ||
    dealTypesRes.error ||
    managersRes.error;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <PageHeader
        title="Add New Order"
        subtitle="Enter the order information below to submit it for approval."
        actions={
          <Link
            href="/dashboard"
            className="inline-flex items-center text-sm font-medium text-accent hover:text-accent-hover min-h-[40px]"
          >
            <ArrowLeft className="w-4 h-4 mr-1" /> Back to Dashboard
          </Link>
        }
      />

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md bg-danger-soft border border-danger/30 px-4 py-3 text-sm text-danger"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>Failed to load order options: {error}</span>
        </div>
      ) : (
        <OrderForm
          userId={auth.userId}
          initialProfileName={auth.fullName || auth.userDisplay}
          brands={brandsRes.data}
          platforms={platformsRes.data}
          dealTypes={dealTypesRes.data}
          managers={managersRes.data}
        />
      )}
    </div>
  );
}
