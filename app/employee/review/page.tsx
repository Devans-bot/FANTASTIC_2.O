import { AlertCircle } from "lucide-react";
import ReviewOrdersTabs from "@/components/admin/orders/ReviewOrdersTabs";
import PageHeader from "@/components/layout/PageHeader";
import { fetchAdminOrders } from "@/lib/queries/admin";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function EmployeeReviewPage() {
  const supabase = await createClient();
  const [phase1Res, phase2Res] = await Promise.all([
    fetchAdminOrders(supabase, "pending", false, {
      includeBuyerContact: false,
    }),
    fetchAdminOrders(supabase, "approved", true, {
      includeBuyerContact: false,
    }),
  ]);

  const error = phase1Res.error || phase2Res.error;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Review Orders"
        subtitle="Inspect Phase 1 approvals and Phase 2 post-delivery reviews."
      />

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md bg-danger-soft border border-danger/30 px-4 py-3 text-sm text-danger"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>Failed to load review orders: {error}</span>
        </div>
      ) : (
        <ReviewOrdersTabs
          phase1Orders={phase1Res.data}
          phase2Orders={phase2Res.data}
          hideBuyerContact
        />
      )}
    </div>
  );
}
