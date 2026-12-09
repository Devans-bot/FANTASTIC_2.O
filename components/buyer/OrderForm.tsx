"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, Lock, Send } from "lucide-react";
import LimitReachedDialog from "@/components/buyer/LimitReachedDialog";
import ScreenshotUpload from "@/components/buyer/ScreenshotUpload";
import {
  getOpenAsinsByBrand,
  getProductsByBrand,
  submitPhase1Order,
} from "@/lib/queries/buyer";
import { deleteOrderScreenshot, uploadOrderScreenshot } from "@/lib/storage";
import { createClient } from "@/lib/supabase/client";
import type { Brand, FormOption, OpenAsinOption, Product } from "@/types/db";

interface OrderFormProps {
  userId: string;
  brands: Brand[];
  platforms: FormOption[];
  dealTypes: FormOption[];
  managers: FormOption[];
}

const CONTACT_REGEX = /^\d{7,15}$/;

export default function OrderForm({
  userId,
  brands,
  platforms,
  dealTypes,
  managers,
}: OrderFormProps) {
  const router = useRouter();
  const supabase = createClient();

  const [profileName, setProfileName] = useState("");
  const [brandId, setBrandId] = useState("");
  const [productOrderedId, setProductOrderedId] = useState("");
  const [productWantedId, setProductWantedId] = useState("");
  const [asinOrderId, setAsinOrderId] = useState("");
  const [platformId, setPlatformId] = useState("");
  const [dealTypeId, setDealTypeId] = useState("");
  const [orderAmount, setOrderAmount] = useState("");
  const [managerId, setManagerId] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [orderLink, setOrderLink] = useState("");
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [openAsins, setOpenAsins] = useState<OpenAsinOption[]>([]);
  const [loadingBrandData, setLoadingBrandData] = useState(false);

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [limitDialogOpen, setLimitDialogOpen] = useState(false);

  useEffect(() => {
    if (!brandId) {
      setProducts([]);
      setOpenAsins([]);
      return;
    }

    let cancelled = false;
    async function loadBrandOptions() {
      setLoadingBrandData(true);
      const [prodRes, asinRes] = await Promise.all([
        getProductsByBrand(supabase, brandId),
        getOpenAsinsByBrand(supabase, brandId),
      ]);
      if (cancelled) return;

      if (prodRes.error || asinRes.error) {
        setSubmitError(prodRes.error || asinRes.error);
      } else {
        setProducts(prodRes.data);
        setOpenAsins(asinRes.data);
      }
      setLoadingBrandData(false);
    }

    loadBrandOptions();
    return () => {
      cancelled = true;
    };
  }, [brandId, supabase]);

  const filteredAsins = useMemo(() => {
    if (!productWantedId) return openAsins;
    return openAsins.filter((a) => a.product_id === productWantedId);
  }, [openAsins, productWantedId]);

  const handleBrandChange = (newBrandId: string) => {
    setBrandId(newBrandId);
    setProductOrderedId("");
    setProductWantedId("");
    setAsinOrderId("");
    setSubmitError(null);
  };

  const handleProductWantedChange = (newProductWantedId: string) => {
    setProductWantedId(newProductWantedId);
    if (asinOrderId) {
      const selectedAsin = openAsins.find((a) => a.id === asinOrderId);
      if (
        selectedAsin &&
        newProductWantedId &&
        selectedAsin.product_id !== newProductWantedId
      ) {
        setAsinOrderId("");
      }
    }
  };

  const handleAsinChange = (newAsinOrderId: string) => {
    setAsinOrderId(newAsinOrderId);
    setSubmitError(null);
    if (newAsinOrderId && !productWantedId) {
      const chosen = openAsins.find((a) => a.id === newAsinOrderId);
      if (chosen?.product_id) {
        setProductWantedId(chosen.product_id);
      }
    }
  };

  // Field-level validation
  const fieldErrors = useMemo(() => {
    const errs: Record<string, string> = {};

    if (!profileName.trim()) {
      errs.profileName = "Profile Name is required.";
    }
    if (!brandId) {
      errs.brandId = "Brand is required.";
    }
    if (!productOrderedId) {
      errs.productOrderedId = "Product Ordered is required.";
    }
    if (!productWantedId) {
      errs.productWantedId = "Product Wanted is required.";
    }
    if (!asinOrderId) {
      errs.asinOrderId = "ASIN is required.";
    } else if (productWantedId) {
      const chosenAsin = openAsins.find((a) => a.id === asinOrderId);
      if (chosenAsin && chosenAsin.product_id !== productWantedId) {
        errs.asinOrderId = "ASIN must match the selected Product Wanted.";
      }
    }
    if (!platformId) {
      errs.platformId = "Platform is required.";
    }
    if (!dealTypeId) {
      errs.dealTypeId = "Deal Type is required.";
    }

    const parsedAmount = Number(orderAmount);
    if (
      orderAmount.trim() === "" ||
      Number.isNaN(parsedAmount) ||
      parsedAmount < 0
    ) {
      errs.orderAmount = "Order Amount must be a number ≥ 0.";
    }

    if (!managerId) {
      errs.managerId = "Manager is required.";
    }
    if (!CONTACT_REGEX.test(contactNumber.trim())) {
      errs.contactNumber = "Contact Number must be 7 to 15 digits only.";
    }
    const trimmedLink = orderLink.trim();
    if (
      !trimmedLink.startsWith("http://") &&
      !trimmedLink.startsWith("https://")
    ) {
      errs.orderLink = "Order Link must start with http:// or https://.";
    }
    if (!screenshotFile) {
      errs.screenshotFile = "Order ID Screenshot is required.";
    }

    return errs;
  }, [
    profileName,
    brandId,
    productOrderedId,
    productWantedId,
    asinOrderId,
    openAsins,
    platformId,
    dealTypeId,
    orderAmount,
    managerId,
    contactNumber,
    orderLink,
    screenshotFile,
  ]);

  const isFormValid = Object.keys(fieldErrors).length === 0;

  const markTouched = (field: string) =>
    setTouched((prev) => ({ ...prev, [field]: true }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid || !screenshotFile || submitting) return;

    setSubmitting(true);
    setSubmitError(null);

    // 1. Compress and upload screenshot
    const uploadRes = await uploadOrderScreenshot(
      supabase,
      userId,
      screenshotFile
    );

    if (uploadRes.error || !uploadRes.path) {
      setSubmitError(uploadRes.error ?? "Failed to upload screenshot.");
      setSubmitting(false);
      return;
    }

    const uploadedPath = uploadRes.path;

    // 2. Call RPC submit_phase1_order
    const { result, error: rpcError } = await submitPhase1Order(supabase, {
      asinOrderId,
      brandId,
      productOrderedId,
      productWantedId,
      platformId,
      dealTypeId,
      managerId,
      profileName: profileName.trim(),
      orderAmount: Number(Number(orderAmount).toFixed(2)),
      contactNumber: contactNumber.trim(),
      orderLink: orderLink.trim(),
      screenshotPath: uploadedPath,
    });

    if (rpcError || !result) {
      await deleteOrderScreenshot(supabase, uploadedPath);
      setSubmitError(rpcError ?? "Submission failed. Please try again.");
      setSubmitting(false);
      return;
    }

    if (result.ok) {
      router.push("/dashboard?submitted=1");
      router.refresh();
      return;
    }

    // Always delete uploaded file on non-success paths
    await deleteOrderScreenshot(supabase, uploadedPath);

    if (result.reason === "limit_reached") {
      setSubmitting(false);
      setLimitDialogOpen(true);
      return;
    }

    if (result.reason === "already_submitted") {
      setSubmitError("You have already submitted this ASIN");
      setSubmitting(false);
      return;
    }

    if (result.reason === "not_authenticated") {
      setSubmitError("Your session expired. Please sign in again.");
      setSubmitting(false);
      return;
    }

    setSubmitError(
      result.reason === "invalid_selection"
        ? "One or more selected options are no longer available. Please recheck your selections."
        : "Invalid order details. Please check all fields and try again."
    );
    setSubmitting(false);
  };

  return (
    <>
      <div className="space-y-6">
        {/* Stepper */}
        <div
          aria-label="Order steps"
          className="grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          <div className="rounded-lg border-2 border-indigo-600 bg-indigo-50 px-4 py-3 flex items-center gap-3">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-indigo-600 text-white text-xs font-bold flex-shrink-0">
              01
            </span>
            <span className="text-sm font-semibold text-indigo-950">
              01 Order Details
            </span>
          </div>
          <div className="rounded-lg border border-gray-200 bg-gray-100 px-4 py-3 flex items-center gap-3 text-gray-500">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-gray-300 text-gray-700 text-xs font-bold flex-shrink-0">
              02
            </span>
            <span className="text-sm font-medium inline-flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 flex-shrink-0" />
              02 Post-delivery details (locked until approval)
            </span>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-lg border border-gray-200 shadow-sm p-5 sm:p-6 space-y-8"
        >
          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          {/* Section 1: Profile Information */}
          <section className="space-y-4">
            <h2 className="text-base font-semibold text-gray-900 border-b border-gray-200 pb-2">
              Profile Information
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="profile-name"
                  className="block text-sm font-medium text-gray-700"
                >
                  Profile Name <span className="text-red-500">*</span>
                </label>
                <input
                  id="profile-name"
                  type="text"
                  required
                  value={profileName}
                  onBlur={() => markTouched("profileName")}
                  onChange={(e) => setProfileName(e.target.value)}
                  placeholder="Enter reviewer profile name"
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
                {touched.profileName && fieldErrors.profileName && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.profileName}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="brand-select"
                  className="block text-sm font-medium text-gray-700"
                >
                  Brand <span className="text-red-500">*</span>
                </label>
                <select
                  id="brand-select"
                  required
                  value={brandId}
                  onBlur={() => markTouched("brandId")}
                  onChange={(e) => handleBrandChange(e.target.value)}
                  className="mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="">Select Brand...</option>
                  {brands.map((brand) => (
                    <option key={brand.id} value={brand.id}>
                      {brand.name}
                    </option>
                  ))}
                </select>
                {touched.brandId && fieldErrors.brandId && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.brandId}
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Section 2: Product Details */}
          <section className="space-y-4">
            <h2 className="text-base font-semibold text-gray-900 border-b border-gray-200 pb-2">
              Product Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="product-ordered"
                  className="block text-sm font-medium text-gray-700"
                >
                  Product Ordered <span className="text-red-500">*</span>
                </label>
                <select
                  id="product-ordered"
                  required
                  disabled={!brandId || loadingBrandData}
                  value={productOrderedId}
                  onBlur={() => markTouched("productOrderedId")}
                  onChange={(e) => setProductOrderedId(e.target.value)}
                  className="mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:bg-gray-100 disabled:text-gray-400"
                >
                  <option value="">
                    {!brandId
                      ? "Select a Brand first..."
                      : loadingBrandData
                      ? "Loading products..."
                      : "Select Product Ordered..."}
                  </option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                {touched.productOrderedId && fieldErrors.productOrderedId && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.productOrderedId}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="product-wanted"
                  className="block text-sm font-medium text-gray-700"
                >
                  Product Wanted <span className="text-red-500">*</span>
                </label>
                <select
                  id="product-wanted"
                  required
                  disabled={!brandId || loadingBrandData}
                  value={productWantedId}
                  onBlur={() => markTouched("productWantedId")}
                  onChange={(e) => handleProductWantedChange(e.target.value)}
                  className="mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:bg-gray-100 disabled:text-gray-400"
                >
                  <option value="">
                    {!brandId
                      ? "Select a Brand first..."
                      : loadingBrandData
                      ? "Loading products..."
                      : "Select Product Wanted..."}
                  </option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                {touched.productWantedId && fieldErrors.productWantedId && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.productWantedId}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="asin-select"
                  className="block text-sm font-medium text-gray-700"
                >
                  ASIN <span className="text-red-500">*</span>
                </label>
                <select
                  id="asin-select"
                  required
                  disabled={!brandId || loadingBrandData}
                  value={asinOrderId}
                  onBlur={() => markTouched("asinOrderId")}
                  onChange={(e) => handleAsinChange(e.target.value)}
                  className="mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-mono shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:bg-gray-100 disabled:text-gray-400"
                >
                  <option value="">
                    {!brandId
                      ? "Select a Brand first..."
                      : loadingBrandData
                      ? "Loading open ASINs..."
                      : filteredAsins.length === 0
                      ? "No open ASINs available"
                      : "Select ASIN..."}
                  </option>
                  {filteredAsins.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.asin}
                      {a.products?.name ? ` — ${a.products.name}` : ""}
                    </option>
                  ))}
                </select>
                {touched.asinOrderId && fieldErrors.asinOrderId && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.asinOrderId}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="platform-select"
                  className="block text-sm font-medium text-gray-700"
                >
                  Platform <span className="text-red-500">*</span>
                </label>
                <select
                  id="platform-select"
                  required
                  value={platformId}
                  onBlur={() => markTouched("platformId")}
                  onChange={(e) => setPlatformId(e.target.value)}
                  className="mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="">Select Platform...</option>
                  {platforms.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {touched.platformId && fieldErrors.platformId && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.platformId}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="deal-type-select"
                  className="block text-sm font-medium text-gray-700"
                >
                  Deal Type <span className="text-red-500">*</span>
                </label>
                <select
                  id="deal-type-select"
                  required
                  value={dealTypeId}
                  onBlur={() => markTouched("dealTypeId")}
                  onChange={(e) => setDealTypeId(e.target.value)}
                  className="mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="">Select Deal Type...</option>
                  {dealTypes.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {touched.dealTypeId && fieldErrors.dealTypeId && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.dealTypeId}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="order-amount"
                  className="block text-sm font-medium text-gray-700"
                >
                  Order Amount (₹) <span className="text-red-500">*</span>
                </label>
                <input
                  id="order-amount"
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={orderAmount}
                  onBlur={() => markTouched("orderAmount")}
                  onChange={(e) => setOrderAmount(e.target.value)}
                  placeholder="0.00"
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
                {touched.orderAmount && fieldErrors.orderAmount && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.orderAmount}
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Section 3: Order & Manager */}
          <section className="space-y-4">
            <h2 className="text-base font-semibold text-gray-900 border-b border-gray-200 pb-2">
              Order &amp; Manager
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="manager-select"
                  className="block text-sm font-medium text-gray-700"
                >
                  Manager <span className="text-red-500">*</span>
                </label>
                <select
                  id="manager-select"
                  required
                  value={managerId}
                  onBlur={() => markTouched("managerId")}
                  onChange={(e) => setManagerId(e.target.value)}
                  className="mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="">Select Manager...</option>
                  {managers.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {touched.managerId && fieldErrors.managerId && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.managerId}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="contact-number"
                  className="block text-sm font-medium text-gray-700"
                >
                  Contact Number <span className="text-red-500">*</span>
                </label>
                <input
                  id="contact-number"
                  type="tel"
                  inputMode="numeric"
                  required
                  value={contactNumber}
                  onBlur={() => markTouched("contactNumber")}
                  onChange={(e) => setContactNumber(e.target.value)}
                  placeholder="7 to 15 digits"
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
                {touched.contactNumber && fieldErrors.contactNumber && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.contactNumber}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="order-link"
                  className="block text-sm font-medium text-gray-700"
                >
                  Order Link <span className="text-red-500">*</span>
                </label>
                <input
                  id="order-link"
                  type="url"
                  required
                  value={orderLink}
                  onBlur={() => markTouched("orderLink")}
                  onChange={(e) => setOrderLink(e.target.value)}
                  placeholder="https://..."
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
                {touched.orderLink && fieldErrors.orderLink && (
                  <p className="mt-1 text-xs text-red-600">
                    {fieldErrors.orderLink}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <ScreenshotUpload
                  file={screenshotFile}
                  disabled={submitting}
                  onChange={(file) => {
                    setScreenshotFile(file);
                    markTouched("screenshotFile");
                  }}
                  error={
                    touched.screenshotFile
                      ? fieldErrors.screenshotFile
                      : undefined
                  }
                />
              </div>
            </div>
          </section>

          <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-3 border-t border-gray-100">
            <button
              type="button"
              disabled={submitting}
              onClick={() => router.push("/dashboard")}
              className="w-full sm:w-auto px-4 py-2.5 rounded-md border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!isFormValid || submitting}
              className="w-full sm:w-auto inline-flex items-center justify-center rounded-md bg-indigo-600 px-6 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Submit Order
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      <LimitReachedDialog
        open={limitDialogOpen}
        onClose={() => {
          setLimitDialogOpen(false);
          router.push("/dashboard");
          router.refresh();
        }}
      />
    </>
  );
}
