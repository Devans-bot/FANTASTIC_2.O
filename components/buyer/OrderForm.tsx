"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Lock, Send } from "lucide-react";
import LimitReachedDialog from "@/components/buyer/LimitReachedDialog";
import ScreenshotUpload from "@/components/buyer/ScreenshotUpload";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { logBuyerEvent } from "@/lib/buyer-log";
import { triggerSheetSync } from "@/lib/sheet-sync-client";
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
  initialProfileName?: string;
  brands: Brand[];
  platforms: FormOption[];
  dealTypes: FormOption[];
  managers: FormOption[];
}

const CONTACT_REGEX = /^\d{7,15}$/;

export default function OrderForm({
  userId,
  initialProfileName = "",
  brands,
  platforms,
  dealTypes,
  managers,
}: OrderFormProps) {
  const router = useRouter();
  const supabase = createClient();

  const [profileName, setProfileName] = useState(initialProfileName);
  const [brandId, setBrandId] = useState("");
  const [productOrderedId, setProductOrderedId] = useState("");
  const [productWantedId, setProductWantedId] = useState("");
  const [asinOrderId, setAsinOrderId] = useState("");
  const [platformId, setPlatformId] = useState("");
  const [dealTypeId, setDealTypeId] = useState("");
  const [deliverables, setDeliverables] = useState("");
  const [orderAmount, setOrderAmount] = useState("");
  const [managerId, setManagerId] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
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
    if (!deliverables) {
      errs.deliverables = "Deliverables is required.";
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
    if (!orderNumber.trim()) {
      errs.orderNumber = "Order ID is required.";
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
    deliverables,
    orderAmount,
    managerId,
    contactNumber,
    orderNumber,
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
      await fetch(`/api/orders/${result.order_id}/deliverables`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deliverables,
          orderNumber: orderNumber.trim(),
        }),
      }).catch(() => {});

      triggerSheetSync(result.order_id, "phase1_submitted");

      const selectedAsin = openAsins.find((a) => a.id === asinOrderId);
      const selectedBrand = brands.find((b) => b.id === brandId);
      const selectedWanted = products.find((p) => p.id === productWantedId);
      await logBuyerEvent(supabase, {
        eventType: "order_submitted_phase1",
        buyerId: userId,
        buyerName: profileName.trim() || null,
        orderId: result.order_id,
        asin: selectedAsin?.asin ?? null,
        brandName: selectedBrand?.name ?? null,
        productName: selectedWanted?.name ?? null,
        orderAmount: Number(orderAmount) || null,
        details: "Submitted Phase 1 order form",
      });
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
          <div className="rounded-lg border-2 border-accent bg-accent-soft px-4 py-3 flex items-center gap-3">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-accent text-accent-fg text-xs font-semibold font-mono flex-shrink-0">
              01
            </span>
            <span className="text-sm font-semibold text-foreground">
              01 Order Details
            </span>
          </div>
          <div className="rounded-lg border border-border bg-surface-2 px-4 py-3 flex items-center gap-3 text-muted">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-border text-muted text-xs font-semibold font-mono flex-shrink-0">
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
          className="bg-surface rounded-lg border border-border p-5 sm:p-6 space-y-6 pb-24 sm:pb-6"
        >
          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md bg-danger-soft border border-danger/30 px-4 py-3 text-sm text-danger"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          {/* Section 1: Profile Information */}
          <section className="space-y-4">
            <h2 className="text-[16px] font-semibold text-foreground border-b border-border pb-2">
              Profile Information
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                id="profile-name"
                label="Profile Name"
                required
                error={touched.profileName ? fieldErrors.profileName : null}
              >
                <Input
                  id="profile-name"
                  type="text"
                  required
                  readOnly
                  disabled
                  value={profileName}
                  leftIcon={<Lock className="w-3.5 h-3.5" />}
                  className="bg-surface-2 text-muted cursor-not-allowed"
                />
                <p className="text-xs text-muted mt-1">
                  Locked to your registered buyer name.
                </p>
              </FormField>

              <FormField
                id="brand-select"
                label="Brand"
                required
                error={touched.brandId ? fieldErrors.brandId : null}
              >
                <Select
                  id="brand-select"
                  required
                  error={Boolean(touched.brandId && fieldErrors.brandId)}
                  value={brandId}
                  onBlur={() => markTouched("brandId")}
                  onChange={(e) => handleBrandChange(e.target.value)}
                >
                  <option value="">Select Brand...</option>
                  {brands.map((brand) => (
                    <option key={brand.id} value={brand.id}>
                      {brand.name}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>
          </section>

          {/* Section 2: Product Details */}
          <section className="space-y-4">
            <h2 className="text-[16px] font-semibold text-foreground border-b border-border pb-2">
              Product Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                id="product-ordered"
                label="Product Ordered"
                required
                error={
                  touched.productOrderedId ? fieldErrors.productOrderedId : null
                }
              >
                <Select
                  id="product-ordered"
                  required
                  disabled={!brandId || loadingBrandData}
                  error={Boolean(
                    touched.productOrderedId && fieldErrors.productOrderedId
                  )}
                  value={productOrderedId}
                  onBlur={() => markTouched("productOrderedId")}
                  onChange={(e) => setProductOrderedId(e.target.value)}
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
                </Select>
              </FormField>

              <FormField
                id="product-wanted"
                label="Product Wanted"
                required
                error={
                  touched.productWantedId ? fieldErrors.productWantedId : null
                }
              >
                <Select
                  id="product-wanted"
                  required
                  disabled={!brandId || loadingBrandData}
                  error={Boolean(
                    touched.productWantedId && fieldErrors.productWantedId
                  )}
                  value={productWantedId}
                  onBlur={() => markTouched("productWantedId")}
                  onChange={(e) => handleProductWantedChange(e.target.value)}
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
                </Select>
              </FormField>

              <FormField
                id="asin-select"
                label="ASIN"
                required
                error={touched.asinOrderId ? fieldErrors.asinOrderId : null}
              >
                <Select
                  id="asin-select"
                  required
                  disabled={!brandId || loadingBrandData}
                  error={Boolean(touched.asinOrderId && fieldErrors.asinOrderId)}
                  value={asinOrderId}
                  onBlur={() => markTouched("asinOrderId")}
                  onChange={(e) => handleAsinChange(e.target.value)}
                  className="font-mono"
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
                </Select>
              </FormField>

              <FormField
                id="platform-select"
                label="Platform"
                required
                error={touched.platformId ? fieldErrors.platformId : null}
              >
                <Select
                  id="platform-select"
                  required
                  error={Boolean(touched.platformId && fieldErrors.platformId)}
                  value={platformId}
                  onBlur={() => markTouched("platformId")}
                  onChange={(e) => setPlatformId(e.target.value)}
                >
                  <option value="">Select Platform...</option>
                  {platforms.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField
                id="deal-type-select"
                label="Deal Type"
                required
                error={touched.dealTypeId ? fieldErrors.dealTypeId : null}
              >
                <Select
                  id="deal-type-select"
                  required
                  error={Boolean(touched.dealTypeId && fieldErrors.dealTypeId)}
                  value={dealTypeId}
                  onBlur={() => markTouched("dealTypeId")}
                  onChange={(e) => setDealTypeId(e.target.value)}
                >
                  <option value="">Select Deal Type...</option>
                  {dealTypes.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField
                id="deliverables-select"
                label="Deliverables"
                required
                error={touched.deliverables ? fieldErrors.deliverables : null}
              >
                <Select
                  id="deliverables-select"
                  required
                  error={Boolean(
                    touched.deliverables && fieldErrors.deliverables
                  )}
                  value={deliverables}
                  onBlur={() => markTouched("deliverables")}
                  onChange={(e) => setDeliverables(e.target.value)}
                >
                  <option value="">Select Deliverables...</option>
                  <option value="Review">Review</option>
                  <option value="Rating">Rating</option>
                  <option value="Only Order">Only Order</option>
                </Select>
              </FormField>

              <FormField
                id="order-amount"
                label="Order Amount (₹)"
                required
                error={touched.orderAmount ? fieldErrors.orderAmount : null}
              >
                <Input
                  id="order-amount"
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  error={Boolean(touched.orderAmount && fieldErrors.orderAmount)}
                  value={orderAmount}
                  onBlur={() => markTouched("orderAmount")}
                  onChange={(e) => setOrderAmount(e.target.value)}
                  placeholder="0.00"
                  className="font-mono tabular-nums"
                />
              </FormField>
            </div>
          </section>

          {/* Section 3: Order & Manager */}
          <section className="space-y-4">
            <h2 className="text-[16px] font-semibold text-foreground border-b border-border pb-2">
              Order &amp; Manager
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                id="manager-select"
                label="Manager"
                required
                error={touched.managerId ? fieldErrors.managerId : null}
              >
                <Select
                  id="manager-select"
                  required
                  error={Boolean(touched.managerId && fieldErrors.managerId)}
                  value={managerId}
                  onBlur={() => markTouched("managerId")}
                  onChange={(e) => setManagerId(e.target.value)}
                >
                  <option value="">Select Manager...</option>
                  {managers.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField
                id="contact-number"
                label="Contact Number"
                required
                error={touched.contactNumber ? fieldErrors.contactNumber : null}
              >
                <Input
                  id="contact-number"
                  type="tel"
                  inputMode="numeric"
                  required
                  error={Boolean(
                    touched.contactNumber && fieldErrors.contactNumber
                  )}
                  value={contactNumber}
                  onBlur={() => markTouched("contactNumber")}
                  onChange={(e) => setContactNumber(e.target.value)}
                  placeholder="7 to 15 digits"
                  className="font-mono"
                />
              </FormField>

              <FormField
                id="order-number"
                label="Order ID"
                required
                error={touched.orderNumber ? fieldErrors.orderNumber : null}
                className="sm:col-span-2"
              >
                <Input
                  id="order-number"
                  type="text"
                  required
                  error={Boolean(touched.orderNumber && fieldErrors.orderNumber)}
                  value={orderNumber}
                  onBlur={() => markTouched("orderNumber")}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  placeholder="e.g. 404-1234567-8901234"
                  className="font-mono"
                />
              </FormField>

              <FormField
                id="order-link"
                label="Order Link"
                required
                error={touched.orderLink ? fieldErrors.orderLink : null}
                className="sm:col-span-2"
              >
                <Input
                  id="order-link"
                  type="url"
                  required
                  error={Boolean(touched.orderLink && fieldErrors.orderLink)}
                  value={orderLink}
                  onBlur={() => markTouched("orderLink")}
                  onChange={(e) => setOrderLink(e.target.value)}
                  placeholder="https://..."
                />
              </FormField>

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

          {/* Sticky bottom action bar on mobile */}
          <div className="fixed sm:static bottom-0 left-0 right-0 z-20 bg-surface/95 sm:bg-transparent backdrop-blur-md sm:backdrop-blur-none border-t border-border p-4 sm:p-0 sm:pt-4 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
            <Button
              variant="secondary"
              disabled={submitting}
              onClick={() => router.push("/dashboard")}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={submitting}
              disabled={!isFormValid}
              className="w-full sm:w-auto"
            >
              {!submitting && <Send className="w-4 h-4" />}
              {submitting ? "Submitting..." : "Submit Order"}
            </Button>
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
