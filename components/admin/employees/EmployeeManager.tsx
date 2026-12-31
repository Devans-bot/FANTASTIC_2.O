"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Clock,
  Mail,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import EmptyState from "@/components/common/EmptyState";
import StatusBadge from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { AsinPill } from "@/components/ui/data-table";
import { Dialog } from "@/components/ui/dialog";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Toast } from "@/components/ui/toast";
import { formatDate, formatINR } from "@/lib/format";
import type {
  ActivityAction,
  ActivityLogItem,
  EmployeeProfile,
} from "@/types/db";

interface EmployeeManagerProps {
  initialEmployees: EmployeeProfile[];
  initialLogs: ActivityLogItem[];
  activityLogMigrationNeeded?: boolean;
}

function getEmployeeStatus(
  emp: EmployeeProfile
): "invited" | "joined" | "active" {
  const joinedIso = emp.joined_at || emp.last_sign_in_at || emp.last_active_at;
  if (!joinedIso) return "invited";

  const joinedTs = Date.parse(joinedIso);
  if (Number.isNaN(joinedTs)) return "joined";

  const hoursSinceJoin = (Date.now() - joinedTs) / (1000 * 60 * 60);
  return hoursSinceJoin >= 24 ? "active" : "joined";
}

function formatLastActive(iso: string | null | undefined): string {
  if (!iso) return "Never";
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return formatDate(iso);

  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return formatDate(iso);
}

function getActionBadge(action: ActivityAction) {
  switch (action) {
    case "approve_phase1":
      return <StatusBadge label="Approved Phase 1" variant="info" />;
    case "approve_phase2":
      return <StatusBadge label="Approved Phase 2" variant="success" />;
    case "mark_paid":
      return <StatusBadge label="Marked Paid" variant="success" />;
    case "reject_order":
      return <StatusBadge label="Rejected Order" variant="destructive" />;
    case "invite_employee":
      return <StatusBadge label="Invited Employee" variant="neutral" />;
    case "remove_employee":
      return <StatusBadge label="Removed Employee" variant="warning" />;
    default:
      return <StatusBadge label={action} variant="neutral" />;
  }
}

