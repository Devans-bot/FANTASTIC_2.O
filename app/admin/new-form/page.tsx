"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Copy,
  Eye,
  Lock,
  Plus,
  Send,
  Sliders,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import {
  FORM_FIELD_CATALOG,
  SECTION_LABELS,
  STAGE_SECTIONS,
  type BrandOptionKind,
  type CatalogField,
  type FieldSection,
  type FieldStage,
} from "@/lib/form-catalog";
import {
  formConfigSchema,
  getDefaultFormConfig,
  resolveStaticFieldOptions,
  type FormConfig,
} from "@/lib/validation";
import {
  createTemporaryForm,
  listExistingUsers,
  sendFormToUsers,
  type ExistingUserItem,
} from "./actions";

function generateSuggestedId() {
  const randomNum = Math.floor(10 + Math.random() * 90);
  return `SOAP_${randomNum}`;
}

export default function NewFormPage() {
  const router = useRouter();

  const [config, setConfig] = useState<FormConfig>(() =>
    getDefaultFormConfig({ id: "SOAP_10", submission_limit: 10 })
  );
  const [previewStage, setPreviewStage] = useState<FieldStage>(1);
  const [previewBrand, setPreviewBrand] = useState<string>("");

  const [newOptionInputs, setNewOptionInputs] = useState<Record<string, string>>({});
  const [newBrandName, setNewBrandName] = useState("");
  const [newBrandItemInputs, setNewBrandItemInputs] = useState<Record<string, string>>({});

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [createdFormId, setCreatedFormId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Send to existing users modal state
  const [sendModalOpen, setSendModalOpen] = useState(false);
  const [existingUsers, setExistingUsers] = useState<ExistingUserItem[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [sendingToUsers, setSendingToUsers] = useState(false);
  const [sendUsersError, setSendUsersError] = useState<string | null>(null);
  const [sendUsersSuccess, setSendUsersSuccess] = useState<string | null>(null);

  useEffect(() => {
    setConfig((prev) => ({
      ...prev,
      id: generateSuggestedId(),
    }));
  }, []);

  const brandNames = useMemo(() => {
    const fromField = config.fields["brand"]?.options ?? [];
    const fromConfig = Object.keys(config.brandConfig);
    return Array.from(new Set([...fromField, ...fromConfig]));
  }, [config.fields, config.brandConfig]);

  const handleToggleStage = (stage: FieldStage) => {
    setConfig((prev) => ({
      ...prev,
      stages: {
        ...prev.stages,
        [stage === 1 ? "stage1" : "stage2"]:
          !prev.stages[stage === 1 ? "stage1" : "stage2"],
      },
    }));
  };

  const handleToggleField = (field: CatalogField) => {
    setConfig((prev) => {
      const current = prev.fields[field.key];
      return {
        ...prev,
        fields: {
          ...prev.fields,
          [field.key]: {
            ...current,
            enabled: !current?.enabled,
          },
        },
      };
    });
  };

  const handleToggleRequired = (field: CatalogField) => {
    if (!field.allowRequiredOverride) return;
    setConfig((prev) => {
      const current = prev.fields[field.key];
      return {
        ...prev,
        fields: {
          ...prev.fields,
          [field.key]: {
            ...current,
            required: !current?.required,
          },
        },
      };
    });
  };

  const handleAddStaticOption = (fieldKey: string) => {
    const val = (newOptionInputs[fieldKey] ?? "").trim();
    if (!val) return;
    setConfig((prev) => {
      const current = prev.fields[fieldKey];
      const existing = current?.options ?? [];
      if (existing.includes(val)) return prev;
      return {
        ...prev,
        fields: {
          ...prev.fields,
          [fieldKey]: {
            ...current,
            options: [...existing, val],
          },
        },
      };
    });
    setNewOptionInputs((prev) => ({ ...prev, [fieldKey]: "" }));
  };

  const handleRemoveStaticOption = (fieldKey: string, optionToRemove: string) => {
    setConfig((prev) => {
      const current = prev.fields[fieldKey];
      const existing = current?.options ?? [];
      return {
        ...prev,
        fields: {
          ...prev.fields,
          [fieldKey]: {
            ...current,
            options: existing.filter((opt) => opt !== optionToRemove),
          },
        },
      };
    });
  };

  const handleAddBrand = () => {
    const trimmed = newBrandName.trim();
    if (!trimmed) return;
    setConfig((prev) => {
      const brandOpts = prev.fields["brand"]?.options ?? [];
      const updatedBrandOpts = brandOpts.includes(trimmed)
        ? brandOpts
        : [...brandOpts, trimmed];
      return {
        ...prev,
        fields: {
          ...prev.fields,
          brand: {
            ...prev.fields["brand"],
            options: updatedBrandOpts,
          },
        },
        brandConfig: {
          ...prev.brandConfig,
          [trimmed]: prev.brandConfig[trimmed] ?? {
            ordered: [],
            wanted: [],
            asin: [],
          },
        },
      };
    });
    setNewBrandName("");
  };

  const handleAddBrandItem = (brand: string, kind: BrandOptionKind) => {
    const inputKey = `${brand}:${kind}`;
    const val = (newBrandItemInputs[inputKey] ?? "").trim();
    if (!val) return;
    setConfig((prev) => {
      const currentBrand = prev.brandConfig[brand] ?? {
        ordered: [],
        wanted: [],
        asin: [],
      };
      if (currentBrand[kind].includes(val)) return prev;
      return {
        ...prev,
        brandConfig: {
          ...prev.brandConfig,
          [brand]: {
            ...currentBrand,
            [kind]: [...currentBrand[kind], val],
          },
        },
      };
    });
    setNewBrandItemInputs((prev) => ({ ...prev, [inputKey]: "" }));
  };

  const handleRemoveBrandItem = (
    brand: string,
    kind: BrandOptionKind,
    val: string
  ) => {
    setConfig((prev) => {
      const currentBrand = prev.brandConfig[brand];
      if (!currentBrand) return prev;
      return {
        ...prev,
        brandConfig: {
          ...prev.brandConfig,
          [brand]: {
            ...currentBrand,
            [kind]: currentBrand[kind].filter((item) => item !== val),
          },
        },
      };
    });
  };

  const handleToggleRestriction = (
    key: "brands" | "platforms" | "dealTypes",
    value: string
  ) => {
    setConfig((prev) => {
      const current = prev.restrictions?.[key] ?? [];
      const next = current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value];
      return {
        ...prev,
        restrictions: {
          ...prev.restrictions,
          [key]: next,
        },
      };
    });
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const parsed = formConfigSchema.safeParse(config);
    if (!parsed.success) {
      setError(parsed.error.errors[0].message);
      setLoading(false);
      return;
    }

    const res = await createTemporaryForm(parsed.data);

    if (res.error) {
      setError(res.error);
      setLoading(false);
    } else if (res.success && res.formId) {
      setCreatedFormId(res.formId);
      setLoading(false);
    }
  };

  const getShareUrl = (id: string) => {
    const domain = process.env.NEXT_PUBLIC_APP_URL || window.location.origin;
    return `${domain}/f/${id}`;
  };

  const handleCopyLink = (id: string) => {
    navigator.clipboard.writeText(getShareUrl(id));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleOpenSendModal = async () => {
    setSendModalOpen(true);
    setSendUsersError(null);
    setSendUsersSuccess(null);
    setLoadingUsers(true);

    const res = await listExistingUsers();
    if (res.error) {
      setSendUsersError(res.error);
    } else if (res.users) {
      setExistingUsers(res.users);
    }
    setLoadingUsers(false);
  };

  const toggleUserSelection = (userId: string) => {
    setSelectedUserIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  const handleToggleSelectAllUsers = () => {
    if (selectedUserIds.length === existingUsers.length) {
      setSelectedUserIds([]);
    } else {
      setSelectedUserIds(existingUsers.map((u) => u.id));
    }
  };

  const handleSendToSelectedUsers = async () => {
    if (!createdFormId) return;
    setSendingToUsers(true);
    setSendUsersError(null);
    setSendUsersSuccess(null);

    const res = await sendFormToUsers(createdFormId, selectedUserIds);
    if (res.error) {
      setSendUsersError(res.error);
    } else if (res.success) {
      setSendUsersSuccess(
        `Form sent to ${res.count} user${res.count === 1 ? "" : "s"}!`
      );
      setSelectedUserIds([]);
    }
    setSendingToUsers(false);
  };

  const previewFieldsBySection = useMemo(() => {
    const sections = STAGE_SECTIONS[previewStage];
    return sections
      .map((section) => {
        const fields = FORM_FIELD_CATALOG.filter(
          (f) => f.section === section && config.fields[f.key]?.enabled
        );
        return { section, fields };
      })
      .filter((group) => group.fields.length > 0);
  }, [previewStage, config.fields]);

  const anyBrandDependentEnabled =
    config.fields["product_ordered"]?.enabled ||
    config.fields["product_wanted"]?.enabled ||
    config.fields["asin"]?.enabled;

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
            Create Custom Order Form
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Configure form settings, pick fields &amp; options, and preview the
            respondent experience.
          </p>
        </div>
        <button
          type="button"
          onClick={() => router.push("/admin/dashboard")}
          className="inline-flex items-center self-start sm:self-auto text-sm font-medium text-indigo-600 hover:text-indigo-900"
        >
          <ArrowLeft className="w-4 h-4 mr-1" /> Back to Dashboard
        </button>
      </div>

      {createdFormId ? (
        <div className="bg-white shadow rounded-lg p-8 border border-gray-200 space-y-6 text-center max-w-3xl mx-auto">
          <div className="w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto text-xl font-bold">
            ✓
          </div>
          <h2 className="text-xl font-bold text-gray-900">
            Form Created Successfully!
          </h2>
          <p className="text-sm text-gray-600">
            Your custom form{" "}
            <span className="font-mono font-semibold">{createdFormId}</span> is
            now active and ready for submissions.
          </p>

          <div className="bg-gray-50 p-4 rounded-md border border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-4">
            <span className="font-mono text-sm text-indigo-600 break-all">
              {getShareUrl(createdFormId)}
            </span>
            <div className="flex gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={() => handleCopyLink(createdFormId)}
                className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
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
                onClick={handleOpenSendModal}
                className="inline-flex items-center px-3 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
              >
                <Users className="w-4 h-4 mr-1.5" />
                Send to existing users
              </button>
            </div>
          </div>

          {sendUsersSuccess && !sendModalOpen && (
            <div className="bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded text-sm">
              {sendUsersSuccess}
            </div>
          )}

          {/* Send to existing users modal */}
          {sendModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
              <div className="bg-white rounded-lg max-w-lg w-full max-h-[85vh] flex flex-col shadow-xl border border-gray-200 text-left">
                <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
                  <div>
                    <h3 className="text-base font-semibold text-gray-900">
                      Send Form to Existing Users
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Click any user to select them, then click Send.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSendModalOpen(false)}
                    className="text-gray-400 hover:text-gray-600 p-1"
                    aria-label="Close modal"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-5 space-y-3 overflow-y-auto flex-1">
                  {sendUsersError && (
                    <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-xs">
                      {sendUsersError}
                    </div>
                  )}
                  {sendUsersSuccess && (
                    <div className="bg-green-50 border border-green-200 text-green-800 px-3 py-2 rounded text-xs">
                      {sendUsersSuccess}
                    </div>
                  )}

                  {loadingUsers ? (
                    <p className="text-sm text-gray-500 text-center py-6">
                      Loading users...
                    </p>
                  ) : existingUsers.length === 0 ? (
                    <p className="text-sm text-gray-500 text-center py-6">
                      No registered users found.
                    </p>
                  ) : (
                    <>
                      <div className="flex items-center justify-between text-xs text-gray-600 pb-1">
                        <span>
                          {selectedUserIds.length} of {existingUsers.length}{" "}
                          selected
                        </span>
                        <button
                          type="button"
                          onClick={handleToggleSelectAllUsers}
                          className="font-medium text-indigo-600 hover:text-indigo-800"
                        >
                          {selectedUserIds.length === existingUsers.length
                            ? "Deselect all"
                            : "Select all"}
                        </button>
                      </div>

                      <div className="divide-y divide-gray-200 border border-gray-200 rounded-md">
                        {existingUsers.map((u) => {
                          const checked = selectedUserIds.includes(u.id);
                          return (
                            <div
                              key={u.id}
                              onClick={() => toggleUserSelection(u.id)}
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
                                onChange={() => toggleUserSelection(u.id)}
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
                    onClick={() => setSendModalOpen(false)}
                    className="w-full sm:w-auto px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    disabled={sendingToUsers || selectedUserIds.length === 0}
                    onClick={handleSendToSelectedUsers}
                    className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50"
                  >
                    <Send className="w-4 h-4 mr-1.5" />
                    {sendingToUsers
                      ? "Sending..."
                      : `Send (${selectedUserIds.length})`}
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-center gap-4 pt-4">
            <button
              type="button"
              onClick={() => router.push(`/admin/forms/${createdFormId}`)}
              className="px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
            >
              Preview Form (Admin View)
            </button>
            <button
              type="button"
              onClick={() => {
                setCreatedFormId(null);
                setConfig(
                  getDefaultFormConfig({
                    id: generateSuggestedId(),
                    submission_limit: 10,
                  })
                );
              }}
              className="px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
            >
              Create Another Form
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleCreate} className="space-y-8">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded text-sm">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Settings & Field Picker */}
            <div className="lg:col-span-7 space-y-8">
              {/* Section 1: Settings */}
              <section className="bg-white shadow rounded-lg p-6 border border-gray-200 space-y-5">
                <div className="flex items-center gap-2 border-b border-gray-200 pb-3">
                  <Sliders className="w-5 h-5 text-indigo-600" />
                  <h2 className="text-lg font-semibold text-gray-900">
                    1. Form Settings
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-gray-700">
                      Form Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. June Amazon Promotion Batch 1"
                      value={config.name}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, name: e.target.value }))
                      }
                      className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Form ID * (3–32 chars)
                    </label>
                    <input
                      type="text"
                      required
                      value={config.id}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, id: e.target.value }))
                      }
                      className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm font-mono"
                    />
                    <p className="mt-1 text-xs text-gray-500">
                      Public URL: /f/{config.id || "[formId]"}
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Submission Limit *
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={config.submission_limit}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          submission_limit: Number(e.target.value),
                        }))
                      }
                      className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 sm:text-sm"
                    />
                    <p className="mt-1 text-xs text-gray-500">
                      Max accepted orders before &ldquo;Request full.&rdquo;
                    </p>
                  </div>
                </div>

                {/* Stages Included */}
                <div className="pt-2 border-t border-gray-100">
                  <p className="text-sm font-medium text-gray-700 mb-2">
                    Included Stages
                  </p>
                  <div className="flex flex-wrap gap-4">
                    <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.stages.stage1}
                        onChange={() => handleToggleStage(1)}
                        className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span>Stage 1 (Initial Order)</span>
                    </label>
                    <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.stages.stage2}
                        onChange={() => handleToggleStage(2)}
                        className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span>Stage 2 (Post-Delivery after Approval)</span>
                    </label>
                  </div>
                </div>

                {/* Optional Restrictions */}
                <div className="pt-2 border-t border-gray-100 space-y-3">
                  <div>
                    <p className="text-sm font-medium text-gray-700">
                      Optional Restrictions
                    </p>
                    <p className="text-xs text-gray-500">
                      Leave unchecked to allow all configured options for that
                      field.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                    <div className="bg-gray-50 p-3 rounded border border-gray-200 space-y-1.5">
                      <p className="font-semibold text-gray-700">
                        Allowed Brands
                      </p>
                      {(config.fields["brand"]?.options ?? []).map((b) => (
                        <label
                          key={b}
                          className="flex items-center gap-1.5 text-gray-700 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={
                              config.restrictions?.brands?.includes(b) ?? false
                            }
                            onChange={() => handleToggleRestriction("brands", b)}
                            className="rounded border-gray-300 text-indigo-600"
                          />
                          <span>{b}</span>
                        </label>
                      ))}
                    </div>

                    <div className="bg-gray-50 p-3 rounded border border-gray-200 space-y-1.5">
                      <p className="font-semibold text-gray-700">
                        Allowed Platforms
                      </p>
                      {(config.fields["platform"]?.options ?? []).map((p) => (
                        <label
                          key={p}
                          className="flex items-center gap-1.5 text-gray-700 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={
                              config.restrictions?.platforms?.includes(p) ??
                              false
                            }
                            onChange={() =>
                              handleToggleRestriction("platforms", p)
                            }
                            className="rounded border-gray-300 text-indigo-600"
                          />
                          <span>{p}</span>
                        </label>
                      ))}
                    </div>

                    <div className="bg-gray-50 p-3 rounded border border-gray-200 space-y-1.5">
                      <p className="font-semibold text-gray-700">
                        Allowed Deal Types
                      </p>
                      {(config.fields["deal_type"]?.options ?? []).map((d) => (
                        <label
                          key={d}
                          className="flex items-center gap-1.5 text-gray-700 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={
                              config.restrictions?.dealTypes?.includes(d) ??
                              false
                            }
                            onChange={() =>
                              handleToggleRestriction("dealTypes", d)
                            }
                            className="rounded border-gray-300 text-indigo-600"
                          />
                          <span>{d}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </section>

              {/* Section 2: Field Picker */}
              <section className="bg-white shadow rounded-lg p-6 border border-gray-200 space-y-6">
                <div className="border-b border-gray-200 pb-3">
                  <h2 className="text-lg font-semibold text-gray-900">
                    2. Field Picker &amp; Options
                  </h2>
                  <p className="text-xs text-gray-500 mt-1">
                    Toggle fields on/off, adjust required flags where allowed,
                    and customize static or brand-dependent options.
                  </p>
                </div>

                {(Object.keys(SECTION_LABELS) as FieldSection[]).map(
                  (section) => {
                    const sectionFields = FORM_FIELD_CATALOG.filter(
                      (f) => f.section === section
                    );
                    const stage = sectionFields[0]?.stage ?? 1;
                    const stageEnabled =
                      stage === 1 ? config.stages.stage1 : config.stages.stage2;

                    return (
                      <div
                        key={section}
                        className={`space-y-3 ${
                          !stageEnabled ? "opacity-50" : ""
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <h3 className="text-sm font-semibold text-gray-800 uppercase tracking-wide">
                            {SECTION_LABELS[section]}
                          </h3>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                            Stage {stage}
                            {!stageEnabled ? " (Disabled)" : ""}
                          </span>
                        </div>

                        <div className="divide-y divide-gray-200 border border-gray-200 rounded-md">
                          {sectionFields.map((field) => {
                            const entry = config.fields[field.key];
                            const isStaticOptionField =
                              (field.type === "select" ||
                                field.type === "checkbox") &&
                              !field.dependsOn;

                            return (
                              <div key={field.key} className="p-3.5 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-3">
                                    <input
                                      type="checkbox"
                                      disabled={!stageEnabled}
                                      checked={entry?.enabled ?? false}
                                      onChange={() => handleToggleField(field)}
                                      className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                                    />
                                    <div>
                                      <p className="text-sm font-medium text-gray-900">
                                        {field.label}
                                      </p>
                                      <p className="text-xs text-gray-500 font-mono">
                                        {field.key} · {field.type}
                                        {field.dependsOn
                                          ? ` · depends on ${field.dependsOn}`
                                          : ""}
                                      </p>
                                    </div>
                                  </div>

                                  <label
                                    className={`inline-flex items-center gap-1.5 text-xs ${
                                      field.allowRequiredOverride
                                        ? "text-gray-700 cursor-pointer"
                                        : "text-gray-400 cursor-not-allowed"
                                    }`}
                                  >
                                    <input
                                      type="checkbox"
                                      disabled={
                                        !stageEnabled ||
                                        !entry?.enabled ||
                                        !field.allowRequiredOverride
                                      }
                                      checked={entry?.required ?? false}
                                      onChange={() =>
                                        handleToggleRequired(field)
                                      }
                                      className="rounded border-gray-300 text-indigo-600"
                                    />
                                    <span>Required</span>
                                    {!field.allowRequiredOverride && (
                                      <Lock className="w-3 h-3 text-gray-400" />
                                    )}
                                  </label>
                                </div>

                                {/* Static Options Editor */}
                                {entry?.enabled &&
                                  stageEnabled &&
                                  isStaticOptionField && (
                                    <div className="pl-7 space-y-2">
                                      <div className="flex flex-wrap gap-1.5">
                                        {(entry.options ?? []).map((opt) => (
                                          <span
                                            key={opt}
                                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-indigo-50 text-indigo-700 text-xs border border-indigo-100"
                                          >
                                            {opt}
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleRemoveStaticOption(
                                                  field.key,
                                                  opt
                                                )
                                              }
                                              className="text-indigo-400 hover:text-indigo-700"
                                              aria-label={`Remove ${opt}`}
                                            >
                                              <Trash2 className="w-3 h-3" />
                                            </button>
                                          </span>
                                        ))}
                                      </div>

                                      <div className="flex gap-2">
                                        <input
                                          type="text"
                                          placeholder={`Add ${field.label} option...`}
                                          value={
                                            newOptionInputs[field.key] ?? ""
                                          }
                                          onChange={(e) =>
                                            setNewOptionInputs((prev) => ({
                                              ...prev,
                                              [field.key]: e.target.value,
                                            }))
                                          }
                                          onKeyDown={(e) => {
                                            if (e.key === "Enter") {
                                              e.preventDefault();
                                              handleAddStaticOption(field.key);
                                            }
                                          }}
                                          className="flex-1 rounded-md border border-gray-300 px-2.5 py-1 text-xs focus:border-indigo-500 focus:outline-none"
                                        />
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleAddStaticOption(field.key)
                                          }
                                          className="inline-flex items-center px-2.5 py-1 border border-gray-300 rounded-md text-xs font-medium text-gray-700 bg-white hover:bg-gray-50"
                                        >
                                          <Plus className="w-3 h-3 mr-1" /> Add
                                        </button>
                                      </div>
                                    </div>
                                  )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  }
                )}

                {/* Per-Brand Product Config */}
                {config.stages.stage1 && anyBrandDependentEnabled && (
                  <div className="pt-4 border-t border-gray-200 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-gray-900">
                          Per-Brand Products &amp; ASINs
                        </h3>
                        <p className="text-xs text-gray-500">
                          Configure options shown when a respondent selects each
                          brand.
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="New brand name..."
                          value={newBrandName}
                          onChange={(e) => setNewBrandName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleAddBrand();
                            }
                          }}
                          className="rounded-md border border-gray-300 px-2.5 py-1 text-xs focus:border-indigo-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={handleAddBrand}
                          className="inline-flex items-center px-2.5 py-1 border border-gray-300 rounded-md text-xs font-medium text-gray-700 bg-white hover:bg-gray-50"
                        >
                          <Plus className="w-3 h-3 mr-1" /> Brand
                        </button>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {brandNames.map((brand) => {
                        const brandCfg = config.brandConfig[brand] ?? {
                          ordered: [],
                          wanted: [],
                          asin: [],
                        };
                        return (
                          <div
                            key={brand}
                            className="border border-gray-200 rounded-md p-3.5 bg-gray-50 space-y-3"
                          >
                            <p className="text-sm font-semibold text-gray-800">
                              {brand}
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                              {(
                                [
                                  ["ordered", "Product Ordered"],
                                  ["wanted", "Product Wanted"],
                                  ["asin", "ASIN"],
                                ] as Array<[BrandOptionKind, string]>
                              ).map(([kind, label]) => {
                                const inputKey = `${brand}:${kind}`;
                                return (
                                  <div
                                    key={kind}
                                    className="bg-white p-2.5 rounded border border-gray-200 space-y-2"
                                  >
                                    <p className="text-xs font-medium text-gray-700">
                                      {label}
                                    </p>
                                    <div className="flex flex-wrap gap-1">
                                      {brandCfg[kind].map((item) => (
                                        <span
                                          key={item}
                                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-gray-100 text-gray-800 text-xs"
                                        >
                                          {item}
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleRemoveBrandItem(
                                                brand,
                                                kind,
                                                item
                                              )
                                            }
                                            className="text-gray-400 hover:text-red-600"
                                          >
                                            ×
                                          </button>
                                        </span>
                                      ))}
                                    </div>
                                    <div className="flex gap-1">
                                      <input
                                        type="text"
                                        placeholder="Add..."
                                        value={
                                          newBrandItemInputs[inputKey] ?? ""
                                        }
                                        onChange={(e) =>
                                          setNewBrandItemInputs((prev) => ({
                                            ...prev,
                                            [inputKey]: e.target.value,
                                          }))
                                        }
                                        onKeyDown={(e) => {
                                          if (e.key === "Enter") {
                                            e.preventDefault();
                                            handleAddBrandItem(brand, kind);
                                          }
                                        }}
                                        className="w-full rounded border border-gray-300 px-2 py-1 text-xs focus:border-indigo-500 focus:outline-none"
                                      />
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleAddBrandItem(brand, kind)
                                        }
                                        className="px-2 py-1 border border-gray-300 rounded text-xs bg-gray-50 hover:bg-gray-100"
                                      >
                                        +
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full sm:w-auto inline-flex justify-center rounded-md border border-transparent bg-indigo-600 px-6 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
                >
                  {loading ? "Creating Form..." : "Create Custom Form"}
                </button>
              </div>
            </div>

            {/* Right Column: Live Preview */}
            <div className="lg:col-span-5 lg:sticky lg:top-6">
              <section className="bg-white shadow rounded-lg border border-gray-200 overflow-hidden">
                <div className="bg-gray-50 px-5 py-3.5 border-b border-gray-200 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Eye className="w-4 h-4 text-indigo-600" />
                    <h2 className="text-sm font-semibold text-gray-900">
                      3. Live Preview
                    </h2>
                  </div>

                  {/* Stage Switch */}
                  <div className="inline-flex rounded-md shadow-sm bg-white border border-gray-300 p-0.5">
                    <button
                      type="button"
                      onClick={() => setPreviewStage(1)}
                      className={`px-2.5 py-1 text-xs font-medium rounded ${
                        previewStage === 1
                          ? "bg-indigo-600 text-white"
                          : "text-gray-600 hover:text-gray-900"
                      }`}
                    >
                      Stage 1
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewStage(2)}
                      className={`px-2.5 py-1 text-xs font-medium rounded ${
                        previewStage === 2
                          ? "bg-indigo-600 text-white"
                          : "text-gray-600 hover:text-gray-900"
                      }`}
                    >
                      Stage 2
                    </button>
                  </div>
                </div>

                <div className="p-5 space-y-6 max-h-[80vh] overflow-y-auto">
                  <div className="border-b border-gray-200 pb-3">
                    <h3 className="text-lg font-bold text-gray-900">
                      {config.name || "Untitled Order Form"}
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {previewStage === 1
                        ? "Stage 1: Initial Order Details"
                        : "Stage 2: Post-Delivery (unlocked after admin approval)"}
                    </p>
                  </div>

                  {!(previewStage === 1
                    ? config.stages.stage1
                    : config.stages.stage2) ? (
                    <div className="text-center py-8 text-sm text-gray-500 bg-gray-50 rounded-md border border-dashed border-gray-300">
                      Stage {previewStage} is currently disabled for this form.
                    </div>
                  ) : previewFieldsBySection.length === 0 ? (
                    <div className="text-center py-8 text-sm text-gray-500 bg-gray-50 rounded-md border border-dashed border-gray-300">
                      No fields enabled in Stage {previewStage}.
                    </div>
                  ) : (
                    previewFieldsBySection.map(({ section, fields }) => (
                      <div key={section} className="space-y-3">
                        <h4 className="text-sm font-medium text-gray-900 border-b border-gray-100 pb-1">
                          {SECTION_LABELS[section]}
                        </h4>

                        {fields.map((field) => {
                          const entry = config.fields[field.key];
                          const isRequired = field.allowRequiredOverride
                            ? entry?.required
                            : field.defaultRequired;

                          let options: string[] = [];
                          if (field.dependsOn === "brand" && field.brandKind) {
                            options = previewBrand
                              ? config.brandConfig[previewBrand]?.[
                                  field.brandKind
                                ] ?? []
                              : [];
                          } else if (
                            field.type === "select" ||
                            field.type === "checkbox"
                          ) {
                            options = resolveStaticFieldOptions(field, config);
                          }

                          return (
                            <div key={field.key} className="space-y-1">
                              <label className="block text-xs font-medium text-gray-700">
                                {field.label}{" "}
                                {isRequired && (
                                  <span className="text-red-500">*</span>
                                )}
                              </label>

                              {field.type === "checkbox" && (
                                <div className="space-y-1.5 pt-0.5">
                                  {options.map((opt) => (
                                    <label
                                      key={opt}
                                      className="flex items-center gap-2 text-xs text-gray-700"
                                    >
                                      <input
                                        type="checkbox"
                                        disabled
                                        className="rounded border-gray-300 text-indigo-600"
                                      />
                                      <span>{opt}</span>
                                    </label>
                                  ))}
                                </div>
                              )}

                              {field.type === "select" && (
                                <select
                                  value={
                                    field.key === "brand" ? previewBrand : ""
                                  }
                                  onChange={(e) => {
                                    if (field.key === "brand") {
                                      setPreviewBrand(e.target.value);
                                    }
                                  }}
                                  className="block w-full rounded-md border border-gray-300 px-2.5 py-1.5 text-xs bg-white"
                                >
                                  <option value="">
                                    {field.dependsOn === "brand" && !previewBrand
                                      ? "Select a Brand first..."
                                      : `Select ${field.label}...`}
                                  </option>
                                  {options.map((opt) => (
                                    <option key={opt} value={opt}>
                                      {opt}
                                    </option>
                                  ))}
                                </select>
                              )}

                              {(field.type === "short_text" ||
                                field.type === "phone" ||
                                field.type === "url" ||
                                field.type === "number") && (
                                <input
                                  type={
                                    field.type === "number"
                                      ? "number"
                                      : field.type === "url"
                                      ? "url"
                                      : "text"
                                  }
                                  disabled
                                  placeholder={field.placeholder ?? ""}
                                  className="block w-full rounded-md border border-gray-300 px-2.5 py-1.5 text-xs bg-gray-50"
                                />
                              )}

                              {field.type === "file" && (
                                <div className="border border-dashed border-gray-300 rounded-md p-3 text-center bg-gray-50">
                                  <Upload className="w-4 h-4 text-gray-400 mx-auto mb-1" />
                                  <span className="text-xs text-gray-500">
                                    Upload {field.label}
                                  </span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ))
                  )}
                </div>
              </section>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
