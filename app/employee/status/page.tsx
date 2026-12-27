import { AlertCircle } from "lucide-react";
import StatusOrdersTabs from "@/components/admin/orders/StatusOrdersTabs";
import PageHeader from "@/components/layout/PageHeader";
import { fetchAdminOrders } from "@/lib/queries/admin";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function EmployeeStatusPage() {
  const supabase = await createClient();
  const [phase1ApprovedRes, bothPhaseUnpaidRes, paidRes, rejectedRes] =
    await Promise.all([
      fetchAdminOrders(supabase, "approved", false, {
        includeBuyerContact: false,
      }),
      fetchAdminOrders(supabase, "completed", false, {
        includeBuyerContact: false,
        isPaidFilter: false,
      }),
      fetchAdminOrders(supabase, "completed", false, {
        includeBuyerContact: false,
        isPaidFilter: true,
      }),
      fetchAdminOrders(supabase, "rejected", false, {
        includeBuyerContact: false,
      }),
    ]);

  const error =
    phase1ApprovedRes.error ||
    bothPhaseUnpaidRes.error ||
    paidRes.error ||
    rejectedRes.error;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Status"
        subtitle="Filter Approved (Phase 1 / Both Phases), Paid, and Rejected orders, and track 90-day auto-expiry."
      />

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md bg-danger-soft border border-danger/30 px-4 py-3 text-sm text-danger"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>Failed to load order status: {error}</span>
        </div>
      ) : (
        <StatusOrdersTabs
          initialPhase1Approved={phase1ApprovedRes.data}
          initialBothPhaseApproved={bothPhaseUnpaidRes.data}
          initialPaidOrders={paidRes.data}
          initialRejectedOrders={rejectedRes.data}
          hideBuyerContact
        />
      )}
    </div>
  );
}
