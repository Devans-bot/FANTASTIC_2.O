import { redirect } from "next/navigation";
import { AlertCircle } from "lucide-react";
import EmployeeManager from "@/components/admin/employees/EmployeeManager";
import PageHeader from "@/components/layout/PageHeader";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthContext } from "@/lib/supabase/auth";
import type { ActivityLogItem, EmployeeProfile } from "@/types/db";

export const dynamic = "force-dynamic";

export default async function AdminEmployeesPage() {
  const auth = await getAuthContext();
  if (!auth) {
    redirect("/login");
  }
  if (auth.role !== "admin") {
    redirect(auth.role === "employee" ? "/employee/orders" : "/dashboard");
  }

  let employees: EmployeeProfile[] = [];
  let activityLogs: ActivityLogItem[] = [];
  let activityLogMigrationNeeded = false;
  let error: string | null = null;

  try {
    const adminSupabase = createAdminClient();
    const [empRes, logsRes, authUsersRes] = await Promise.all([
      adminSupabase
        .from("profiles")
        .select("id, email, full_name, created_at")
        .eq("role", "employee")
        .order("created_at", { ascending: false }),
      adminSupabase
        .from("activity_logs")
        .select(
          "id, actor_id, actor_email, actor_name, actor_role, action, order_id, asin, brand_name, product_name, order_amount, details, created_at"
        )
        .order("created_at", { ascending: false })
        .limit(200),
      adminSupabase.auth.admin.listUsers({ perPage: 1000 }),
    ]);

    const authMap = new Map<
      string,
      {
        joined_at: string | null;
        last_sign_in_at: string | null;
        last_active_at: string | null;
      }
    >();
    for (const u of authUsersRes.data?.users ?? []) {
      const metaJoined =
        typeof u.user_metadata?.joined_at === "string"
          ? u.user_metadata.joined_at
          : null;
      const metaActive =
        typeof u.user_metadata?.last_active_at === "string"
          ? u.user_metadata.last_active_at
          : null;
      authMap.set(u.id, {
        joined_at: metaJoined ?? u.last_sign_in_at ?? null,
        last_sign_in_at: u.last_sign_in_at ?? null,
        last_active_at: metaActive ?? u.last_sign_in_at ?? null,
      });
    }

    if (empRes.error) {
      error =
        empRes.error.code === "22P02"
          ? "Database migration required: please run supabase/migrations/002_employee_paid_expiry.sql in your Supabase SQL Editor to add the 'employee' role."
          : empRes.error.message;
    } else {
      employees = ((empRes.data ?? []) as EmployeeProfile[]).map((emp) => {
        const meta = authMap.get(emp.id);
        return {
          ...emp,
          joined_at: meta?.joined_at ?? null,
          last_sign_in_at: meta?.last_sign_in_at ?? null,
          last_active_at: meta?.last_active_at ?? null,
        };
      });
    }

    if (logsRes.error) {
      if (
        logsRes.error.code === "42P01" ||
        logsRes.error.message.toLowerCase().includes("activity_logs")
      ) {
        activityLogMigrationNeeded = true;
      }
    } else {
      activityLogs = (logsRes.data ?? []).map((row: any) => ({
        ...row,
        order_amount:
          row.order_amount !== null && row.order_amount !== undefined
            ? Number(row.order_amount)
            : null,
      })) as ActivityLogItem[];
    }
  } catch (err) {
    error =
      err instanceof Error
        ? err.message
        : "Failed to load employees. Ensure SUPABASE_SERVICE_ROLE_KEY is configured.";
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Employees"
        subtitle="Manage employee access and monitor staff activity logs."
      />

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md bg-danger-soft border border-danger/30 px-4 py-3 text-sm text-danger"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>Failed to load employees: {error}</span>
        </div>
      ) : (
        <EmployeeManager
          initialEmployees={employees}
          initialLogs={activityLogs}
          activityLogMigrationNeeded={activityLogMigrationNeeded}
        />
      )}
    </div>
  );
}
