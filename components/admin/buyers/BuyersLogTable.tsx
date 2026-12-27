"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertCircle, Search } from "lucide-react";
import EmptyState from "@/components/common/EmptyState";
import StatusBadge from "@/components/common/StatusBadge";
import { AsinPill } from "@/components/ui/data-table";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { formatDate, formatINR } from "@/lib/format";
import type { BuyerLogEventType, BuyerLogItem } from "@/types/db";

interface BuyersLogTableProps {
  initialLogs: BuyerLogItem[];
  migrationNeeded?: boolean;
}

function getEventBadge(eventType: BuyerLogEventType) {
  switch (eventType) {
    case "buyer_registered":
      return <StatusBadge label="New Buyer Account" variant="info" />;
    case "order_submitted_phase1":
      return <StatusBadge label="Phase 1 Submitted" variant="warning" />;
    case "order_submitted_phase2":
      return <StatusBadge label="Phase 2 Submitted" variant="info" />;
    case "phase1_approved":
      return <StatusBadge label="Phase 1 Approved" variant="info" />;
    case "phase2_approved":
      return <StatusBadge label="Phase 2 Approved" variant="success" />;
    case "order_paid":
      return <StatusBadge label="Paid" variant="success" />;
    case "order_rejected":
      return <StatusBadge label="Rejected" variant="destructive" />;
    default:
      return <StatusBadge label={eventType} variant="neutral" />;
  }
}

export default function BuyersLogTable({
  initialLogs,
  migrationNeeded = false,
}: BuyersLogTableProps) {
  const [logs, setLogs] = useState<BuyerLogItem[]>(initialLogs);
  const [search, setSearch] = useState("");
  const [eventFilter, setEventFilter] = useState<"" | BuyerLogEventType>("");

  useEffect(() => {
    setLogs(initialLogs);
  }, [initialLogs]);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((log) => {
      if (eventFilter && log.event_type !== eventFilter) return false;
      if (!q) return true;
      return (
        (log.buyer_name ?? "").toLowerCase().includes(q) ||
        (log.buyer_email ?? "").toLowerCase().includes(q) ||
        (log.asin ?? "").toLowerCase().includes(q) ||
        (log.brand_name ?? "").toLowerCase().includes(q) ||
        (log.product_name ?? "").toLowerCase().includes(q) ||
        (log.details ?? "").toLowerCase().includes(q)
      );
    });
  }, [logs, search, eventFilter]);

  return (
    <div className="space-y-4">
      {migrationNeeded && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md bg-warning-soft border border-warning/30 px-4 py-3 text-sm text-warning"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>
            Run <code>supabase/migrations/007_buyer_logs.sql</code> in your
            Supabase SQL Editor to activate live Buyers Log tracking.
          </span>
        </div>
      )}

      {/* Search & Event Filter */}
      <div className="bg-surface rounded-lg border border-border p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <div className="sm:col-span-2">
          <label
            htmlFor="buyer-log-search"
            className="block text-[12px] font-semibold uppercase tracking-[0.04em] text-muted mb-1.5"
          >
            Search
          </label>
          <Input
            id="buyer-log-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by buyer name, email, ASIN, brand, or details..."
            leftIcon={<Search className="w-4 h-4" />}
          />
        </div>

        <div>
          <label
            htmlFor="buyer-log-event"
            className="block text-[12px] font-semibold uppercase tracking-[0.04em] text-muted mb-1.5"
          >
            Event
          </label>
          <Select
            id="buyer-log-event"
            value={eventFilter}
            onChange={(e) =>
              setEventFilter(e.target.value as "" | BuyerLogEventType)
            }
          >
            <option value="">All Events ({logs.length})</option>
            <option value="buyer_registered">New Buyer Account</option>
            <option value="order_submitted_phase1">Phase 1 Submitted</option>
            <option value="order_submitted_phase2">Phase 2 Submitted</option>
            <option value="phase1_approved">Phase 1 Approved</option>
            <option value="phase2_approved">Phase 2 Approved</option>
            <option value="order_paid">Paid</option>
            <option value="order_rejected">Rejected</option>
          </Select>
        </div>
      </div>

      {filteredLogs.length === 0 ? (
        <EmptyState
          title="No buyer logs yet"
          description="Live events (new buyer accounts, form submissions, Phase 1/2 approvals, Paid, and rejections) will appear here automatically."
        />
      ) : (
        <div className="bg-surface rounded-lg border border-border overflow-hidden">
          {/* Mobile Cards */}
          <div className="md:hidden divide-y divide-border">
            {filteredLogs.map((log) => (
              <div key={log.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">
                      {log.buyer_name || log.buyer_email || "Buyer"}
                    </p>
                    {log.buyer_email && log.buyer_name && (
                      <p className="text-xs text-muted truncate">
                        {log.buyer_email}
                      </p>
                    )}
                  </div>
                  {getEventBadge(log.event_type)}
                </div>

                {log.asin && (
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <AsinPill asin={log.asin} />
                      <span className="text-muted truncate">
                        {log.brand_name}
                      </span>
                    </div>
                    {log.order_amount !== null && (
                      <span className="font-mono font-semibold text-foreground">
                        {formatINR(log.order_amount)}
                      </span>
                    )}
                  </div>
                )}

                {log.details && (
                  <p className="text-xs text-muted break-words">{log.details}</p>
                )}

                <p className="text-[11px] text-faint">
                  {formatDate(log.created_at)}
                </p>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto max-h-[70vh] overflow-y-auto">
            <table className="min-w-full divide-y divide-border">
              <thead className="bg-surface-2 sticky top-0 z-10">
                <tr>
                  <th className="px-4 py-3 text-left text-[12px] font-bold uppercase tracking-[0.04em] text-muted">
                    Event
                  </th>
                  <th className="px-4 py-3 text-left text-[12px] font-bold uppercase tracking-[0.04em] text-muted">
                    Buyer
                  </th>
                  <th className="px-4 py-3 text-left text-[12px] font-bold uppercase tracking-[0.04em] text-muted">
                    Order / Details
                  </th>
                  <th className="px-4 py-3 text-right text-[12px] font-bold uppercase tracking-[0.04em] text-muted">
                    Amount
                  </th>
                  <th className="px-4 py-3 text-left text-[12px] font-bold uppercase tracking-[0.04em] text-muted">
                    Timestamp
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-surface">
                {filteredLogs.map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-surface-2/60 transition-colors"
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      {getEventBadge(log.event_type)}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <p className="font-medium text-foreground">
                        {log.buyer_name || log.buyer_email || "Buyer"}
                      </p>
                      {log.buyer_email && log.buyer_name && (
                        <p className="text-xs text-muted">{log.buyer_email}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {log.asin ? (
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <AsinPill asin={log.asin} />
                            <span className="text-xs font-semibold text-foreground">
                              {log.brand_name || "—"}
                            </span>
                            {log.product_name && (
                              <span className="text-xs text-muted truncate">
                                · {log.product_name}
                              </span>
                            )}
                          </div>
                          {log.details && (
                            <p className="text-xs text-muted">{log.details}</p>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-muted">
                          {log.details || "—"}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-right text-sm font-mono font-semibold text-foreground">
                      {log.order_amount !== null
                        ? formatINR(log.order_amount)
                        : "—"}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-muted">
                      {formatDate(log.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
