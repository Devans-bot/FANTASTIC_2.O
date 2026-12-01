"use client";

import { useEffect, useState } from "react";
import { Send, X } from "lucide-react";
import {
  listExistingUsers,
  sendFormToUsers,
  type ExistingUserItem,
} from "@/app/admin/new-form/actions";

interface SendFormToUsersModalProps {
  formId: string | null;
  formName?: string;
  onClose: () => void;
}

export default function SendFormToUsersModal({
  formId,
  formName,
  onClose,
}: SendFormToUsersModalProps) {
  const [users, setUsers] = useState<ExistingUserItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!formId) return;
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      setSuccess(null);
      setSelectedUserIds([]);

      const res = await listExistingUsers();
      if (cancelled) return;

      if (res.error) {
        setError(res.error);
      } else if (res.users) {
        setUsers(res.users);
      }
      setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [formId]);

  if (!formId) return null;

  const toggleUser = (userId: string) => {
    setSelectedUserIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  const toggleSelectAll = () => {
    if (selectedUserIds.length === users.length) {
      setSelectedUserIds([]);
    } else {
      setSelectedUserIds(users.map((u) => u.id));
    }
  };

  const handleSend = async () => {
    setSending(true);
    setError(null);
    setSuccess(null);

    const res = await sendFormToUsers(formId, selectedUserIds);
    if (res.error) {
      setError(res.error);
    } else if (res.success) {
      setSuccess(
        `Form sent to ${res.count} user${res.count === 1 ? "" : "s"}!`
      );
      setSelectedUserIds([]);
    }
    setSending(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
      <div className="bg-white rounded-lg max-w-lg w-full max-h-[85vh] flex flex-col shadow-xl border border-gray-200 text-left">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-gray-900 truncate">
              Send Form to Existing Users
            </h3>
            <p className="text-xs text-gray-500 mt-0.5 truncate">
              {formName ? `${formName} (${formId})` : formId} · Click a user to
              select
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 p-1"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-3 overflow-y-auto flex-1">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-xs">
              {error}
            </div>
          )}
          {success && (
            <div className="bg-green-50 border border-green-200 text-green-800 px-3 py-2 rounded text-xs">
              {success}
            </div>
          )}

          {loading ? (
            <p className="text-sm text-gray-500 text-center py-6">
              Loading users...
            </p>
          ) : users.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-6">
              No registered users found.
            </p>
          ) : (
            <>
              <div className="flex items-center justify-between text-xs text-gray-600 pb-1">
                <span>
                  {selectedUserIds.length} of {users.length} selected
                </span>
                <button
                  type="button"
                  onClick={toggleSelectAll}
                  className="font-medium text-indigo-600 hover:text-indigo-800"
                >
                  {selectedUserIds.length === users.length
                    ? "Deselect all"
                    : "Select all"}
                </button>
              </div>

              <div className="divide-y divide-gray-200 border border-gray-200 rounded-md">
                {users.map((u) => {
                  const checked = selectedUserIds.includes(u.id);
                  return (
                    <div
                      key={u.id}
                      onClick={() => toggleUser(u.id)}
                      className={`flex items-center justify-between gap-3 px-3.5 py-2.5 cursor-pointer transition-colors ${
                        checked ? "bg-indigo-50" : "hover:bg-gray-50"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {u.email}
                        </p>
                        <p className="text-xs text-gray-500 font-mono truncate">
                          {u.id}
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleUser(u.id)}
                        onClick={(e) => e.stopPropagation()}
                        className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 flex-shrink-0"
                      />
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-gray-200 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
          >
            Close
          </button>
          <button
            type="button"
            disabled={sending || selectedUserIds.length === 0}
            onClick={handleSend}
            className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50"
          >
            <Send className="w-4 h-4 mr-1.5" />
            {sending ? "Sending..." : `Send (${selectedUserIds.length})`}
          </button>
        </div>
      </div>
    </div>
  );
}
