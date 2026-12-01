"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle,
  ExternalLink,
  Lock,
  Send,
  Upload,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  FORM_FIELD_CATALOG,
  SECTION_LABELS,
  STAGE_SECTIONS,
  type CatalogField,
} from "@/lib/form-catalog";
import { buildSubmissionSchema, type FormConfig } from "@/lib/validation";
import {
  getUserOrderDetail,
  saveUserStage2,
  type UploadedFileMeta,
  type UserOrderDetail,
} from "./actions";

function isFieldFilled(val: unknown): boolean {
  if (val === undefined || val === null || val === "") return false;
  if (Array.isArray(val)) return val.length > 0;
  return true;
}

function statusBadge(status: UserOrderDetail["status"]) {
  if (status === "approved") {
    return <Badge variant="success">approved</Badge>;
  }
  if (status === "rejected") {
    return <Badge variant="destructive">rejected</Badge>;
  }
  return <Badge variant="warning">pending</Badge>;
}

export default function UserOrderDetailPage() {
  const params = useParams();
  const orderId = params.id as string;

  const [order, setOrder] = useState<UserOrderDetail | null>(null);
  const [config, setConfig] = useState<FormConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [stage2Draft, setStage2Draft] = useState<Record<string, unknown>>({});
  const [uploadedFiles, setUploadedFiles] = useState<
    Record<string, UploadedFileMeta>
  >({});
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    async function load() {
      setLoading(true);
      const res = await getUserOrderDetail(orderId);
      if (res.error || !res.order || !res.config) {
        setError(res.error ?? "Order not found.");
        setLoading(false);
        return;
      }

      setOrder(res.order);
      setConfig(res.config);
      setStage2Draft({});
      setLoading(false);

      // Load signed URLs for user's own uploaded files
      const paths = new Set<string>();
      for (const field of FORM_FIELD_CATALOG) {
        if (field.type !== "file") continue;
        const s1Val = res.order.answers?.[field.key];
        if (typeof s1Val === "string" && s1Val) paths.add(s1Val);
        const s2Val = res.order.stage2?.[field.key];
        if (typeof s2Val === "string" && s2Val) paths.add(s2Val);
      }

      await Promise.all(
        Array.from(paths).map(async (storagePath) => {
          try {
            const urlRes = await fetch("/api/user/signed-url", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ orderId: res.order!.id, storagePath }),
            });
            const data = await urlRes.json();
            if (urlRes.ok && data.signedUrl) {
              setSignedUrls((prev) => ({
                ...prev,
                [storagePath]: data.signedUrl,
              }));
            }
          } catch {
            // ignore thumbnail fetch failure
          }
        })
      );
    }

    if (orderId) {
      load();
    }
  }, [orderId]);

  const stage1Sections = useMemo(() => {
    if (!config || !config.stages.stage1) return [];
    return STAGE_SECTIONS[1]
      .map((section) => ({
        section,
        fields: FORM_FIELD_CATALOG.filter(
          (f) => f.section === section && config.fields[f.key]?.enabled
        ),
      }))
      .filter((g) => g.fields.length > 0);
  }, [config]);

  const stage2Fields = useMemo(() => {
    if (!config || !config.stages.stage2) return [];
    return FORM_FIELD_CATALOG.filter(
      (f) => f.stage === 2 && config.fields[f.key]?.enabled
    );
  }, [config]);

  const hasEditableStage2 = useMemo(() => {
    if (!order || order.status !== "approved") return false;
    return stage2Fields.some(
      (field) => !isFieldFilled(order.stage2?.[field.key])
    );
  }, [order, stage2Fields]);

  const handleStage2FileUpload = async (
    field: CatalogField,
    file: File | undefined
  ) => {
    if (!file || !order) return;
    setError(null);

    const validImageTypes = ["image/jpeg", "image/png", "image/webp"];
    const validVideoTypes = ["video/mp4", "video/quicktime"];
    const isValidType =
      validImageTypes.includes(file.type) ||
      validVideoTypes.includes(file.type);

    if (!isValidType) {
      setError("Invalid file type. Allowed: JPEG, PNG, WEBP, MP4, MOV.");
      return;
    }

    const isVideo = validVideoTypes.includes(file.type);
    const maxSize = isVideo ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
    if (file.size > maxSize) {
      setError(`File too large. Max size is ${isVideo ? "50MB" : "10MB"}.`);
      return;
    }

    setUploadingField(field.key);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("fieldKey", field.key);
      formData.append("formId", order.form_id);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Upload failed");
      }

      setStage2Draft((prev) => ({ ...prev, [field.key]: data.storagePath }));
      setUploadedFiles((prev) => ({
        ...prev,
        [field.key]: {
          fieldKey: field.key,
          storagePath: data.storagePath,
          mimeType: data.mimeType,
          sizeBytes: data.sizeBytes,
        },
      }));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploadingField(null);
    }
  };

  const handleSaveStage2 = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order || !config) return;

    setSubmitting(true);
    setError(null);
    setSuccess(null);

    const merged = {
      ...(order.stage2 ?? {}),
      ...stage2Draft,
    };

    const schema = buildSubmissionSchema(config, 2);
    const parsed = schema.safeParse(merged);
    if (!parsed.success) {
      setError(parsed.error.errors[0].message);
      setSubmitting(false);
      return;
    }

    const res = await saveUserStage2(
      order.id,
      stage2Draft,
      Object.values(uploadedFiles)
    );

    if (res.error) {
      setError(res.error);
      setSubmitting(false);
      return;
    }

    if (res.success && res.stage2) {
      setOrder((prev) => (prev ? { ...prev, stage2: res.stage2! } : prev));
      setStage2Draft({});
      setUploadedFiles({});
      setSuccess("Stage 2 details saved and synced successfully!");

      // Fetch signed URLs for newly uploaded files
      for (const val of Object.values(res.stage2)) {
        if (typeof val === "string" && val && !signedUrls[val]) {
          fetch("/api/user/signed-url", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ orderId: order.id, storagePath: val }),
          })
            .then((r) => r.json())
            .then((d) => {
              if (d.signedUrl) {
                setSignedUrls((prev) => ({ ...prev, [val]: d.signedUrl }));
              }
            })
            .catch(() => {});
        }
      }
    }

    setSubmitting(false);
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-8 text-center text-gray-500">
        Loading order details...
      </div>
    );
  }

  if (!order || !config) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-8 text-center space-y-4">
        <AlertTriangle className="w-10 h-10 text-red-500 mx-auto" />
        <h1 className="text-xl font-bold text-gray-900">Order Not Found</h1>
        <p className="text-sm text-gray-600">{error ?? "Unable to load order."}</p>
        <Link
          href="/user/dashboard"
          className="inline-flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-800"
        >
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to My Orders
        </Link>
      </div>
    );
  }

  const renderFieldLabel = (field: CatalogField, filled: boolean) => {
    const entry = config.fields[field.key];
    const isRequired = field.allowRequiredOverride
      ? entry?.required ?? field.defaultRequired
      : field.defaultRequired;
    const showMissingRequired = isRequired && !filled;

    return (
      <div className="flex items-center justify-between gap-2">
        <label className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-700">
          {showMissingRequired && (
            <AlertTriangle
              className="w-4 h-4 text-amber-500 flex-shrink-0"
              aria-label="Required field unfilled"
            />
          )}
          <span>{field.label}</span>
        </label>
        {showMissingRequired && (
          <span className="text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
            Required
          </span>
        )}
      </div>
    );
  };

  const renderReadOnlyValue = (field: CatalogField, value: unknown) => {
    if (!isFieldFilled(value)) {
      return (
        <p className="text-sm text-gray-400 italic bg-gray-50 border border-gray-200 rounded-md px-3 py-2">
          Not provided
        </p>
      );
    }

    if (field.type === "file") {
      const path = String(value);
      const url = signedUrls[path];
      return (
        <div className="bg-gray-50 border border-gray-200 rounded-md p-3 space-y-2">
          {url ? (
            <div className="space-y-2">
              <img
                src={url}
                alt={field.label}
                className="max-h-48 rounded border border-gray-200 object-contain bg-white"
              />
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center text-xs text-indigo-600 hover:underline"
              >
                Open file <ExternalLink className="w-3 h-3 ml-1" />
              </a>
            </div>
          ) : (
            <p className="text-xs text-gray-600 font-mono truncate">
              {path.split("/").pop()}
            </p>
          )}
        </div>
      );
    }

    if (field.type === "url") {
      const urlStr = String(value);
      return (
        <div className="bg-gray-50 border border-gray-200 rounded-md px-3 py-2 text-sm break-all">
          <a
            href={urlStr}
            target="_blank"
            rel="noopener noreferrer"
            className="text-indigo-600 hover:underline inline-flex items-center gap-1"
          >
            {urlStr}
            <ExternalLink className="w-3.5 h-3.5 flex-shrink-0" />
          </a>
        </div>
      );
    }

    const displayVal = Array.isArray(value)
      ? value.join(", ")
      : field.key === "order_amount"
      ? `$${value}`
      : String(value);

    return (
      <div className="bg-gray-50 border border-gray-200 rounded-md px-3 py-2 text-sm text-gray-900">
        {displayVal}
      </div>
    );
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/user/dashboard"
          className="inline-flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-900"
        >
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to My Orders
        </Link>
      </div>

      {/* Header Card */}
      <div className="bg-white shadow rounded-lg p-6 border border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
            {order.form_name}
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Submitted on {new Date(order.created_at).toLocaleString()}
          </p>
        </div>
        {statusBadge(order.status)}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded text-sm flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded text-sm flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Stage 1 (Read-Only) */}
      <section className="bg-white shadow rounded-lg p-6 border border-gray-200 space-y-6">
        <div className="border-b border-gray-200 pb-3">
          <h2 className="text-lg font-semibold text-gray-900">
            Stage 1 — Initial Order Details
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Submitted Stage 1 fields are read-only.
          </p>
        </div>

        {stage1Sections.map(({ section, fields }) => (
          <div key={section} className="space-y-4">
            <h3 className="text-sm font-semibold text-gray-800 uppercase tracking-wide border-b border-gray-100 pb-1">
              {SECTION_LABELS[section]}
            </h3>
            <div className="grid grid-cols-1 gap-4">
              {fields.map((field) => {
                const value = order.answers?.[field.key];
                const filled = isFieldFilled(value);
                return (
                  <div key={field.key} className="space-y-1.5">
                    {renderFieldLabel(field, filled)}
                    {renderReadOnlyValue(field, value)}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </section>

      {/* Stage 2 */}
      <section className="bg-white shadow rounded-lg p-6 border border-gray-200 space-y-6">
        <div className="border-b border-gray-200 pb-3">
          <h2 className="text-lg font-semibold text-gray-900">
            Stage 2 — Post-Delivery Details
          </h2>
        </div>

        {!config.stages.stage2 || stage2Fields.length === 0 ? (
          <p className="text-sm text-gray-500">
            Stage 2 is not enabled for this form.
          </p>
        ) : order.status !== "approved" ? (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-6 text-center space-y-2">
            <Lock className="w-8 h-8 text-amber-600 mx-auto" />
            <p className="text-sm font-semibold text-amber-900">
              Stage 2 is locked
            </p>
            <p className="text-xs text-amber-700">
              Stage 2 unlocks once an admin approves your Stage 1 order. Current
              status: <span className="font-bold uppercase">{order.status}</span>.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSaveStage2} className="space-y-5">
            {stage2Fields.map((field) => {
              const savedVal = order.stage2?.[field.key];
              const isSaved = isFieldFilled(savedVal);

              if (isSaved) {
                return (
                  <div key={field.key} className="space-y-1.5">
                    {renderFieldLabel(field, true)}
                    {renderReadOnlyValue(field, savedVal)}
                  </div>
                );
              }

              const draftVal = stage2Draft[field.key];
              const filledInDraft = isFieldFilled(draftVal);
              const entry = config.fields[field.key];
              const isRequired = field.allowRequiredOverride
                ? entry?.required ?? field.defaultRequired
                : field.defaultRequired;

              return (
                <div key={field.key} className="space-y-1.5">
                  {renderFieldLabel(field, filledInDraft)}

                  {field.type === "file" ? (
                    typeof draftVal === "string" && draftVal ? (
                      <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-md">
                        <div className="flex items-center gap-2 text-sm text-green-800 truncate">
                          <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0" />
                          <span className="truncate">
                            {draftVal.split("/").pop()}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setStage2Draft((prev) => {
                              const next = { ...prev };
                              delete next[field.key];
                              return next;
                            });
                            setUploadedFiles((prev) => {
                              const next = { ...prev };
                              delete next[field.key];
                              return next;
                            });
                          }}
                          className="text-xs text-red-600 hover:text-red-800 font-medium inline-flex items-center flex-shrink-0"
                        >
                          <X className="w-3.5 h-3.5 mr-1" /> Remove
                        </button>
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center w-full h-28 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100">
                        <div className="flex flex-col items-center justify-center px-4 text-center">
                          <Upload className="w-6 h-6 mb-1.5 text-gray-400" />
                          <p className="text-xs text-gray-600">
                            {uploadingField === field.key
                              ? "Uploading..."
                              : "Click to upload PNG, JPG, WEBP (10MB) or MP4, MOV (50MB)"}
                          </p>
                        </div>
                        <input
                          type="file"
                          className="hidden"
                          accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime"
                          disabled={uploadingField === field.key}
                          onChange={(e) =>
                            handleStage2FileUpload(field, e.target.files?.[0])
                          }
                        />
                      </label>
                    )
                  ) : (
                    <input
                      type={field.type === "url" ? "url" : "text"}
                      required={isRequired}
                      placeholder={field.placeholder ?? ""}
                      value={typeof draftVal === "string" ? draftVal : ""}
                      onChange={(e) =>
                        setStage2Draft((prev) => ({
                          ...prev,
                          [field.key]: e.target.value,
                        }))
                      }
                      className="block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm"
                    />
                  )}
                </div>
              );
            })}

            {hasEditableStage2 && (
              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={submitting || uploadingField !== null}
                  className="w-full sm:w-auto inline-flex justify-center items-center rounded-md border border-transparent bg-indigo-600 px-6 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
                >
                  <Send className="w-4 h-4 mr-2" />
                  {submitting ? "Saving Stage 2..." : "Save Stage 2"}
                </button>
              </div>
            )}
          </form>
        )}
      </section>
    </div>
  );
}
