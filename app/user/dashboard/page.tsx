"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  Lock,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  getUserDashboardData,
  type UserAssignedForm,
  type UserDashboardOrder,
} from "./actions";

function statusBadge(status: UserDashboardOrder["status"]) {
  if (status === "approved") {
    return <Badge variant="success">approved</Badge>;
  }
  if (status === "rejected") {
    return <Badge variant="destructive">rejected</Badge>;
  }
  return <Badge variant="warning">pending</Badge>;
}

export default function UserDashboardPage() {
  const [userEmail, setUserEmail] = useState<string>("");
  const [assignedForms, setAssignedForms] = useState<UserAssignedForm[]>([]);
  const [orders, setOrders] = useState<UserDashboardOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setLoadError(null);
      const res = await getUserDashboardData();
      if (res.error) {
        setLoadError(res.error);
      } else {
        setUserEmail(res.userEmail ?? "");
        setAssignedForms(res.assignedForms ?? []);
        setOrders(res.orders ?? []);
      }
      setLoading(false);
    }
    load();
  }, []);

  const pendingOrders = orders.filter((o) => !o.isCompleted);
  const completedOrders = orders.filter((o) => o.isCompleted);

  const renderOrderCard = (order: UserDashboardOrder) => (
    <Link
      key={order.id}
      href={`/user/orders/${order.id}`}
      className="block bg-white rounded-lg border border-gray-200 shadow-sm hover:border-indigo-300 hover:shadow transition-all p-5 space-y-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-gray-900 truncate">
            {order.form_name}
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Submitted {new Date(order.created_at).toLocaleDateString()}
          </p>
        </div>
        {statusBadge(order.status)}
      </div>

      {/* Progress Indicator */}
      <div className="flex flex-wrap items-center gap-3 text-xs pt-2 border-t border-gray-100">
        <span className="inline-flex items-center gap-1 text-green-700 font-medium">
          <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
          Stage 1 {order.stage1Done ? "done" : "pending"}
        </span>

        {order.stage2Enabled && (
          <span
            className={`inline-flex items-center gap-1 font-medium ${
              order.stage2Done
                ? "text-green-700"
                : order.status === "approved"
                ? "text-amber-700"
                : "text-gray-500"
            }`}
          >
            {order.stage2Done ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
            ) : order.status === "approved" ? (
              <Clock className="w-3.5 h-3.5 text-amber-600" />
            ) : (
              <Lock className="w-3.5 h-3.5 text-gray-400" />
            )}
            {order.stage2Done
              ? "Stage 2 done"
              : order.status === "approved"
              ? "Stage 2 ready"
              : "Stage 2 locked"}
          </span>
        )}

        <span className="ml-auto inline-flex items-center text-indigo-600 font-medium">
          Open <ArrowRight className="w-3.5 h-3.5 ml-1" />
        </span>
      </div>
    </Link>
  );

  return (
    <div className="space-y-8">
      {loadError && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded text-sm">
          {loadError}
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-lg border border-gray-200 p-8 text-center text-gray-500">
          Loading your dashboard...
        </div>
      ) : (
        <>
          {/* New Forms */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-600" />
                <h1 className="text-lg font-bold text-gray-900">
                  New Forms ({assignedForms.length})
                </h1>
              </div>
              {userEmail && (
                <span className="text-xs text-gray-500">
                  Signed in as <span className="font-medium text-gray-700">{userEmail}</span>
                </span>
              )}
            </div>

            {assignedForms.length === 0 ? (
              <div className="bg-white rounded-lg border border-gray-200 p-6 text-sm text-gray-500 text-center">
                No new forms assigned to you yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {assignedForms.map((form) => {
                  const isFull = form.submitted_count >= form.submission_limit;
                  return (
                    <div
                      key={form.id}
                      className="bg-white rounded-lg border border-gray-200 shadow-sm p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="text-base font-semibold text-gray-900 truncate">
                            {form.name}
                          </h3>
                          <p className="text-xs font-mono text-gray-500 mt-0.5">
                            {form.id} · Sent{" "}
                            {new Date(form.assigned_at).toLocaleDateString()}
                          </p>
                        </div>
                        <Badge variant={isFull ? "destructive" : "success"}>
                          {isFull ? "Full" : "Open"}
                        </Badge>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                        <span className="text-xs text-gray-500">
                          Slots: {form.submitted_count} /{" "}
                          {form.submission_limit}
                        </span>
                        <Link
                          href={`/f/${form.id}`}
                          className="inline-flex items-center px-3 py-1.5 rounded-md text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700"
                        >
                          Open Form <ArrowRight className="w-3.5 h-3.5 ml-1" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Pending Orders */}
          <section className="space-y-4">
            <h2 className="text-lg font-bold text-gray-900">
              Pending Orders ({pendingOrders.length})
            </h2>

            {pendingOrders.length === 0 ? (
              <div className="bg-white rounded-lg border border-gray-200 p-6 text-sm text-gray-500 text-center">
                No pending orders.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pendingOrders.map(renderOrderCard)}
              </div>
            )}
          </section>

          {/* Completed Orders */}
          <section className="space-y-4">
            <h2 className="text-lg font-bold text-gray-900">
              Completed Orders ({completedOrders.length})
            </h2>

            {completedOrders.length === 0 ? (
              <div className="bg-white rounded-lg border border-gray-200 p-6 text-sm text-gray-500 text-center">
                No completed orders yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {completedOrders.map(renderOrderCard)}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
