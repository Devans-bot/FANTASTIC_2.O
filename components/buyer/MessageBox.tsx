import Link from "next/link";
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  Sparkles,
} from "lucide-react";
import { formatDate } from "@/lib/format";
import type { BuyerOrderSummary } from "@/types/db";

interface MessageBoxProps {
  orders?: BuyerOrderSummary[];
}

export default function MessageBox({ orders = [] }: MessageBoxProps) {
  const phase2Unlocked = orders.filter(
    (o) => o.status === "approved" && !o.phase2_submitted_at
  );
  const phase2PendingReview = orders.filter(
    (o) => o.status === "approved" && Boolean(o.phase2_submitted_at)
  );
  const recentCompleted = orders.filter((o) => o.status === "completed");
  const recentPending = orders.filter((o) => o.status === "pending");

  const notifications = [
    ...phase2Unlocked.map((o) => ({
      id: `p2-ready-${o.id}`,
      orderId: o.id,
      tone: "action" as const,
      title: `Phase 2 unlocked for ${o.asin}`,
      detail: `${o.brand_name} · ${o.product_wanted_name} — Phase 1 approved. Submit post-delivery details now.`,
      date: o.approved_at ?? o.submitted_at,
    })),
    ...phase2PendingReview.map((o) => ({
      id: `p2-review-${o.id}`,
      orderId: o.id,
      tone: "info" as const,
      title: `Phase 2 under review for ${o.asin}`,
      detail: `${o.brand_name} · ${o.product_wanted_name} — Waiting for admin Phase 2 review.`,
      date: o.phase2_submitted_at ?? o.submitted_at,
    })),
    ...recentCompleted.slice(0, 3).map((o) => ({
      id: `done-${o.id}`,
      orderId: o.id,
      tone: "success" as const,
      title: `Order ${o.asin} completed`,
      detail: `${o.brand_name} · ${o.product_wanted_name} — All phases completed.`,
      date: o.completed_at ?? o.submitted_at,
    })),
    ...recentPending.slice(0, 2).map((o) => ({
      id: `p1-pending-${o.id}`,
      orderId: o.id,
      tone: "muted" as const,
      title: `Phase 1 pending approval for ${o.asin}`,
      detail: `${o.brand_name} · ${o.product_wanted_name} — Submitted on ${formatDate(o.submitted_at)}.`,
      date: o.submitted_at,
    })),
  ].slice(0, 5);

  return (
    <section
      aria-label="Messages"
      className="bg-white rounded-lg border border-gray-200 shadow-sm p-4 sm:p-5 space-y-3"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center flex-shrink-0">
            <Bell className="w-4 h-4" />
          </div>
          <h2 className="text-sm font-semibold text-gray-900">Messages</h2>
        </div>

        {phase2Unlocked.length > 0 && (
          <span className="inline-flex items-center rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-800">
            {phase2Unlocked.length} Phase 2 ready
          </span>
        )}
      </div>

      {notifications.length === 0 ? (
        <p className="text-sm text-gray-500 pl-10">No messages yet</p>
      ) : (
        <ul className="divide-y divide-gray-100 border-t border-gray-100">
          {notifications.map((n) => (
            <li key={n.id}>
              <Link
                href={`/dashboard/orders/${n.orderId}`}
                className="flex items-start justify-between gap-3 py-2.5 px-2 -mx-2 rounded-md hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  {n.tone === "action" ? (
                    <Sparkles className="w-4 h-4 text-indigo-600 mt-0.5 flex-shrink-0" />
                  ) : n.tone === "success" ? (
                    <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                  ) : (
                    <Clock className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {n.title}
                    </p>
                    <p className="text-xs text-gray-500 truncate">{n.detail}</p>
                  </div>
                </div>
                <span className="inline-flex items-center text-xs font-medium text-indigo-600 flex-shrink-0 mt-0.5">
                  Open <ArrowRight className="w-3 h-3 ml-0.5" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
