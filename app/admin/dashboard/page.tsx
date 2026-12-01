"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Search, Plus, ExternalLink, ArrowUpDown, Copy, Check, Users } from "lucide-react";
import SendFormToUsersModal from "@/components/SendFormToUsersModal";

type FormRow = {
  id: string;
  name: string;
  submission_limit: number;
  submitted_count: number;
  created_at: string;
};

export default function DashboardPage() {
  const [forms, setForms] = useState<FormRow[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOption, setSortOption] = useState("date_desc");
  const [loading, setLoading] = useState(true);
  const [copiedFormId, setCopiedFormId] = useState<string | null>(null);
  const [sendModalForm, setSendModalForm] = useState<{ id: string; name: string } | null>(null);
  const router = useRouter();
  const supabase = createClient();

  const handleCopyLink = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const domain = process.env.NEXT_PUBLIC_APP_URL || window.location.origin;
    navigator.clipboard.writeText(`${domain}/f/${id}`);
    setCopiedFormId(id);
    setTimeout(() => setCopiedFormId(null), 2000);
  };

  const fetchForms = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("forms")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && data) {
      setForms(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchForms();
  }, []);

  // Filter and sort logic
  const filteredForms = forms.filter((f) => {
    const q = searchQuery.toLowerCase();
    return f.name.toLowerCase().includes(q) || f.id.toLowerCase().includes(q);
  });

  const sortedForms = [...filteredForms].sort((a, b) => {
    if (sortOption === "counter_asc") {
      return a.submitted_count - b.submitted_count;
    }
    if (sortOption === "date_desc") {
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    }
    if (sortOption === "date_asc") {
      return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    }
    if (sortOption === "completed") {
      const aFull = a.submitted_count >= a.submission_limit ? 1 : 0;
      const bFull = b.submitted_count >= b.submission_limit ? 1 : 0;
      return bFull - aFull;
    }
    if (sortOption === "pending") {
      const aOpen = a.submitted_count < a.submission_limit ? 1 : 0;
      const bOpen = b.submitted_count < b.submission_limit ? 1 : 0;
      return bOpen - aOpen;
    }
    return 0;
  });

  const totalFormsCount = forms.length;

  return (
    <div className="space-y-6">
      {/* Stat Header */}
      <div className="bg-white shadow rounded-lg p-5 sm:p-6 border border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-gray-600">Total Forms Created</p>
          <p className="text-3xl font-bold text-gray-900">{totalFormsCount}</p>
        </div>
        <button
          onClick={() => router.push("/admin/new-form")}
          className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
        >
          <Plus className="w-4 h-4 mr-2" />
          New Form
        </button>
      </div>

      {/* Search and Sort Toolbar */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between bg-white p-4 rounded-lg shadow border border-gray-200">
        <div className="relative w-full sm:w-96">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-gray-400" />
          </div>
          <input
            type="text"
            placeholder="Search by form name or ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <ArrowUpDown className="h-4 w-4 text-gray-500" />
          <select
            value={sortOption}
            onChange={(e) => setSortOption(e.target.value)}
            className="block w-full sm:w-auto pl-3 pr-10 py-2 text-base border border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
          >
            <option value="date_desc">Date created (Newest first)</option>
            <option value="date_asc">Date created (Oldest first)</option>
            <option value="counter_asc">Counter ascending (Fewest submissions)</option>
            <option value="completed">Completed (Full forms)</option>
            <option value="pending">Pending (Open forms)</option>
          </select>
        </div>
      </div>

      {/* Forms Table / List */}
      <div className="bg-white shadow rounded-lg overflow-hidden border border-gray-200">
        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading forms...</div>
        ) : sortedForms.length === 0 ? (
          <div className="p-12 text-center space-y-4">
            <p className="text-gray-500">No temporary forms found.</p>
            <button
              onClick={() => router.push("/admin/new-form")}
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create your first form
            </button>
          </div>
        ) : (
          <>
            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-gray-200">
              {sortedForms.map((form) => {
                const isFull = form.submitted_count >= form.submission_limit;
                return (
                  <div
                    key={form.id}
                    onClick={() => router.push(`/admin/forms/${form.id}`)}
                    className="p-4 space-y-2 hover:bg-gray-50 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-mono font-semibold text-indigo-600 truncate">
                        {form.id}
                      </span>
                      <span
                        className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          isFull ? "bg-red-100 text-red-800" : "bg-green-100 text-green-800"
                        }`}
                      >
                        {isFull ? "Full" : "Open"}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-gray-900">{form.name}</p>
                    <div className="flex items-center justify-between text-xs text-gray-500 pt-1">
                      <span>
                        Submissions: {form.submitted_count} / {form.submission_limit}
                      </span>
                      <span>{new Date(form.created_at).toLocaleDateString()}</span>
                    </div>
                    {!isFull && (
                      <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
                        <button
                          type="button"
                          onClick={(e) => handleCopyLink(e, form.id)}
                          className="flex-1 inline-flex items-center justify-center px-2.5 py-1.5 border border-gray-300 rounded text-xs font-medium text-gray-700 bg-white hover:bg-gray-50"
                        >
                          {copiedFormId === form.id ? (
                            <Check className="w-3.5 h-3.5 mr-1 text-green-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 mr-1" />
                          )}
                          {copiedFormId === form.id ? "Copied!" : "Copy link"}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSendModalForm({ id: form.id, name: form.name });
                          }}
                          className="flex-1 inline-flex items-center justify-center px-2.5 py-1.5 border border-transparent rounded text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700"
                        >
                          <Users className="w-3.5 h-3.5 mr-1" /> Send to users
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Form ID</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Counter</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created Date</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {sortedForms.map((form) => {
                    const isFull = form.submitted_count >= form.submission_limit;
                    return (
                      <tr
                        key={form.id}
                        onClick={() => router.push(`/admin/forms/${form.id}`)}
                        className="hover:bg-gray-50 cursor-pointer transition-colors"
                      >
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-mono font-semibold text-indigo-600">
                          {form.id}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {form.name}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {form.submitted_count} / {form.submission_limit}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <span
                            className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                              isFull ? "bg-red-100 text-red-800" : "bg-green-100 text-green-800"
                            }`}
                          >
                            {isFull ? "Full" : "Open"}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {new Date(form.created_at).toLocaleDateString()} {new Date(form.created_at).toLocaleTimeString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-3">
                          {!isFull && (
                            <>
                              <button
                                type="button"
                                onClick={(e) => handleCopyLink(e, form.id)}
                                className="text-gray-700 hover:text-gray-900 inline-flex items-center"
                              >
                                {copiedFormId === form.id ? (
                                  <Check className="w-3.5 h-3.5 mr-1 text-green-600" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5 mr-1" />
                                )}
                                {copiedFormId === form.id ? "Copied!" : "Copy link"}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSendModalForm({ id: form.id, name: form.name });
                                }}
                                className="text-indigo-600 hover:text-indigo-900 inline-flex items-center"
                              >
                                <Users className="w-3.5 h-3.5 mr-1" /> Send to users
                              </button>
                            </>
                          )}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(`/admin/forms/${form.id}`);
                            }}
                            className="text-indigo-600 hover:text-indigo-900 inline-flex items-center"
                          >
                            View <ExternalLink className="w-3.5 h-3.5 ml-1" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <SendFormToUsersModal
        formId={sendModalForm?.id ?? null}
        formName={sendModalForm?.name}
        onClose={() => setSendModalForm(null)}
      />
    </div>
  );
}
