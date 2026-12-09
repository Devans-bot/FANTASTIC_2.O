import Link from "next/link";
import { ArrowRight, Bell, CheckCircle2, Clock, Sparkles } from "lucide-react";
import { AsinPill } from "@/components/ui/data-table";
import type { BuyerOrderSummary } from "@/types/db";

interface MessageBoxProps {
  orders?: BuyerOrderSummary[];
}

function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return "just now";
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(isoDate).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
  });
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
      asin: o.asin,
      brand: o.brand_name,
      product: o.product_wanted_name,
      tone: "action" as const,
      unread: true,
      title: "Phase 2 unlocked",
      detail: "Phase 1 approved — submit post-delivery details now.",
      date: o.approved_at ?? o.submitted_at,
    })),
    ...phase2PendingReview.map((o) => ({
      id: `p2-review-${o.id}`,
      orderId: o.id,
      asin: o.asin,
      brand: o.brand_name,
      product: o.product_wanted_name,
      tone: "info" as const,
      unread: false,
      title: "Phase 2 under review",
      detail: "Waiting for admin Phase 2 review.",
      date: o.phase2_submitted_at ?? o.submitted_at,
    })),
    ...recentCompleted.slice(0, 3).map((o) => ({
      id: `done-${o.id}`,
      orderId: o.id,
      asin: o.asin,
      brand: o.brand_name,
      product: o.product_wanted_name,
      tone: "success" as const,
      unread: false,
      title: "Order completed",
      detail: "All phases completed.",
      date: o.completed_at ?? o.submitted_at,
    })),
    ...recentPending.slice(0, 2).map((o) => ({
      id: `p1-pending-${o.id}`,
      orderId: o.id,
      asin: o.asin,
      brand: o.brand_name,
      product: o.product_wanted_name,
      tone: "muted" as const,
      unread: false,
      title: "Phase 1 pending approval",
      detail: "Submitted and awaiting admin review.",
      date: o.submitted_at,
    })),
  ].slice(0, 5);

  return (
    <section
      aria-label="Messages"
      className="bg-accent-soft/60 rounded-lg border border-border border-l-[3px] border-l-accent p-4 sm:p-5 space-y-3"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-surface border border-border text-accent flex items-center justify-center flex-shrink-0">
            <Bell className="w-4 h-4" />
          </div>
          <h2 className="text-sm font-semibold text-foreground">Messages</h2>
        </div>

        {phase2Unlocked.length > 0 && (
          <span className="inline-flex items-center rounded-full bg-surface border border-border px-2.5 py-0.5 text-xs font-semibold text-accent">
            {phase2Unlocked.length} Phase 2 ready
          </span>
        )}
      </div>

      {notifications.length === 0 ? (
        <p className="text-sm text-muted pl-10">No messages yet</p>
      ) : (
        <ul className="divide-y divide-border border-t border-border">
          {notifications.map((n) => (
            <li key={n.id}>
              <Link
                href={`/dashboard/orders/${n.orderId}`}
                className="flex items-start justify-between gap-3 py-3 px-2 -mx-2 rounded-md hover:bg-surface/70 transition-colors min-h-[44px]"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  {n.tone === "action" ? (
                    <Sparkles className="w-4 h-4 text-accent mt-1 flex-shrink-0" />
                  ) : n.tone === "success" ? (
                    <CheckCircle2 className="w-4 h-4 text-success mt-1 flex-shrink-0" />
                  ) : (
                    <Clock className="w-4 h-4 text-warning mt-1 flex-shrink-0" />
                  )}
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {n.unread && (
                        <span
                          aria-label="Unread"
                          className="w-2 h-2 rounded-full bg-accent flex-shrink-0"
                        />
                      )}
                      <span className="text-sm font-semibold text-foreground">
                        {n.title}
                      </span>
                      <AsinPill asin={n.asin} />
                      <span className="text-xs font-bold text-foreground">
                        {n.brand}
                      </span>
                    </div>
                    <p className="text-xs text-muted truncate">
                      {n.product} — {n.detail}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0 mt-0.5">
                  <span className="hidden sm:inline text-[11px] font-mono text-faint">
                    {formatRelativeTime(n.date)}
                  </span>
                  <span className="inline-flex items-center text-xs font-semibold text-accent">
                    Open <ArrowRight className="w-3 h-3 ml-0.5" />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
