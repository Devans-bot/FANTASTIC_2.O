"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ArrowLeft, Check, Copy, ShieldAlert, Users } from "lucide-react";
import SendFormToUsersModal from "@/components/SendFormToUsersModal";

export default function AdminFormClientViewPage() {
  const params = useParams();
  const formId = params.formId as string;
  const router = useRouter();
  const supabase = createClient();

  const [form, setForm] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [sendModalOpen, setSendModalOpen] = useState(false);

  const handleCopyLink = () => {
    const domain = process.env.NEXT_PUBLIC_APP_URL || window.location.origin;
    navigator.clipboard.writeText(`${domain}/f/${formId}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  useEffect(() => {
    async function loadForm() {
      const { data, error } = await supabase
        .from("forms")
        .select("*")
        .eq("id", formId)
        .single();

      if (!error && data) {
        setForm(data);
      }
      setLoading(false);
    }
    loadForm();
  }, [formId]);

  if (loading) {
    return <div className="p-8 text-center text-gray-500">Loading admin view...</div>;
  }

  if (!form) {
    return <div className="p-8 text-center text-red-500">Form not found.</div>;
  }

  const isFull = form.submitted_count >= form.submission_limit;

  return (
    <div className="space-y-6">
      {/* Admin View Banner */}
      <div className="bg-amber-50 border-l-4 border-amber-400 p-4 shadow rounded-r-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center space-x-3">
          <ShieldAlert className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5 sm:mt-0" />
          <div>
            <p className="text-sm font-medium text-amber-800">
              Admin View Mode (Form ID: <span className="font-mono font-bold">{formId}</span>)
            </p>
            <p className="text-xs text-amber-700">
              This is the exact respondent UI preview. Submissions are disabled in admin view. Counter: {form.submitted_count} / {form.submission_limit}
            </p>
          </div>
        </div>
        <button
          onClick={() => router.push("/admin/dashboard")}
          className="w-full sm:w-auto inline-flex items-center justify-center px-3 py-1.5 border border-amber-300 text-xs font-medium rounded text-amber-800 bg-amber-100 hover:bg-amber-200 flex-shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back to Dashboard
        </button>
      </div>

      {isFull && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-md text-center font-medium">
          Note: This form has reached its submission limit ("Request full" is currently shown to respondents).
        </div>
      )}

      {/* Embedded Respondent Form or link to open */}
      <div className="bg-white shadow rounded-lg p-8 border border-gray-200 text-center space-y-4">
        <h2 className="text-xl font-bold text-gray-900">{form.name}</h2>
        <p className="text-sm text-gray-600">
          Respondents access this form at: <span className="font-mono text-indigo-600">/f/{formId}</span>
        </p>
        <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleCopyLink}
            className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
          >
            {copied ? (
              <Check className="w-4 h-4 mr-1.5 text-green-600" />
            ) : (
              <Copy className="w-4 h-4 mr-1.5" />
            )}
            {copied ? "Copied!" : "Copy link"}
          </button>
          <button
            type="button"
            onClick={() => setSendModalOpen(true)}
            className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
          >
            <Users className="w-4 h-4 mr-1.5" />
            Send to existing users
          </button>
          <a
            href={`/f/${formId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2 border border-indigo-200 text-sm font-medium rounded-md text-indigo-700 bg-indigo-50 hover:bg-indigo-100"
          >
            Open Public Respondent Link ↗
          </a>
        </div>
      </div>

      <SendFormToUsersModal
        formId={sendModalOpen ? formId : null}
        formName={form.name}
        onClose={() => setSendModalOpen(false)}
      />
    </div>
  );
}
