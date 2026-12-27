import { AlertCircle } from "lucide-react";
import ManagerManager from "@/components/admin/managers/ManagerManager";
import PageHeader from "@/components/layout/PageHeader";
import { fetchManagers } from "@/lib/queries/admin";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function EmployeeManagersPage() {
  const supabase = await createClient();
  const { data: managers, error } = await fetchManagers(supabase);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Managers"
        subtitle="Add or remove managers shown in the Buyer order dropdown, and click any manager to view their linked orders."
      />

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md bg-danger-soft border border-danger/30 px-4 py-3 text-sm text-danger"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>Failed to load managers: {error}</span>
        </div>
      ) : (
        <ManagerManager initialManagers={managers} hideBuyerContact />
      )}
    </div>
  );
}
