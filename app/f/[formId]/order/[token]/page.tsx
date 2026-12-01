"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { AlertTriangle, CheckCircle, Lock, Send } from "lucide-react";
import FileUpload from "@/components/FileUpload";
import { getCatalogFieldsByStage } from "@/lib/form-catalog";
import { createClient } from "@/lib/supabase/client";
import {
  buildSubmissionSchema,
  extractFormConfig,
  type FormConfig,
} from "@/lib/validation";
import { submitStage2 } from "./actions";

export default function RespondentOrderPage() {
  const params = useParams();
  const formId = params.formId as string;
  const token = params.token as string;
  const supabase = createClient();

  const [order, setOrder] = useState<any>(null);
  const [config, setConfig] = useState<FormConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [stage2Answers, setStage2Answers] = useState<Record<string, any>>({
    delivered_screenshot: "",
    live_review_screenshot: "",
    live_review_link: "",
    seller_feedback_screenshot: "",
  });

  useEffect(() => {
    async function loadOrder() {
      const { data: orderData, error: orderError } = await supabase
        .from("orders")
        .select("*")
        .eq("form_id", formId)
        .eq("access_token", token)
        .single();

      if (orderError || !orderData) {
        setOrder(null);
        setLoading(false);
        return;
      }

      setOrder(orderData);
      if (orderData.stage2) {
        setStage2Answers((prev) => ({ ...prev, ...orderData.stage2 }));
      }

      const { data: formData } = await supabase
        .from("forms")
        .select("id, name, submission_limit")
        .eq("id", formId)
        .single();

      if (formData) {
        const { data: fieldsData } = await supabase
          .from("form_fields")
          .select("key, options")
          .eq("form_id", formId);
        setConfig(extractFormConfig(formData, fieldsData));
      }

      setLoading(false);
    }

    if (formId && token) {
      loadOrder();
    }
  }, [formId, token]);

  const enabledStage2Fields = useMemo(() => {
    if (!config || !config.stages.stage2) return [];
    return getCatalogFieldsByStage(2).filter(
      (field) => config.fields[field.key]?.enabled
    );
  }, [config]);

  const handleSubmitStage2 = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!config) return;

    setSubmitting(true);
    setError(null);

    const schema = buildSubmissionSchema(config, 2);
    const parsed = schema.safeParse(stage2Answers);
    if (!parsed.success) {
      setError(parsed.error.errors[0].message);
      setSubmitting(false);
      return;
    }

    const res = await submitStage2(formId, token, stage2Answers);
    if (res.error) {
      setError(res.error);
    } else {
      setSuccess(true);
    }
    setSubmitting(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-gray-500 font-medium">
          Loading order details...
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-4">
        <div className="max-w-md w-full bg-white shadow rounded-lg p-8 text-center space-y-4 border border-gray-200">
          <AlertTriangle className="w-12 h-12 text-red-500 mx-auto" />
          <h1 className="text-2xl font-bold text-gray-900">Order Not Found</h1>
          <p className="text-sm text-gray-600">
            The order token is invalid or does not match this form.
          </p>
        </div>
      </div>
    );
  }

  const isApproved = order.status === "approved";

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="bg-white shadow rounded-lg p-6 sm:p-8 border border-gray-200 space-y-6">
          <div className="border-b border-gray-200 pb-4 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                Order Status &amp; Stage 2
              </h1>
              <p className="text-sm text-gray-500 mt-1 font-mono">
                Form: {formId}
              </p>
            </div>
            <span
              className={`self-start sm:self-auto px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full uppercase ${
                order.status === "approved"
                  ? "bg-green-100 text-green-800"
                  : order.status === "rejected"
                  ? "bg-red-100 text-red-800"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              Status: {order.status}
            </span>
          </div>

          {success && (
            <div className="bg-green-50 border border-green-200 text-green-800 p-4 rounded-md flex items-center space-x-2">
              <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
              <span>Stage 2 submitted successfully! Thank you.</span>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-md flex items-center space-x-2">
              <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Stage 1 Summary */}
          <div className="bg-gray-50 p-4 rounded-md border border-gray-200 space-y-2 text-sm">
            <h2 className="font-semibold text-gray-900">Stage 1 Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {order.answers?.your_name && (
                <div>
                  <span className="text-gray-500">Name:</span>{" "}
                  {order.answers.your_name}
                </div>
              )}
              {order.answers?.profile_name && (
                <div>
                  <span className="text-gray-500">Profile Name:</span>{" "}
                  {order.answers.profile_name}
                </div>
              )}
              {order.answers?.brand && (
                <div>
                  <span className="text-gray-500">Brand:</span>{" "}
                  {order.answers.brand}
                </div>
              )}
              {order.answers?.product_ordered && (
                <div>
                  <span className="text-gray-500">Product Ordered:</span>{" "}
                  {order.answers.product_ordered}
                </div>
              )}
            </div>
          </div>

          {/* Stage 2 Locked / Unlocked */}
          {config && !config.stages.stage2 ? (
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 text-center text-sm text-gray-600">
              Stage 2 is not enabled for this form.
            </div>
          ) : !isApproved ? (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-6 text-center space-y-3">
              <Lock className="w-10 h-10 text-amber-600 mx-auto" />
              <h2 className="text-lg font-bold text-amber-900">
                Stage 2 (Post-Delivery) is Locked
              </h2>
              <p className="text-sm text-amber-700">
                Stage 2 unlocks automatically once your Stage 1 order is
                approved by the admin. Current status is{" "}
                <span className="font-bold uppercase">{order.status}</span>.
                Please check back later.
              </p>
            </div>
          ) : (
            <form
              onSubmit={handleSubmitStage2}
              className="space-y-6 border-t pt-6"
            >
              <div className="flex items-center space-x-2 text-green-800">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <h2 className="text-lg font-bold">
                  Stage 2 Unlocked! Please complete post-delivery details:
                </h2>
              </div>

              {enabledStage2Fields.map((field) => {
                const entry = config?.fields[field.key];
                const isRequired = field.allowRequiredOverride
                  ? entry?.required ?? field.defaultRequired
                  : field.defaultRequired;

                if (field.type === "file") {
                  return (
                    <FileUpload
                      key={field.key}
                      fieldKey={field.key}
                      label={field.label}
                      formId={formId}
                      required={isRequired}
                      value={stage2Answers[field.key] ?? ""}
                      onChange={(path) =>
                        setStage2Answers((prev) => ({
                          ...prev,
                          [field.key]: path,
                        }))
                      }
                    />
                  );
                }

                return (
                  <div key={field.key}>
                    <label className="block text-sm font-medium text-gray-700">
                      {field.label}{" "}
                      {isRequired && <span className="text-red-500">*</span>}
                    </label>
                    <input
                      type={field.type === "url" ? "url" : "text"}
                      required={isRequired}
                      placeholder={field.placeholder ?? ""}
                      value={stage2Answers[field.key] ?? ""}
                      onChange={(e) =>
                        setStage2Answers((prev) => ({
                          ...prev,
                          [field.key]: e.target.value,
                        }))
                      }
                      className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm"
                    />
                  </div>
                );
              })}

              <div className="pt-4 flex justify-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto inline-flex justify-center items-center rounded-md border border-transparent bg-indigo-600 px-6 py-3 text-base font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
                >
                  <Send className="w-4 h-4 mr-2" />
                  {submitting ? "Submitting Stage 2..." : "Submit Stage 2"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
