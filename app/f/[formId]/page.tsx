"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { AlertTriangle, CheckCircle, Send } from "lucide-react";
import FileUpload from "@/components/FileUpload";
import {
  FORM_FIELD_CATALOG,
  SECTION_LABELS,
  STAGE_SECTIONS,
} from "@/lib/form-catalog";
import { createClient } from "@/lib/supabase/client";
import {
  buildSubmissionSchema,
  extractFormConfig,
  resolveStaticFieldOptions,
  type FormConfig,
} from "@/lib/validation";
import { submitRespondentOrder } from "./actions";

export default function RespondentFormPage() {
  const params = useParams();
  const formId = params.formId as string;
  const supabase = createClient();

  const [form, setForm] = useState<any>(null);
  const [config, setConfig] = useState<FormConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successResult, setSuccessResult] = useState<{
    orderId: string;
    token: string;
  } | null>(null);
  const [isFull, setIsFull] = useState(false);

  const [answers, setAnswers] = useState<Record<string, any>>({
    mail_confirm: [],
    your_name: "",
    profile_name: "",
    brand: "",
    product_ordered: "",
    product_wanted: "",
    asin: "",
    platform: "",
    deal_type: "",
    order_amount: "",
    manager: "",
    contact_number: "",
    order_link: "",
    order_id_screenshot: "",
  });

  useEffect(() => {
    async function loadData() {
      setLoading(true);

      const { data: formData, error: formError } = await supabase
        .from("forms")
        .select("*")
        .eq("id", formId)
        .single();

      if (formError || !formData) {
        setForm(null);
        setLoading(false);
        return;
      }

      setForm(formData);
      if (formData.submitted_count >= formData.submission_limit) {
        setIsFull(true);
      }

      const { data: fieldsData } = await supabase
        .from("form_fields")
        .select("*")
        .eq("form_id", formId)
        .order("position", { ascending: true });

      const resolvedConfig = extractFormConfig(formData, fieldsData);
      setConfig(resolvedConfig);
      setLoading(false);
    }

    if (formId) {
      loadData();
    }
  }, [formId]);

  const handleBrandChange = (brandName: string) => {
    setAnswers((prev) => ({
      ...prev,
      brand: brandName,
      product_ordered: "",
      product_wanted: "",
      asin: "",
    }));
  };

  const handleCheckboxToggle = (fieldKey: string, option: string) => {
    setAnswers((prev) => {
      const current: string[] = Array.isArray(prev[fieldKey])
        ? prev[fieldKey]
        : [];
      const next = current.includes(option)
        ? current.filter((item) => item !== option)
        : [...current, option];
      return { ...prev, [fieldKey]: next };
    });
  };

  const sectionsWithFields = useMemo(() => {
    if (!config || !config.stages.stage1) return [];
    return STAGE_SECTIONS[1]
      .map((section) => ({
        section,
        fields: FORM_FIELD_CATALOG.filter(
          (f) => f.section === section && config.fields[f.key]?.enabled
        ),
      }))
      .filter((group) => group.fields.length > 0);
  }, [config]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!config) return;

    setSubmitting(true);
    setError(null);

    const schema = buildSubmissionSchema(config, 1);
    const parsed = schema.safeParse(answers);
    if (!parsed.success) {
      setError(parsed.error.errors[0].message);
      setSubmitting(false);
      return;
    }

    const res = await submitRespondentOrder(formId, answers);

    if (res.status === "full") {
      setIsFull(true);
      setError(
        "Request full. The form reached its limit while you were filling it."
      );
      setSubmitting(false);
      return;
    }

    if (res.error) {
      setError(res.error);
      setSubmitting(false);
      return;
    }

    if (res.success && res.orderId && res.token) {
      setSuccessResult({ orderId: res.orderId, token: res.token });
    }
    setSubmitting(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-gray-500 font-medium">Loading form...</div>
      </div>
    );
  }

  if (!form || !config) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-4">
        <div className="max-w-md w-full bg-white shadow rounded-lg p-8 text-center space-y-4 border border-gray-200">
          <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto" />
          <h1 className="text-2xl font-bold text-gray-900">Form Not Found</h1>
          <p className="text-sm text-gray-600">
            The form ID &ldquo;{formId}&rdquo; does not exist or has been
            removed.
          </p>
        </div>
      </div>
    );
  }

  if (isFull) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-4">
        <div className="max-w-md w-full bg-white shadow rounded-lg p-8 text-center space-y-4 border border-gray-200">
          <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto text-xl font-bold">
            !
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Request full</h1>
          <p className="text-sm text-gray-600">
            This temporary form has reached its maximum submission limit. No
            further orders are being accepted.
          </p>
        </div>
      </div>
    );
  }

  if (successResult) {
    const orderLink = `${window.location.origin}/f/${formId}/order/${successResult.token}`;
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-4">
        <div className="max-w-lg w-full bg-white shadow rounded-lg p-8 space-y-6 border border-gray-200 text-center">
          <CheckCircle className="w-16 h-16 text-green-600 mx-auto" />
          <h1 className="text-2xl font-bold text-gray-900">
            Order Submitted Successfully!
          </h1>
          <p className="text-sm text-gray-600">
            Thank you for completing the order form. Your submission is
            currently pending review by the admin.
          </p>
          <div className="bg-gray-50 p-4 rounded-md border border-gray-200 text-left space-y-2">
            <p className="text-xs font-semibold text-gray-500 uppercase">
              Order Reference / Secure Link
            </p>
            <p className="text-xs font-mono text-indigo-600 break-all select-all bg-white p-2 border rounded">
              {orderLink}
            </p>
            <p className="text-xs text-gray-500">
              Save this secure link! You will need it to view your order status
              and complete Stage 2 once approved.
            </p>
          </div>
          <button
            onClick={() => (window.location.href = orderLink)}
            className="w-full inline-flex justify-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
          >
            View Your Order Status &amp; Stage 2
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="bg-white shadow rounded-lg p-6 sm:p-8 border border-gray-200">
          <div className="border-b border-gray-200 pb-4 mb-6">
            <h1 className="text-2xl font-bold text-gray-900">{form.name}</h1>
            <p className="text-sm text-gray-500 mt-1">
              Please fill in all required order details below.
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded text-sm mb-6 flex items-center">
              <AlertTriangle className="w-5 h-5 mr-2 flex-shrink-0" /> {error}
            </div>
          )}

          {!config.stages.stage1 ? (
            <div className="text-center py-8 text-sm text-gray-600">
              Stage 1 submissions are not enabled on this form.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-8">
              {sectionsWithFields.map(({ section, fields }) => (
                <div key={section} className="space-y-4">
                  <h2 className="text-lg font-medium text-gray-900 border-b pb-2">
                    {SECTION_LABELS[section]}
                  </h2>

                  {fields.map((field) => {
                    const entry = config.fields[field.key];
                    const isRequired = field.allowRequiredOverride
                      ? entry?.required
                      : field.defaultRequired;

                    if (field.type === "checkbox") {
                      const options = resolveStaticFieldOptions(field, config);
                      const selected: string[] = Array.isArray(answers[field.key])
                        ? answers[field.key]
                        : [];

                      return (
                        <div key={field.key} className="space-y-2">
                          <label className="block text-sm font-medium text-gray-700">
                            {field.label}{" "}
                            {isRequired && (
                              <span className="text-red-500">*</span>
                            )}
                          </label>
                          <div className="space-y-2">
                            {options.map((opt) => (
                              <label
                                key={opt}
                                className="flex items-center space-x-2 text-sm text-gray-700 cursor-pointer"
                              >
                                <input
                                  type="checkbox"
                                  checked={selected.includes(opt)}
                                  onChange={() =>
                                    handleCheckboxToggle(field.key, opt)
                                  }
                                  className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                                />
                                <span>{opt}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      );
                    }

                    if (field.type === "select") {
                      const options =
                        field.dependsOn === "brand" && field.brandKind
                          ? answers.brand
                            ? config.brandConfig[answers.brand]?.[
                                field.brandKind
                              ] ?? []
                            : []
                          : resolveStaticFieldOptions(field, config);

                      return (
                        <div key={field.key}>
                          <label className="block text-sm font-medium text-gray-700">
                            {field.label}{" "}
                            {isRequired && (
                              <span className="text-red-500">*</span>
                            )}
                          </label>
                          <select
                            required={isRequired}
                            disabled={
                              field.dependsOn === "brand" && !answers.brand
                            }
                            value={answers[field.key] ?? ""}
                            onChange={(e) => {
                              if (field.key === "brand") {
                                handleBrandChange(e.target.value);
                              } else {
                                setAnswers((prev) => ({
                                  ...prev,
                                  [field.key]: e.target.value,
                                }));
                              }
                            }}
                            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm bg-white disabled:bg-gray-100"
                          >
                            <option value="">
                              {field.dependsOn === "brand" && !answers.brand
                                ? "Select a Brand first..."
                                : `Select ${field.label}...`}
                            </option>
                            {options.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    }

                    if (field.type === "file") {
                      return (
                        <FileUpload
                          key={field.key}
                          fieldKey={field.key}
                          label={field.label}
                          formId={formId}
                          required={isRequired}
                          value={answers[field.key] ?? ""}
                          onChange={(path) =>
                            setAnswers((prev) => ({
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
                          {isRequired && (
                            <span className="text-red-500">*</span>
                          )}
                        </label>
                        <input
                          type={
                            field.type === "number"
                              ? "number"
                              : field.type === "url"
                              ? "url"
                              : "text"
                          }
                          step={field.type === "number" ? "any" : undefined}
                          required={isRequired}
                          placeholder={field.placeholder ?? ""}
                          value={answers[field.key] ?? ""}
                          onChange={(e) =>
                            setAnswers((prev) => ({
                              ...prev,
                              [field.key]: e.target.value,
                            }))
                          }
                          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm"
                        />
                      </div>
                    );
                  })}
                </div>
              ))}

              <div className="pt-4 flex justify-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto inline-flex justify-center items-center rounded-md border border-transparent bg-indigo-600 px-6 py-3 text-base font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
                >
                  <Send className="w-4 h-4 mr-2" />
                  {submitting ? "Submitting..." : "Submit Order"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
