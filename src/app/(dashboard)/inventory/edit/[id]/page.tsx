"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  Boxes,
  CheckCircle2,
  CircleDollarSign,
  Loader2,
  Sparkles,
  Tag,
  UploadCloud,
} from "lucide-react";
import { useGetTaxCategories } from "@/hooks/api/useTaxCategories";
import { useGetUnits } from "@/hooks/api/useUnits";
import { useGetItemsCategories } from "@/hooks/api/useItemCategories";
import { useGetSingleItem, useUpdateItem } from "@/hooks/api/useItems";
import { useParams, useRouter } from "next/navigation";
import { useGetMasterItems } from "@/hooks/api/useMasterItems";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/uiStore";
import { PageHeader } from "@/components/common";
import { useAppTranslation } from "@/hooks/useAppTranslation";

function EditProductForm({ id, item }: { id: string; item: any }) {
  const router = useRouter();
  const { sidebarCollapsed } = useUiStore();
  const { isBangla } = useAppTranslation();

  // Form State initialized directly from product data
  const [name, setName] = useState(item.name || "");
  const [sku, setSku] = useState(item.sku || "");
  const [barcode, setBarcode] = useState(item.barcode || "");
  const [brand, setBrand] = useState(item.brand || "");
  const [categoryId, setCategoryId] = useState(item.categoryId || "");
  const [taxCategoryId, setTaxCategoryId] = useState<string | null>(
    item.taxCategoryId || null,
  );
  const [unitId, setUnitId] = useState(item.unitId || "");
  const [description, setDescription] = useState(item.description || "");

  const [costPrice, setCostPrice] = useState<number | "">(item.costPrice ?? "");
  const [sellingPrice, setSellingPrice] = useState<number | "">(
    item.sellingPrice ?? "",
  );
  const [wholesalePrice, setWholesalePrice] = useState<number | "">(
    item.wholesalePrice ?? "",
  );
  const [vipPrice, setVipPrice] = useState<number | "">(item.vipPrice ?? "");
  const [minimumPrice, setMinimumPrice] = useState<number | "">(
    item.minimumPrice ?? "",
  );

  const [currentStock, setCurrentStock] = useState<number | "">(
    item.currentStock ?? "",
  );
  const [minStock, setMinStock] = useState<number | "">(item.minStock ?? "");
  const [vatRate, setVatRate] = useState<number | "">(item.vatRate ?? 0);
  const [lowStockAlert, setLowStockAlert] = useState(
    Boolean(item.lowStockAlert),
  );

  const [trackExpiry, setTrackExpiry] = useState(Boolean(item.trackExpiry));
  const [trackBatch, setTrackBatch] = useState(Boolean(item.trackBatch));
  const [status, setStatus] = useState(item.status || "ACTIVE");
  const [warranty, setWarranty] = useState<"YES" | "NO">(
    item.warrantyDays ? "YES" : "NO",
  );

  // Parse initial warranty into value and unit
  const initialWarrantyDays = Number(item.warrantyDays) || 0;
  const initialUnit: "DAYS" | "MONTHS" | "YEARS" =
    initialWarrantyDays > 0 && initialWarrantyDays % 365 === 0
      ? "YEARS"
      : initialWarrantyDays > 0 && initialWarrantyDays % 30 === 0
        ? "MONTHS"
        : "DAYS";
  const initialValue: number | "" =
    initialWarrantyDays > 0
      ? initialUnit === "YEARS"
        ? initialWarrantyDays / 365
        : initialUnit === "MONTHS"
          ? initialWarrantyDays / 30
          : initialWarrantyDays
      : "";

  const [warrantyValue, setWarrantyValue] = useState<number | "">(initialValue);
  const [warrantyUnit, setWarrantyUnit] = useState<"DAYS" | "MONTHS" | "YEARS">(
    initialUnit,
  );
  const [productType, setProductType] = useState(item.productType || "PRODUCT");
  const [imageUrl, setImageUrl] = useState(item.imageUrl || "");

  // const calculateWarrantyDays = (val: number | "", unit: "DAYS" | "MONTHS" | "YEARS"): number => {
  //   if (val === "" || isNaN(Number(val))) return 0;
  //   const num = Number(val);
  //   if (unit === "YEARS") return num * 365;
  //   if (unit === "MONTHS") return num * 30;
  //   return num;
  // };

  const [manufactureDate, setManufactureDate] = useState<string>(
    item.manufactureDate ? item.manufactureDate.split("T")[0] : "",
  );
  const [expiryDate, setExpiryDate] = useState<string>(
    item.expiryDate ? item.expiryDate.split("T")[0] : "",
  );

  const [showAdvancePricing, setShowAdvancePricing] = useState(
    Boolean(item.wholesalePrice || item.vipPrice || item.minimumPrice),
  );
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // fetch api's and get tax categories, units and others
  const { data: masterItemsData } = useGetMasterItems(name);
  const masterItems = masterItemsData?.items;
  const { data: taxCategories } = useGetTaxCategories();
  const { data: units } = useGetUnits();
  const { data: itemCategories } = useGetItemsCategories();
  const { mutate: updateProduct, isPending: isSaving } = useUpdateItem();

  const handleSelectMasterItem = (selectedItem: any) => {
    if (!selectedItem) return;

    if (selectedItem.name) setName(selectedItem.name);
    if (selectedItem.sku) setSku(selectedItem.sku);
    if (selectedItem.barcode) setBarcode(selectedItem.barcode);
    if (selectedItem.brand) setBrand(selectedItem.brand);
    if (selectedItem.description) setDescription(selectedItem.description);

    if (
      selectedItem.costPrice !== undefined &&
      selectedItem.costPrice !== null
    ) {
      setCostPrice(Number(selectedItem.costPrice));
    }
    if (
      selectedItem.sellingPrice !== undefined &&
      selectedItem.sellingPrice !== null
    ) {
      setSellingPrice(Number(selectedItem.sellingPrice));
    }
    if (selectedItem.productType) {
      setProductType(selectedItem.productType);
    }
    if (selectedItem.image || selectedItem.imageUrl) {
      setImageUrl(selectedItem.image || selectedItem.imageUrl);
    }

    // Match Category
    if (selectedItem.category || selectedItem.categoryId) {
      const catVal = selectedItem.category || selectedItem.categoryId;
      const foundCategory = itemCategories?.find(
        (cat: any) =>
          cat.id === catVal ||
          cat.name?.toLowerCase() ===
            (typeof catVal === "string"
              ? catVal
              : catVal?.name || ""
            ).toLowerCase(),
      );
      if (foundCategory) {
        setCategoryId(foundCategory.id);
      } else if (typeof catVal === "string") {
        setCategoryId(catVal);
      }
    }

    // Match Unit
    if (selectedItem.unit || selectedItem.unitId) {
      const unitVal = selectedItem.unit || selectedItem.unitId;
      const foundUnit = units?.find(
        (u: any) =>
          u.id === unitVal ||
          u.name?.toLowerCase() ===
            (typeof unitVal === "string"
              ? unitVal
              : unitVal?.name || ""
            ).toLowerCase(),
      );
      if (foundUnit) {
        setUnitId(foundUnit.id);
      } else if (typeof unitVal === "string") {
        setUnitId(unitVal);
      }
    }

    // Clear validation errors for filled fields
    setErrors((prev) => {
      const updated = { ...prev };
      delete updated.name;
      delete updated.unitId;
      delete updated.costPrice;
      delete updated.sellingPrice;
      return updated;
    });

    setShowSuggestions(false);
  };

  const handleTrackBatchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const isChecked = e.target.checked;
    setTrackBatch(isChecked);
    if (!isChecked) {
      setTrackExpiry(false);
    }
  };

  const generateSku = () => {
    const randomSku = `SKU-${Math.floor(100000 + Math.random() * 900000)}`;
    setSku(randomSku);
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!name.trim()) {
      newErrors.name = isBangla
        ? "পণ্যের নাম আবশ্যক"
        : "Product Name is required";
    }
    if (!unitId.trim()) {
      newErrors.unitId = isBangla
        ? "একক নির্বাচন করা আবশ্যক"
        : "Unit Measure is required";
    }

    if (costPrice === "") {
      newErrors.costPrice = isBangla
        ? "ক্রয় মূল্য আবশ্যক"
        : "Purchase Cost is required";
    }

    if (sellingPrice === "") {
      newErrors.sellingPrice = isBangla
        ? "খুচরা বিক্রয় মূল্য আবশ্যক"
        : "Retail Selling Price is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSaveProduct = () => {
    if (!validateForm()) {
      toast.error(
        isBangla
          ? "অনুগ্রহ করে সকল আবশ্যক ঘর পূরণ করুন"
          : "Please fill in all required fields",
      );
      return;
    }

    const formData = {
      name,
      sku,
      barcode,
      brand,
      categoryId,
      taxCategoryId,
      unitId,
      description,
      costPrice: costPrice === "" ? 0 : Number(costPrice),
      sellingPrice: sellingPrice === "" ? 0 : Number(sellingPrice),
      wholesalePrice: wholesalePrice === "" ? 0 : Number(wholesalePrice),
      vipPrice: vipPrice === "" ? 0 : Number(vipPrice),
      minimumPrice: minimumPrice === "" ? 0 : Number(minimumPrice),
      currentStock: currentStock === "" ? 0 : Number(currentStock),
      minStock: minStock === "" ? 0 : Number(minStock),
      vatRate: vatRate === "" ? 0 : Number(vatRate),
      lowStockAlert,
      trackExpiry,
      trackBatch,
      status,
      warrantyDays: warrantyValue,
      warrantyType: warrantyUnit,
      productType,
      imageUrl,
      expiryDate: trackExpiry && expiryDate ? expiryDate : null,
      manufactureDate: trackExpiry && manufactureDate ? manufactureDate : null,
    };

    updateProduct(
      { id, data: formData },
      {
        onSuccess: (data: any) => {
          if (data?.success || data?.data) {
            toast.success(
              data?.message ||
                (isBangla
                  ? "পণ্য সফলভাবে আপডেট করা হয়েছে"
                  : "Product updated successfully"),
            );
            router.push("/inventory");
          } else {
            toast.error(
              data?.message ||
                (isBangla
                  ? "পণ্য আপডেট করতে ব্যর্থ হয়েছে"
                  : "Failed to update product"),
            );
          }
        },
        onError: (err: any) => {
          toast.error(
            err?.response?.data?.message ||
              (isBangla
                ? "পণ্য আপডেট করতে ব্যর্থ হয়েছে"
                : "Failed to update product"),
          );
        },
      },
    );
  };

  // Dynamic calculation logic
  const cost = typeof costPrice === "number" ? costPrice : 0;
  const price = typeof sellingPrice === "number" ? sellingPrice : 0;

  const grossProfit = price - cost;
  const markupPercent =
    cost > 0 ? ((grossProfit / cost) * 100).toFixed(1) : "0.0";
  const marginPercent =
    price > 0 ? ((grossProfit / price) * 100).toFixed(1) : "0.0";

  return (
    <div className="min-h-screen text-foreground font-sans antialiased">
      {/* ================= MAIN CONTENT CONTAINER ================= */}
      <main className="mx-auto space-y-4 sm:space-y-5 pb-24">
        {/* Header Action Row */}
        <PageHeader
          title="Edit Product"
          titleBn="পণ্য সম্পাদনা করুন"
          subtitle="Update stock item details, pricing, stock levels, and accounting settings."
          subtitleBn="পণ্যের তথ্য, মূল্য, স্টক পরিমাণ এবং হিসাবের সেটিংস আপডেট করুন।"
          showBack
          fallbackHref="/inventory"
        />

        {/* Form Grid Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          {/* LEFT / MAIN COLUMN (2 cols wide) */}
          <div className="lg:col-span-2 space-y-4 sm:space-y-5">
            {/* CARD 1: Basic Product Information */}
            <section className="bg-card border border-border rounded-xl px-5 py-4.5 space-y-4 shadow-sm">
              <div className="flex items-center gap-2 pb-2.5 border-b border-border">
                <Boxes className="w-4 h-4 text-primary" />
                <h3 className="text-base font-semibold text-foreground">
                  {isBangla ? "পণ্যের মৌলিক তথ্য" : "Basic Product Information"}
                </h3>
              </div>

              <div className="space-y-3.5">
                {/* Prominent Product Name Field with Master Items Suggestion */}
                <div className="relative">
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    {isBangla ? "পণ্যের নাম" : "Product Name"}{" "}
                    <span className="text-primary">*</span>
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      setShowSuggestions(true);
                      if (errors.name)
                        setErrors((prev) => ({ ...prev, name: "" }));
                    }}
                    onFocus={() => setShowSuggestions(true)}
                    placeholder={
                      isBangla
                        ? "যেমন: প্রিমিয়াম জেসমিন চাল ৫ কেজি"
                        : "e.g. Premium Jasmine Rice 5kg"
                    }
                    className={`w-full bg-background border ${
                      errors.name ? "border-destructive" : "border-border"
                    } rounded-lg px-3.5 h-11 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all`}
                  />
                  {errors.name && (
                    <p className="text-destructive text-[11px] mt-1">
                      {errors.name}
                    </p>
                  )}

                  {/* Master Items Suggestion Dropdown */}
                  {showSuggestions &&
                    name.trim().length > 0 &&
                    Array.isArray(masterItems) &&
                    masterItems.length > 0 && (
                      <div className="absolute z-50 left-0 right-0 top-full mt-1.5 bg-card border border-border rounded-xl shadow-2xl overflow-hidden max-h-64 overflow-y-auto backdrop-blur-md divide-y divide-border">
                        <div className="px-3 py-1.5 bg-muted/50 flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
                          <span className="text-primary font-medium">
                            {isBangla
                              ? "মাস্টার আইটেম থেকে পরামর্শ"
                              : "Suggestions from Master Items"}
                          </span>
                          <span>
                            {masterItems.length}{" "}
                            {isBangla ? "টি পাওয়া গেছে" : "found"}
                          </span>
                        </div>
                        {masterItems.map((sItem: any) => {
                          const categoryName =
                            typeof sItem.category === "object"
                              ? sItem.category?.name
                              : sItem.category ||
                                itemCategories?.find(
                                  (c: any) => c.id === sItem.categoryId,
                                )?.name ||
                                "";
                          const unitName =
                            typeof sItem.unit === "object"
                              ? sItem.unit?.name
                              : sItem.unit ||
                                units?.find((u: any) => u.id === sItem.unitId)
                                  ?.name ||
                                "";

                          return (
                            <button
                              key={sItem.id}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                handleSelectMasterItem(sItem);
                              }}
                              className="w-full text-left p-3 hover:bg-muted/80 hover:border-l-2 hover:border-l-primary transition-all flex items-center justify-between gap-3 group cursor-pointer"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                                  {sItem.name}{" "}
                                  {sItem.nameBn ? `(${sItem.nameBn})` : ""}
                                </p>
                                <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[10px] text-muted-foreground">
                                  {categoryName && (
                                    <span className="px-1.5 py-0.5 rounded bg-muted text-foreground font-medium">
                                      {categoryName}
                                    </span>
                                  )}
                                  {unitName && (
                                    <span>
                                      {isBangla ? "একক:" : "Unit:"} {unitName}
                                    </span>
                                  )}
                                  {sItem.barcode && (
                                    <span>
                                      • {isBangla ? "বারকোড:" : "Barcode:"}{" "}
                                      {sItem.barcode}
                                    </span>
                                  )}
                                  {sItem.sku && (
                                    <span>
                                      • {isBangla ? "এসকেইউ:" : "SKU:"}{" "}
                                      {sItem.sku}
                                    </span>
                                  )}
                                  {sItem.brand && (
                                    <span>
                                      • {isBangla ? "ব্র্যান্ড:" : "Brand:"}{" "}
                                      {sItem.brand}
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="text-right shrink-0">
                                {sItem.sellingPrice !== undefined &&
                                  sItem.sellingPrice !== null && (
                                    <div className="text-xs font-bold font-mono text-primary">
                                      ${Number(sItem.sellingPrice).toFixed(2)}
                                    </div>
                                  )}
                                {sItem.costPrice !== undefined &&
                                  sItem.costPrice !== null && (
                                    <div className="text-[10px] font-mono text-muted-foreground">
                                      {isBangla ? "ক্রয়:" : "Cost:"} $
                                      {Number(sItem.costPrice).toFixed(2)}
                                    </div>
                                  )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-xs font-medium text-foreground">
                        {isBangla ? "এসকেইউ কোড" : "SKU Code"}
                      </label>
                      <button
                        type="button"
                        onClick={generateSku}
                        className="text-[11px] text-primary hover:underline font-medium"
                      >
                        {isBangla ? "এসকেইউ তৈরি করুন" : "Generate SKU"}
                      </button>
                    </div>
                    <input
                      type="text"
                      value={sku}
                      onChange={(e) => setSku(e.target.value)}
                      placeholder={
                        isBangla ? "যেমন: JSM-RC-5KG" : "e.g. JSM-RC-5KG"
                      }
                      className="w-full bg-background border border-border rounded-lg px-3 h-10 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-xs font-medium text-foreground">
                        {isBangla ? "বারকোড" : "Barcode"}
                      </label>
                    </div>
                    <input
                      type="text"
                      value={barcode}
                      onChange={(e) => setBarcode(e.target.value)}
                      placeholder={
                        isBangla ? "যেমন: 8901030700812" : "e.g. 8901030700812"
                      }
                      className="w-full bg-background border border-border rounded-lg px-3 h-10 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-xs font-medium text-foreground">
                        {isBangla ? "ক্যাটাগরি" : "Category "}
                        <span className="text-primary">*</span>
                      </label>
                      <button
                        type="button"
                        className="text-[11px] text-primary hover:underline font-medium"
                      >
                        {isBangla ? "+ যোগ করুন" : "+ Add"}
                      </button>
                    </div>
                    <select
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      className="w-full bg-background border border-border rounded-lg px-2.5 h-10 text-xs text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all"
                    >
                      <option value="">
                        {isBangla
                          ? "ক্যাটাগরি নির্বাচন করুন"
                          : "Select Category"}
                      </option>
                      {itemCategories?.map((cat: any) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-xs font-medium text-foreground">
                        {isBangla ? "ব্র্যান্ড" : "Brand"}
                      </label>
                      <button
                        type="button"
                        className="text-[11px] text-primary hover:underline font-medium"
                      >
                        {isBangla ? "+ যোগ করুন" : "+ Add"}
                      </button>
                    </div>
                    <input
                      type="text"
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                      placeholder={
                        isBangla
                          ? "যেমন: রয়্যাল হারভেস্ট"
                          : "e.g. Royal Harvest"
                      }
                      className="w-full bg-background border border-border rounded-lg px-3 h-10 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">
                      {isBangla ? "একক" : "Unit Measure"}{" "}
                      <span className="text-primary">*</span>
                    </label>
                    <select
                      value={unitId}
                      onChange={(e) => {
                        setUnitId(e.target.value);
                        if (errors.unitId)
                          setErrors((prev) => ({ ...prev, unitId: "" }));
                      }}
                      className={`w-full bg-background border ${
                        errors.unitId ? "border-destructive" : "border-border"
                      } rounded-lg px-2.5 h-10 text-xs text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all`}
                    >
                      <option value="">
                        {isBangla ? "একক নির্বাচন করুন" : "Select Unit"}
                      </option>
                      {units?.map((u: any) => (
                        <option key={u.id} value={u.id}>
                          {u.name}
                        </option>
                      ))}
                    </select>
                    {errors.unitId && (
                      <p className="text-destructive text-[11px] mt-1">
                        {errors.unitId}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">
                      {isBangla ? "পণ্যের ধরন" : "Product Type"}
                    </label>
                    <select
                      value={productType}
                      onChange={(e) => setProductType(e.target.value)}
                      className="w-full bg-background border border-border rounded-lg px-2.5 h-10 text-xs text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all"
                    >
                      <option value="PRODUCT">
                        {isBangla ? "ভৌত পণ্য" : "Physical Product"}
                      </option>
                      <option value="DIGITAL">
                        {isBangla ? "ডিজিটাল পণ্য" : "Digital Product"}
                      </option>
                      <option value="SERVICE">
                        {isBangla ? "সেবা" : "Service"}
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">
                      {isBangla ? "স্ট্যাটাস" : "Initial Status"}
                    </label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className="w-full bg-background border border-border rounded-lg px-2.5 h-10 text-xs text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all"
                    >
                      <option value="ACTIVE">
                        {isBangla ? "সক্রিয়" : "Active"}
                      </option>
                      <option value="INACTIVE">
                        {isBangla ? "নিষ্ক্রিয়" : "Inactive"}
                      </option>
                    </select>
                  </div>

                  {/* Warranty Dropdown Field */}
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">
                      {isBangla ? "ওয়ারেন্টি" : "Warranty"}
                    </label>
                    <div className="flex items-center gap-2">
                      <select
                        value={warranty}
                        onChange={(e) =>
                          setWarranty(e.target.value as "YES" | "NO")
                        }
                        className={cn(
                          "bg-background border border-border rounded-lg px-2.5 h-10 text-xs text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all",
                          warranty === "YES" ? "w-24 shrink-0" : "w-full",
                        )}
                      >
                        <option value="NO">{isBangla ? "না" : "No"}</option>
                        <option value="YES">
                          {isBangla ? "হ্যাঁ" : "Yes"}
                        </option>
                      </select>

                      {warranty === "YES" && (
                        <div className="flex items-center gap-1.5 flex-1 min-w-0">
                          <input
                            type="number"
                            min="0"
                            value={warrantyValue}
                            onChange={(e) =>
                              setWarrantyValue(
                                e.target.value === ""
                                  ? ""
                                  : Math.max(0, Number(e.target.value)),
                              )
                            }
                            placeholder="1"
                            className="w-full bg-background border border-border rounded-lg px-2.5 h-10 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all font-mono min-w-0"
                          />
                          <select
                            value={warrantyUnit}
                            onChange={(e) =>
                              setWarrantyUnit(
                                e.target.value as "DAYS" | "MONTHS" | "YEARS",
                              )
                            }
                            className="bg-background border border-border rounded-lg px-2.5 h-10 text-xs text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all shrink-0 cursor-pointer"
                          >
                            <option value="DAYS">
                              {isBangla ? "দিন" : "Days"}
                            </option>
                            <option value="MONTHS">
                              {isBangla ? "মাস" : "Months"}
                            </option>
                            <option value="YEARS">
                              {isBangla ? "বছর" : "Years"}
                            </option>
                          </select>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Batch & Expiry Tracking + Dates Row */}
                <div className="pt-3 border-t border-border">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-end">
                    {/* Batch Tracking */}
                    <div className="flex items-center h-10">
                      <label className="flex items-center gap-2.5 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={trackBatch}
                          onChange={handleTrackBatchChange}
                          className="sr-only peer"
                        />
                        <div className="w-8 h-4 bg-muted peer-checked:bg-primary border border-border rounded-full peer peer-focus:outline-none after:content-[''] after:absolute after:top-[1px] after:left-[1px] after:bg-white after:rounded-full after:h-3.5 after:w-3.5 after:transition-all after:shadow-xs peer-checked:after:translate-x-4 relative transition-colors"></div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs text-foreground font-medium block">
                              {isBangla ? "ব্যাচ ট্র্যাকিং" : "Batch Tracking"}
                            </span>
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-semibold tracking-wide uppercase bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 rounded-md">
                              <Sparkles className="w-2.5 h-2.5" />
                              PRO
                            </span>
                          </div>
                          <span className="text-[10px] text-muted-foreground block leading-tight">
                            {isBangla
                              ? "রিসিভ করার সময় লট নম্বর নির্ধারণ করুন"
                              : "Assign lot numbers on receipt"}
                          </span>
                        </div>
                      </label>
                    </div>

                    {/* Expiry Tracking */}
                    <div className="flex items-center h-10">
                      <label
                        className={`flex items-center gap-2.5 select-none ${
                          !trackBatch
                            ? "cursor-not-allowed opacity-50"
                            : "cursor-pointer"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={trackExpiry}
                          onChange={(e) => setTrackExpiry(e.target.checked)}
                          disabled={!trackBatch}
                          className="sr-only peer"
                        />
                        <div className="w-8 h-4 bg-muted peer-checked:bg-primary border border-border rounded-full peer peer-focus:outline-none after:content-[''] after:absolute after:top-[1px] after:left-[1px] after:bg-white after:rounded-full after:h-3.5 after:w-3.5 after:transition-all after:shadow-xs peer-checked:after:translate-x-4 relative transition-colors peer-disabled:opacity-50"></div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs text-foreground font-medium block">
                              {isBangla
                                ? "মেয়াদ ট্র্যাকিং"
                                : "Expiry Tracking"}
                            </span>
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-semibold tracking-wide uppercase bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 rounded-md">
                              <Sparkles className="w-2.5 h-2.5" />
                              PRO
                            </span>
                          </div>
                          <span className="text-[10px] text-muted-foreground block leading-tight">
                            {isBangla
                              ? "মেয়াদ উত্তীর্ণের তারিখ পর্যবেক্ষণ করুন"
                              : "Monitor expiration dates"}
                          </span>
                        </div>
                      </label>
                    </div>

                    {/* Manufacture Date */}
                    {trackExpiry ? (
                      <div className="animate-in fade-in duration-200">
                        <label className="block text-xs font-medium text-foreground mb-1">
                          {isBangla ? "উৎপাদনের তারিখ" : "Manufacture Date"}
                        </label>
                        <input
                          type="date"
                          value={manufactureDate}
                          onChange={(e) => {
                            setManufactureDate(e.target.value);
                            if (errors.manufactureDate)
                              setErrors((prev) => ({
                                ...prev,
                                manufactureDate: "",
                              }));
                          }}
                          className={`w-full bg-background border ${
                            errors.manufactureDate
                              ? "border-destructive"
                              : "border-border"
                          } rounded-lg px-3 h-10 text-xs text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all font-mono`}
                        />
                        {errors.manufactureDate && (
                          <p className="text-destructive text-[11px] mt-1">
                            {errors.manufactureDate}
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="hidden lg:block" />
                    )}

                    {/* Expiry Date */}
                    {trackExpiry ? (
                      <div className="animate-in fade-in duration-200">
                        <label className="block text-xs font-medium text-foreground mb-1">
                          {isBangla ? "মেয়াদ উত্তীর্ণের তারিখ" : "Expiry Date"}
                        </label>
                        <input
                          type="date"
                          value={expiryDate}
                          onChange={(e) => {
                            setExpiryDate(e.target.value);
                            if (errors.expiryDate)
                              setErrors((prev) => ({
                                ...prev,
                                expiryDate: "",
                              }));
                          }}
                          className={`w-full bg-background border ${
                            errors.expiryDate
                              ? "border-destructive"
                              : "border-border"
                          } rounded-lg px-3 h-10 text-xs text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all font-mono`}
                        />
                        {errors.expiryDate && (
                          <p className="text-destructive text-[11px] mt-1">
                            {errors.expiryDate}
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="hidden lg:block" />
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* CARD 2: Pricing & Profit Margins */}
            <section className="bg-card border border-border rounded-xl px-5 py-4.5 space-y-4 shadow-sm">
              <div className="flex items-center justify-between pb-2.5 border-b border-border">
                <div className="flex items-center gap-2">
                  <CircleDollarSign className="w-4 h-4 text-primary" />
                  <h3 className="text-base font-semibold text-foreground">
                    {isBangla
                      ? "মূল্য ও মুনাফার হার"
                      : "Pricing & Profit Margins"}
                  </h3>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
                {/* Left Column: Core Inputs & Expandable Advance Inputs */}
                <div className="md:col-span-2 space-y-3.5">
                  {/* Base Pricing Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div>
                      <label className="block text-xs font-medium text-foreground mb-1">
                        {isBangla ? "ক্রয় মূল্য" : "Purchase Cost"}{" "}
                        <span className="text-primary">*</span>
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs font-mono">
                          $
                        </span>
                        <input
                          type="number"
                          value={costPrice}
                          onChange={(e) => {
                            setCostPrice(
                              e.target.value === ""
                                ? ""
                                : Number(e.target.value),
                            );
                            if (errors.costPrice)
                              setErrors((prev) => ({ ...prev, costPrice: "" }));
                          }}
                          placeholder="0.00"
                          className={`w-full bg-background border ${
                            errors.costPrice
                              ? "border-destructive"
                              : "border-border"
                          } rounded-lg pl-7 pr-3 h-10 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all font-mono`}
                        />
                      </div>
                      {errors.costPrice && (
                        <p className="text-destructive text-[11px] mt-1">
                          {errors.costPrice}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-foreground mb-1">
                        {isBangla
                          ? "খুচরা বিক্রয় মূল্য (MRP)"
                          : "Retail Selling Price (MRP)"}{" "}
                        <span className="text-primary">*</span>
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs font-mono">
                          $
                        </span>
                        <input
                          type="number"
                          value={sellingPrice}
                          onChange={(e) => {
                            setSellingPrice(
                              e.target.value === ""
                                ? ""
                                : Number(e.target.value),
                            );
                            if (errors.sellingPrice)
                              setErrors((prev) => ({
                                ...prev,
                                sellingPrice: "",
                              }));
                          }}
                          placeholder="0.00"
                          className={`w-full bg-background border ${
                            errors.sellingPrice
                              ? "border-destructive"
                              : "border-border"
                          } rounded-lg pl-7 pr-3 h-10 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all font-mono`}
                        />
                      </div>
                      {errors.sellingPrice && (
                        <p className="text-destructive text-[11px] mt-1">
                          {errors.sellingPrice}
                        </p>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-foreground mb-1">
                        {isBangla ? "ট্যাক্স ক্যাটাগরি" : "Tax Category"}
                      </label>
                      <select
                        value={taxCategoryId || ""}
                        onChange={(e) => {
                          const selectedId = e.target.value;
                          setTaxCategoryId(selectedId || null);
                          const selected = taxCategories?.find(
                            (tc: any) => tc.id === selectedId,
                          );
                          if (selected && typeof selected.rate === "number") {
                            setVatRate(selected.rate);
                          }
                        }}
                        className="w-full bg-background border border-border rounded-lg px-2.5 h-10 text-xs text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all"
                      >
                        <option value="">
                          {isBangla
                            ? "ট্যাক্স ক্যাটাগরি নির্বাচন করুন"
                            : "Select Tax Category"}
                        </option>
                        {taxCategories?.map((tc: any) => (
                          <option key={tc.id} value={tc.id}>
                            {tc.name} ({tc.rate}%)
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAdvancePricing((prev) => !prev)}
                    className="text-xs text-primary hover:underline font-medium flex items-center gap-1 transition-all"
                  >
                    {showAdvancePricing
                      ? isBangla
                        ? "– অ্যাডভান্স প্রাইসিং লুকান"
                        : "– Hide Advance Pricing"
                      : isBangla
                        ? "+ অ্যাডভান্স প্রাইসিং"
                        : "+ Advance Pricing"}
                  </button>
                  {/* Conditionally Expanded Advance Pricing Inputs */}
                  {showAdvancePricing && (
                    <div className="pt-2 border-t border-border grid grid-cols-1 sm:grid-cols-3 gap-3.5 animate-in fade-in duration-200">
                      <div>
                        <label className="block text-xs font-medium text-foreground mb-1">
                          {isBangla ? "পাইকারি মূল্য" : "Wholesale Price"}
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs font-mono">
                            $
                          </span>
                          <input
                            type="number"
                            value={wholesalePrice}
                            onChange={(e) =>
                              setWholesalePrice(
                                e.target.value === ""
                                  ? ""
                                  : Number(e.target.value),
                              )
                            }
                            placeholder="0.00"
                            className="w-full bg-background border border-border rounded-lg pl-7 pr-3 h-10 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all font-mono"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-foreground mb-1">
                          {isBangla ? "ভিআইপি মূল্য" : "VIP Price"}
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs font-mono">
                            $
                          </span>
                          <input
                            type="number"
                            value={vipPrice}
                            onChange={(e) =>
                              setVipPrice(
                                e.target.value === ""
                                  ? ""
                                  : Number(e.target.value),
                              )
                            }
                            placeholder="0.00"
                            className="w-full bg-background border border-border rounded-lg pl-7 pr-3 h-10 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all font-mono"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-foreground mb-1">
                          {isBangla ? "সর্বনিম্ন মূল্য" : "Min Price"}
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs font-mono">
                            $
                          </span>
                          <input
                            type="number"
                            value={minimumPrice}
                            onChange={(e) =>
                              setMinimumPrice(
                                e.target.value === ""
                                  ? ""
                                  : Number(e.target.value),
                              )
                            }
                            placeholder="0.00"
                            className="w-full bg-background border border-border rounded-lg pl-7 pr-3 h-10 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all font-mono"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Dynamic Calculation Sidebar Box */}
                <div className="bg-muted/40 border border-border rounded-lg p-3 flex flex-col justify-between space-y-1.5 self-stretch">
                  <div className="flex items-center justify-between text-xs pb-1 border-b border-border">
                    <span className="text-muted-foreground font-medium">
                      {isBangla ? "মুনাফা ও মার্জিন" : "Profit & Margin"}
                    </span>
                    <span className="text-primary font-mono text-[11px]">
                      %
                    </span>
                  </div>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        {isBangla
                          ? "প্রতি এককে মোট লাভ:"
                          : "Gross Profit / Unit:"}
                      </span>
                      <span className="font-mono text-foreground">
                        ${grossProfit.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        {isBangla ? "মার্কআপ %:" : "Markup %:"}
                      </span>
                      <span className="font-mono text-primary">
                        {markupPercent}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        {isBangla ? "মুনাফার হার %:" : "Profit Margin %:"}
                      </span>
                      <span className="font-mono text-primary">
                        {marginPercent}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* CARD 3: Inventory Stock Levels */}
            <section className="bg-card border border-border rounded-xl px-5 py-4.5 space-y-4 shadow-sm">
              <div className="flex items-center gap-2 pb-2.5 border-b border-border">
                <Boxes className="w-4 h-4 text-primary" />
                <h3 className="text-base font-semibold text-foreground">
                  {isBangla ? "ইনভেন্টরি স্টক লেভেল" : "Inventory Stock Levels"}
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
                <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">
                      {isBangla ? "বর্তমান স্টক" : "Current Stock"}
                    </label>
                    <input
                      type="number"
                      value={currentStock}
                      onChange={(e) =>
                        setCurrentStock(
                          e.target.value === "" ? "" : Number(e.target.value),
                        )
                      }
                      placeholder="0"
                      className="w-full bg-background border border-border rounded-lg px-3 h-10 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">
                      {isBangla
                        ? "সর্বনিম্ন স্টক অ্যালার্ট"
                        : "Min Stock Alert"}
                    </label>
                    <input
                      type="number"
                      value={minStock}
                      onChange={(e) =>
                        setMinStock(
                          e.target.value === "" ? "" : Number(e.target.value),
                        )
                      }
                      placeholder="0"
                      className="w-full bg-background border border-border rounded-lg px-3 h-10 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all font-mono"
                    />
                  </div>
                  <div>
                    <label className="flex items-center gap-3 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={lowStockAlert}
                        onChange={(e) => setLowStockAlert(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-8 h-4 bg-muted peer-checked:bg-primary border border-border rounded-full peer peer-focus:outline-none after:content-[''] after:absolute after:top-[1px] after:left-[1px] after:bg-white after:rounded-full after:h-3.5 after:w-3.5 after:transition-all after:shadow-xs peer-checked:after:translate-x-4 relative transition-colors"></div>
                      <div>
                        <span className="text-xs text-foreground font-medium block">
                          {isBangla ? "লো স্টক অ্যালার্ট" : "Low Stock Alert"}
                        </span>
                        <span className="text-[10px] text-muted-foreground block leading-tight">
                          {isBangla
                            ? "স্টক সর্বনিম্ন সীমার নিচে গেলে জানান"
                            : "Notify when stock is below minimum"}
                        </span>
                      </div>
                    </label>
                  </div>
                </div>

                {/* Summary Breakdown Box */}
                <div className="bg-muted/40 border border-border rounded-lg p-3 flex flex-col justify-between space-y-1.5">
                  <span className="text-xs text-muted-foreground font-medium block pb-1 border-b border-border">
                    {isBangla ? "স্টক সারাংশ" : "Stock Summary"}
                  </span>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        {isBangla
                          ? "প্রারম্ভিক ব্যালেন্স:"
                          : "Opening Balance:"}
                      </span>
                      <span className="font-mono text-foreground">
                        {currentStock || 0} {isBangla ? "পিস" : "pcs"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        {isBangla
                          ? "সর্বনিম্ন অ্যালার্ট স্তর:"
                          : "Min Alert Level:"}
                      </span>
                      <span className="font-mono text-amber-500 dark:text-amber-400">
                        {minStock || 0} {isBangla ? "পিস" : "pcs"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN SIDEBAR CARDS - STICKY WRAPPER */}
          <div className="space-y-4 sm:space-y-5 lg:sticky lg:top-6">
            {/* Product Media Dropzone Card */}
            <section className="bg-card border border-border rounded-xl p-4.5 space-y-3 shadow-sm">
              <div className="flex items-center gap-2 pb-2 border-b border-border">
                <UploadCloud className="w-4 h-4 text-primary" />
                <h3 className="text-sm font-semibold text-foreground">
                  {isBangla ? "পণ্যের ছবি" : "Product Media"}
                </h3>
              </div>

              <div className="border-2 border-dashed border-border hover:border-primary/60 rounded-lg p-8 sm:p-10 text-center transition-colors cursor-pointer bg-muted/20 hover:bg-muted/40 group">
                <div className="w-18 h-18 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto mb-2 group-hover:scale-105 transition-transform">
                  <UploadCloud className="w-8 h-8" />
                </div>
                <p className="text-xs text-foreground font-medium mt-1.5">
                  {isBangla ? (
                    <>
                      ছবি এখানে টেনে আনুন, অথবা{" "}
                      <span className="text-primary underline font-medium">
                        ব্রাউজ করুন
                      </span>
                    </>
                  ) : (
                    <>
                      Drag & drop image here, or{" "}
                      <span className="text-primary underline font-medium">
                        browse
                      </span>
                    </>
                  )}
                </p>
                <p className="text-[10px] text-muted-foreground mt-1">
                  {isBangla
                    ? "PNG, JPG সর্বোচ্চ ১০ এমবি"
                    : "PNG, JPG up to 10MB"}
                </p>
              </div>
            </section>

            {/* Description Section */}
            <section className="bg-card border border-border rounded-xl px-5 py-4.5 space-y-4 shadow-sm">
              <div className="flex items-center gap-2 pb-2.5 border-b border-border">
                <Tag className="w-4 h-4 text-primary" />
                <h3 className="text-base font-semibold text-foreground">
                  {isBangla ? "বিবরণ" : "Description"}
                </h3>
              </div>

              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  {isBangla ? "বিবরণ" : "Description"}
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={
                    isBangla
                      ? "পণ্যের বিস্তারিত তথ্য, স্পেসিফিকেশন, প্যাকেজিং নোট বা ট্যাগ লিখুন..."
                      : "Enter full product details, specifications, packaging notes, tags, or internal metadata..."
                  }
                  className="w-full bg-background border border-border rounded-lg px-3.5 py-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all resize-none"
                />
              </div>
            </section>
          </div>
        </div>
      </main>

      {/* ================= FIXED BOTTOM ACTION BAR ================= */}
      <footer
        className={cn(
          "fixed bottom-0 right-0 h-20 bg-card/95 backdrop-blur border-t border-border flex items-center justify-between px-4 sm:px-6 z-30 shadow-lg transition-all duration-300 ease-smooth",
          "left-0 md:left-64",
          sidebarCollapsed && "md:left-16",
        )}
      >
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
          <span className="hidden sm:inline">
            {isBangla
              ? "ইনভেন্টরি মাস্টার ডেটায় পণ্য আপডেট করার জন্য প্রস্তুত"
              : "Ready to update item in inventory master data"}
          </span>
          <span className="sm:hidden">
            {isBangla ? "জমা দেওয়ার জন্য প্রস্তুত" : "Ready to submit"}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => router.back()}
            className="h-10 px-4 text-xs font-medium text-foreground bg-background hover:bg-muted border border-border rounded-lg transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            {isBangla ? "বাতিল" : "Cancel"}
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={handleSaveProduct}
            className="h-10 px-6 text-xs font-semibold text-primary-foreground bg-primary hover:bg-primary/90 disabled:opacity-50 rounded-lg transition-all shadow-sm shadow-primary/20 cursor-pointer flex items-center gap-2 shrink-0 whitespace-nowrap"
          >
            {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {isSaving
              ? isBangla
                ? "আপডেট হচ্ছে..."
                : "Updating..."
              : isBangla
                ? "পণ্য আপডেট করুন"
                : "Update Product"}
          </button>
        </div>
      </footer>
    </div>
  );
}

export default function EditProductPage() {
  const { isBangla } = useAppTranslation();
  const params = useParams();
  const id = (params?.id as string) || "";
  const { data: itemData, isLoading: isItemLoading } = useGetSingleItem(id);

  if (isItemLoading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-xs font-medium">
          {isBangla
            ? "পণ্যের বিস্তারিত লোড হচ্ছে..."
            : "Loading product details..."}
        </p>
      </div>
    );
  }

  const item = itemData?.data;

  return <EditProductForm key={item?.id || id} id={id} item={item} />;
}