export default function EmployeeManager({
  initialEmployees,
  initialLogs,
  activityLogMigrationNeeded = false,
}: EmployeeManagerProps) {
  const [activeTab, setActiveTab] = useState<"team" | "activity">("team");
  const [employees, setEmployees] =
    useState<EmployeeProfile[]>(initialEmployees);
  const [logs] = useState<ActivityLogItem[]>(initialLogs);

  // Activity log filters
  const [logSearch, setLogSearch] = useState("");
  const [actorFilter, setActorFilter] = useState("");
  const [actionFilter, setActionFilter] = useState<"" | ActivityAction>("");

  // Invite modal state
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [inviting, setInviting] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);

  // Remove modal state
  const [removeTarget, setRemoveTarget] = useState<EmployeeProfile | null>(
    null
  );
  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);

  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 4000);
  };

  const actorOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const emp of employees) {
      map.set(
        emp.email,
        emp.full_name ? `${emp.full_name} (${emp.email})` : emp.email
      );
    }
    for (const log of logs) {
      const key = log.actor_email || log.actor_id || "";
      if (key && !map.has(key)) {
        map.set(
          key,
          log.actor_name
            ? `${log.actor_name} (${log.actor_email || log.actor_role})`
            : log.actor_email || log.actor_role
        );
      }
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [employees, logs]);

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return logs.filter((log) => {
      if (actorFilter) {
        const actorKey = log.actor_email || log.actor_id || "";
        if (actorKey !== actorFilter) return false;
      }
      if (actionFilter && log.action !== actionFilter) return false;
      if (!q) return true;
      return (
        (log.asin ?? "").toLowerCase().includes(q) ||
        (log.brand_name ?? "").toLowerCase().includes(q) ||
        (log.product_name ?? "").toLowerCase().includes(q) ||
        (log.actor_name ?? "").toLowerCase().includes(q) ||
        (log.actor_email ?? "").toLowerCase().includes(q) ||
        (log.details ?? "").toLowerCase().includes(q)
      );
    });
  }, [logs, logSearch, actorFilter, actionFilter]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviteError(null);
    setInviting(true);

    try {
      const res = await fetch("/api/admin/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: inviteEmail.trim(),
          fullName: inviteName.trim(),
        }),
      });
      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        setInviteError(json.error ?? "Failed to invite employee.");
        setInviting(false);
        return;
      }

      if (json.employee) {
        setEmployees((prev) => [json.employee as EmployeeProfile, ...prev]);
      }

      setInviteOpen(false);
      setInviteEmail("");
      setInviteName("");
      setInviting(false);
      showToast(
        json.emailSent
          ? "Employee added and invite email sent."
          : json.emailWarning
            ? `Employee added (${json.emailWarning})`
            : "Employee added successfully."
      );
    } catch {
      setInviteError("Network error while inviting employee.");
      setInviting(false);
    }
  };

  const handleRemove = async () => {
    if (!removeTarget) return;
    setRemoveError(null);
    setRemoving(true);

    try {
      const res = await fetch(`/api/admin/employees/${removeTarget.id}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        setRemoveError(json.error ?? "Failed to remove employee access.");
        setRemoving(false);
        return;
      }

      setEmployees((prev) => prev.filter((emp) => emp.id !== removeTarget.id));
      setRemoveTarget(null);
      setRemoving(false);
      showToast("Employee access removed.");
    } catch {
      setRemoveError("Network error while removing employee.");
      setRemoving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Toast message={toast} tone="success" onDismiss={() => setToast(null)} />

      {/* Sub-tabs: Team | Activity Log */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border">
        <div
          role="tablist"
          aria-label="Employees sections"
          className="flex items-center gap-1 -mb-px overflow-x-auto no-scrollbar"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "team"}
            onClick={() => setActiveTab("team")}
            className={`inline-flex items-center gap-2 whitespace-nowrap px-4 py-2.5 text-sm border-b-2 transition-colors ${
              activeTab === "team"
                ? "border-accent text-accent font-semibold"
                : "border-transparent text-muted font-medium hover:text-foreground hover:border-border-strong"
            }`}
          >
            <Users className="w-4 h-4" />
            Team
            <span
              className={`inline-flex items-center justify-center rounded-full px-2 py-0.5 text-[11px] font-mono tabular-nums ${
                activeTab === "team"
                  ? "bg-accent-soft text-accent"
                  : "bg-surface-2 text-muted"
              }`}
            >
              {employees.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "activity"}
            onClick={() => setActiveTab("activity")}
            className={`inline-flex items-center gap-2 whitespace-nowrap px-4 py-2.5 text-sm border-b-2 transition-colors ${
              activeTab === "activity"
                ? "border-accent text-accent font-semibold"
                : "border-transparent text-muted font-medium hover:text-foreground hover:border-border-strong"
            }`}
          >
            <Activity className="w-4 h-4" />
            Activity Log
            <span
              className={`inline-flex items-center justify-center rounded-full px-2 py-0.5 text-[11px] font-mono tabular-nums ${
                activeTab === "activity"
                  ? "bg-accent-soft text-accent"
                  : "bg-surface-2 text-muted"
              }`}
            >
              {logs.length}
            </span>
          </button>
        </div>

        {activeTab === "team" && (
          <div className="pb-2.5">
            <Button
              variant="primary"
              onClick={() => {
                setInviteError(null);
                setInviteOpen(true);
              }}
              className="w-full sm:w-auto"
            >
              <UserPlus className="w-4 h-4" />
              Invite New Employee
            </Button>
          </div>
        )}
      </div>

      {/* TAB 1: TEAM */}
      {activeTab === "team" &&
        (employees.length === 0 ? (
          <EmptyState
            title="No employees yet"
            description="Invite an employee by email to grant staff access (without buyer contact details)."
          />
        ) : (
          <div className="bg-surface rounded-lg border border-border overflow-hidden">
            <div className="divide-y divide-border">
              {employees.map((emp) => {
                const empStatus = getEmployeeStatus(emp);
                const lastActiveIso =
                  emp.last_active_at || emp.last_sign_in_at || null;

                return (
                  <div
                    key={emp.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-surface-2/60 transition-colors"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {emp.full_name || emp.email}
                        </p>

                        {empStatus === "active" && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft border border-success/30 px-2.5 py-0.5 text-[11px] font-semibold text-success">
                            <span className="w-1.5 h-1.5 rounded-full bg-success" />
                            Active
                          </span>
                        )}

                        {empStatus === "joined" && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft border border-border px-2.5 py-0.5 text-[11px] font-semibold text-accent">
                            <UserCheck className="w-3 h-3" />
                            Joined
                          </span>
                        )}

                        {empStatus === "invited" && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft border border-warning/30 px-2.5 py-0.5 text-[11px] font-semibold text-warning">
                            <Mail className="w-3 h-3" />
                            Invited
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-muted inline-flex items-center gap-1.5 break-all">
                        <Mail className="w-3.5 h-3.5 text-faint flex-shrink-0" />
                        <span>{emp.email}</span>
                      </p>

                      <div className="flex items-center gap-3 flex-wrap text-[11px] text-faint">
                        <span>Added {formatDate(emp.created_at)}</span>
                        <span
                          suppressHydrationWarning
                          className="inline-flex items-center gap-1"
                        >
                          <Clock className="w-3 h-3" />
                          {empStatus !== "invited"
                            ? `Last active: ${formatLastActive(lastActiveIso)}`
                            : "Waiting for first login"}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setActorFilter(emp.email);
                          setActiveTab("activity");
                        }}
                        className="flex-1 sm:flex-initial"
                      >
                        <Activity className="w-3.5 h-3.5" />
                        View Activity
                      </Button>

                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => {
                          setRemoveError(null);
                          setRemoveTarget(emp);
                        }}
                        className="flex-1 sm:flex-initial"
                      >
                        <Trash2 className="w-4 h-4" />
                        Remove Access
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}

      {/* TAB 2: ACTIVITY / AUDIT LOG */}
      {activeTab === "activity" && (
        <div className="space-y-4">
          {activityLogMigrationNeeded && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md bg-warning-soft border border-warning/30 px-4 py-3 text-sm text-warning"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>
                Run <code>supabase/migrations/003_activity_logs.sql</code> in
                your Supabase SQL Editor to enable staff activity logging.
              </span>
            </div>
          )}

          <div className="bg-surface rounded-lg border border-border p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div>
              <label
                htmlFor="log-search"
                className="block text-[12px] font-semibold uppercase tracking-[0.04em] text-muted mb-1.5"
              >
                Search
              </label>
              <Input
                id="log-search"
                type="search"
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                placeholder="ASIN, brand, staff, details..."
                leftIcon={<Search className="w-4 h-4" />}
              />
            </div>

            <div>
              <label
                htmlFor="log-actor-filter"
                className="block text-[12px] font-semibold uppercase tracking-[0.04em] text-muted mb-1.5"
              >
                Staff Member
              </label>
              <Select
                id="log-actor-filter"
                value={actorFilter}
                onChange={(e) => setActorFilter(e.target.value)}
              >
                <option value="">All Staff</option>
                {actorOptions.map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <label
                htmlFor="log-action-filter"
                className="block text-[12px] font-semibold uppercase tracking-[0.04em] text-muted mb-1.5"
              >
                Action
              </label>
              <Select
                id="log-action-filter"
                value={actionFilter}
                onChange={(e) =>
                  setActionFilter(e.target.value as "" | ActivityAction)
                }
              >
                <option value="">All Actions</option>
                <option value="approve_phase1">Approved Phase 1</option>
                <option value="approve_phase2">Approved Phase 2</option>
                <option value="mark_paid">Marked Paid</option>
                <option value="reject_order">Rejected Order</option>
                <option value="invite_employee">Invited Employee</option>
                <option value="remove_employee">Removed Employee</option>
              </Select>
            </div>
          </div>

          {filteredLogs.length === 0 ? (
            <EmptyState
              title="No activity logged yet"
              description="Staff actions (Phase 1 approvals, Phase 2 approvals, rejections, Mark Paid, and employee updates) will appear here automatically."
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
                          {log.actor_name || log.actor_email || "Staff"}
                        </p>
                        <p className="text-xs text-muted capitalize">
                          {log.actor_role}
                          {log.actor_email && log.actor_name
                            ? ` · ${log.actor_email}`
                            : ""}
                        </p>
                      </div>
                      {getActionBadge(log.action)}
                    </div>

                    {log.asin ? (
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
                    ) : (
                      log.details && (
                        <p className="text-xs text-muted break-all">
                          {log.details}
                        </p>
                      )
                    )}

                    <p className="text-[11px] text-faint">
                      {formatDate(log.created_at)}
                    </p>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto max-h-[68vh] overflow-y-auto">
                <table className="min-w-full divide-y divide-border">
                  <thead className="bg-surface-2 sticky top-0 z-10">
                    <tr>
                      <th className="px-4 py-3 text-left text-[12px] font-bold uppercase tracking-[0.04em] text-muted">
                        Staff Member
                      </th>
                      <th className="px-4 py-3 text-left text-[12px] font-bold uppercase tracking-[0.04em] text-muted">
                        Action
                      </th>
                      <th className="px-4 py-3 text-left text-[12px] font-bold uppercase tracking-[0.04em] text-muted">
                        Target / Details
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
                        <td className="px-4 py-3 text-sm">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-foreground">
                              {log.actor_name || log.actor_email || "Staff"}
                            </span>
                            <span className="inline-flex items-center rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted border border-border">
                              {log.actor_role}
                            </span>
                          </div>
                          {log.actor_email && log.actor_name && (
                            <p className="text-xs text-muted">
                              {log.actor_email}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {getActionBadge(log.action)}
                        </td>
                        <td className="px-4 py-3 text-sm">
                          {log.asin ? (
                            <div className="flex items-center gap-2">
                              <AsinPill asin={log.asin} />
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-foreground truncate">
                                  {log.brand_name || "—"}
                                </p>
                                <p className="text-xs text-muted truncate">
                                  {log.product_name || "—"}
                                </p>
                              </div>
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
      )}

      {/* Invite Employee Modal */}
      <Dialog
        open={inviteOpen}
        onClose={() => !inviting && setInviteOpen(false)}
        disableEscape={inviting}
        labelledBy="invite-employee-title"
        className="max-w-md overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2
            id="invite-employee-title"
            className="text-base font-semibold text-foreground"
          >
            Invite New Employee
          </h2>
          <button
            type="button"
            disabled={inviting}
            onClick={() => setInviteOpen(false)}
            aria-label="Close modal"
            className="text-muted hover:text-foreground p-1 rounded-sm hover:bg-surface-2"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleInvite} className="p-6 space-y-4">
          {inviteError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md bg-danger-soft border border-danger/30 px-3.5 py-2.5 text-sm text-danger"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{inviteError}</span>
            </div>
          )}

          <FormField id="emp-email" label="Employee Email" required>
            <Input
              id="emp-email"
              type="email"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="employee@company.com"
            />
          </FormField>

          <FormField id="emp-name" label="Full Name (optional)">
            <Input
              id="emp-name"
              type="text"
              value={inviteName}
              onChange={(e) => setInviteName(e.target.value)}
              placeholder="e.g. Priya Sharma"
            />
          </FormField>

          <p className="text-xs text-muted rounded-md bg-surface-2 border border-border px-3 py-2">
            An invitation email will be sent automatically. The employee signs
            in via <strong>Authorized Person Login (OTP)</strong> using this
            email address.
          </p>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              disabled={inviting}
              onClick={() => setInviteOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={inviting}>
              {!inviting && <CheckCircle2 className="w-4 h-4" />}
              {inviting ? "Inviting..." : "Send Invite"}
            </Button>
          </div>
        </form>
      </Dialog>

      {/* Remove Employee Confirmation Modal */}
      <Dialog
        open={Boolean(removeTarget)}
        onClose={() => !removing && setRemoveTarget(null)}
        disableEscape={removing}
        labelledBy="remove-employee-title"
        className="max-w-md overflow-hidden"
      >
        <div className="p-6 space-y-4">
          <h2
            id="remove-employee-title"
            className="text-base font-semibold text-foreground"
          >
            Remove Employee Access?
          </h2>

          {removeError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md bg-danger-soft border border-danger/30 px-3.5 py-2.5 text-sm text-danger"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{removeError}</span>
            </div>
          )}

          <p className="text-sm text-muted">
            Are you sure you want to remove access for{" "}
            <span className="font-semibold text-foreground">
              {removeTarget?.email}
            </span>
            ? They will immediately lose access to the Employee portal.
          </p>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              disabled={removing}
              onClick={() => setRemoveTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              loading={removing}
              onClick={handleRemove}
            >
              Remove Access
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
