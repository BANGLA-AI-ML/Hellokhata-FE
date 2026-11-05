"use client";

import React, { useRef, useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  Boxes,
  CircleDollarSign,
  Loader2,
  Sparkles,
  Tag,
  Trash2,
  UploadCloud,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useGetTaxCategories } from "@/hooks/api/useTaxCategories";
import { useGetUnits } from "@/hooks/api/useUnits";
import {
  useCreateItemCategories,
  useGetItemsCategories,
} from "@/hooks/api/useItemCategories";
import { useCreateItem } from "@/hooks/api/useItems";
import { useRouter } from "next/navigation";
import { useGetMasterItems } from "@/hooks/api/useMasterItems";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/uiStore";
import { PageHeader } from "@/components/common";
import { useUploadImage } from "@/hooks/api/useUpload";
import { ERP_API_ORIGIN } from "@/lib/api-url";
import { useAppTranslation } from "@/hooks/useAppTranslation";

export interface InventoryItemFormProps {
  /** If true, adjusts layout for embedding in a modal dialog */
  isModal?: boolean;
  /** Callback fired when the item is created successfully */
  onSuccess?: (newItem?: any) => void;
  /** Callback fired when cancel is clicked */
  onCancel?: () => void;
}

export function InventoryItemForm({
  isModal = false,
  onSuccess,
  onCancel,
}: InventoryItemFormProps) {
  const router = useRouter();
  const { sidebarCollapsed } = useUiStore();
  const { isBangla } = useAppTranslation();

  // Form State matching API JSON schema
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [barcode, setBarcode] = useState("");
  const [brand, setBrand] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [taxCategoryId, setTaxCategoryId] = useState<string | null>(null);
  const [unitId, setUnitId] = useState("");
  const [description, setDescription] = useState("");

  const [costPrice, setCostPrice] = useState<number | "">("");
  const [sellingPrice, setSellingPrice] = useState<number | "">("");
  const [wholesalePrice, setWholesalePrice] = useState<number | "">("");
  const [vipPrice, setVipPrice] = useState<number | "">("");
  const [minimumPrice, setMinimumPrice] = useState<number | "">("");

  const [currentStock, setCurrentStock] = useState<number | "">("");
  const [minStock, setMinStock] = useState<number | "">("");
  const [vatRate, setVatRate] = useState<number | "">(5);
  const [lowStockAlert, setLowStockAlert] = useState(false);

  const [trackExpiry, setTrackExpiry] = useState(false);
  const [trackBatch, setTrackBatch] = useState(false);
  const [status, setStatus] = useState("ACTIVE");
  const [warranty, setWarranty] = useState<"YES" | "NO">("NO");
  const [warrantyValue, setWarrantyValue] = useState<number | "">("");
  const [warrantyUnit, setWarrantyUnit] = useState<"DAYS" | "MONTHS" | "YEARS">(
    "DAYS",
  );
  const [productType, setProductType] = useState("PRODUCT");
  const [imageUrl, setImageUrl] = useState("");
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageUrlInputRef = useRef<HTMLInputElement>(null);

  const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB

  const calculateWarrantyDays = (
    val: number | "",
    unit: "DAYS" | "MONTHS" | "YEARS",
  ): number => {
    if (val === "" || isNaN(Number(val))) return 0;
    const num = Number(val);
    if (unit === "YEARS") return num * 365;
    if (unit === "MONTHS") return num * 30;
    return num;
  };

  const [manufactureDate, setManufactureDate] = useState<string>("");
  const [expiryDate, setExpiryDate] = useState<string>("");

  const [showAdvancePricing, setShowAdvancePricing] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Add Category Modal State
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryNameBn, setNewCategoryNameBn] = useState("");
  const [newCategoryDescription, setNewCategoryDescription] = useState("");

  // API hooks
  const { data: masterItemsData } = useGetMasterItems(name);
  const masterItems = masterItemsData?.items;
  const { data: taxCategories } = useGetTaxCategories();
  const { data: units } = useGetUnits();
  const { data: itemCategories } = useGetItemsCategories();
  const { mutate: createCategory, isPending: isCreatingCategory } =
    useCreateItemCategories();
  const { mutate: uploadProductImage, isPending: isUploading } =
    useUploadImage();
  const { mutate: saveProduct, isPending: isSaving } = useCreateItem();

  const handleCreateCategory = () => {
    if (!newCategoryName.trim()) {
      toast.error(isBangla ? "ক্যাটাগরির নাম আবশ্যক" : "Category name is required");
      return;
    }

    createCategory(
      {
        name: newCategoryName.trim(),
        nameBn: newCategoryNameBn.trim(),
        description: newCategoryDescription.trim(),
      },
      {
        onSuccess: (res: any) => {
          if (res?.success) {
            toast.success(res?.message || (isBangla ? "ক্যাটাগরি যুক্ত হয়েছে" : "Category added successfully"));
            const createdId = res?.data?.id || res?.id;
            if (createdId) {
              setCategoryId(createdId);
            }
            setNewCategoryName("");
            setNewCategoryNameBn("");
            setNewCategoryDescription("");
            setShowCategoryModal(false);
          }
        },
      },
    );
  };

  const handleImageFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      const msg = isBangla
        ? "শুধু ইমেজ ফাইল (PNG, JPG, WEBP) গ্রহণযোগ্য"
        : "Only image files (PNG, JPG, WEBP, etc.) are allowed";
      setErrors((prev) => ({ ...prev, image: msg }));
      toast.error(msg);
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      const msg = isBangla
        ? "ছবির সাইজ সর্বোচ্চ ৫ মেগাবাইট হতে হবে"
        : "Image size must not exceed 5MB";
      setErrors((prev) => ({ ...prev, image: msg }));
      toast.error(msg);
      return;
    }

    setErrors((prev) => {
      const next = { ...prev };
      delete next.image;
      return next;
    });

    uploadProductImage(file, {
      onSuccess: (res: any) => {
        const uploadedUrl =
          res?.data?.url ||
          res?.data?.imageUrl ||
          res?.url ||
          res?.imageUrl ||
          (typeof res?.data === "string" ? res.data : "");

        if (uploadedUrl) {
          setImageUrl(`${ERP_API_ORIGIN}${uploadedUrl}`);
          toast.success(res?.message || (isBangla ? "ছবি আপলোড হয়েছে" : "Image uploaded successfully"));
        } else {
          toast.error(res?.message || (isBangla ? "ছবির লিঙ্ক পাওয়া যায়নি" : "Failed to get uploaded image link"));
        }
      },
      onError: (err: any) => {
        const msg =
          err?.response?.data?.message ||
          err?.message ||
          (isBangla ? "ছবি আপলোড ব্যর্থ হয়েছে" : "Failed to upload image");
        setErrors((prev) => ({ ...prev, image: msg }));
        toast.error(msg);
      },
    });
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleImageFile(file);
    }
  };

  const handleUseImageUrl = () => {
    const trimmedUrl = imageUrlInputRef.current?.value.trim() || "";
    if (!trimmedUrl) {
      toast.error(isBangla ? "একটি ইমেজ URL লিখুন" : "Please enter an image URL");
      return;
    }
    setImageUrl(trimmedUrl);
    setErrors((prev) => {
      const next = { ...prev };
      delete next.image;
      return next;
    });
  };

  const handleRemoveImage = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setImageUrl("");
    setErrors((prev) => {
      const next = { ...prev };
      delete next.image;
      return next;
    });
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    if (imageUrlInputRef.current) {
      imageUrlInputRef.current.value = "";
    }
  };

  const handleSelectMasterItem = (item: any) => {
    if (!item) return;

    if (item.name) setName(item.name);
    if (item.barcode) setBarcode(item.barcode);
    if (item.brand) setBrand(item.brand);
    if (item.description) setDescription(item.description);

    if (item.productType) {
      setProductType(item.productType);
    }
    if (item.image || item.imageUrl) {
      setImageUrl(item.image || item.imageUrl);
    }

    // Match Category
    if (item.category || item.categoryId) {
      const catVal = item.category || item.categoryId;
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
    if (item.unit || item.unitId) {
      const unitVal = item.unit || item.unitId;
      const foundUnit = units?.find(
        (u: any) =>
          u.id === unitVal ||
          u.symbol?.toLowerCase() ===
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
      delete updated.barcode;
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
      newErrors.name = isBangla ? "পণ্যের নাম আবশ্যক" : "Product Name is required";
    }

    if (!unitId.trim()) {
      newErrors.unitId = isBangla ? "পরিমাপ একক আবশ্যক" : "Unit Measure is required";
    }

    if (costPrice === "") {
      newErrors.costPrice = isBangla ? "ক্রয় মূল্য আবশ্যক" : "Purchase Cost is required";
    }

    if (sellingPrice === "") {
      newErrors.sellingPrice = isBangla ? "বিক্রয় মূল্য আবশ্যক" : "Retail Selling Price is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSaveProduct = () => {
    if (!validateForm()) {
      toast.error(isBangla ? "অনুগ্রহ করে সব আবশ্যক ক্ষেত্র পূরণ করুন" : "Please fill in all required fields");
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
      warrantyDays:
        warranty === "YES"
          ? calculateWarrantyDays(warrantyValue, warrantyUnit)
          : 0,
      productType,
      imageUrl,
      expiryDate: trackExpiry && expiryDate ? expiryDate : null,
      manufactureDate: trackExpiry && manufactureDate ? manufactureDate : null,
    };

    saveProduct(formData, {
      onSuccess: (data: any) => {
        if (data?.success) {
          toast.success(data.message || (isBangla ? "পণ্য সফলভাবে যুক্ত হয়েছে" : "Product added successfully"));
          const createdProduct = data?.data || data?.item || data;
          if (isModal) {
            onSuccess?.(createdProduct);
          } else {
            router.push("/inventory");
          }
        } else {
          toast.error(data?.message || (isBangla ? "পণ্য যুক্ত করতে ব্যর্থ হয়েছে" : "Failed to add product"));
        }
      },
      onError: (err: any) => {
        toast.error(
          err?.response?.data?.message ||
            err?.message ||
            (isBangla ? "পণ্য যুক্ত করতে ব্যর্থ হয়েছে" : "Failed to add product"),
        );
      },
    });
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
    <div
      className={cn(
        "text-foreground font-sans antialiased",
        isModal
          ? "flex-1 flex flex-col min-h-0 h-full overflow-hidden"
          : "min-h-screen",
      )}
    >
      {/* ================= MAIN CONTENT CONTAINER ================= */}
      <main
        className={cn(
          "mx-auto w-full",
          isModal
            ? "flex-1 overflow-y-auto p-4 sm:p-6 space-y-4"
            : "space-y-4 sm:space-y-5 pb-24",
        )}
      >
        {/* Header Action Row (only in full page mode) */}
        {!isModal && (
          <PageHeader
            title="Add New Product"
            subtitle="Initialize a new stock item, pricing, stock levels, and accounting settings."
            showBack
            fallbackHref="/inventory"
          />
        )}

        {/* Form Grid Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          {/* LEFT / MAIN COLUMN (2 cols wide) */}
          <div className="lg:col-span-2 space-y-4 sm:space-y-5">
            {/* CARD 1: Basic Product Information */}
            <section className="bg-card border border-border rounded-xl px-5 py-4.5 space-y-4 shadow-xs">
              <div className="flex items-center gap-2 pb-2.5 border-b border-border">
                <Boxes className="w-4 h-4 text-primary" />
                <h3 className="text-base font-semibold text-foreground">
                  {isBangla ? "প্রাথমিক পণ্যের তথ্য" : "Basic Product Information"}
                </h3>
              </div>

              <div className="space-y-3.5">
                {/* Prominent Product Name Field with Master Items Suggestion */}
                <div className="relative">
                  <label className="block text-xs font-semibold text-foreground mb-1">
                    {isBangla ? "পণ্যের নাম" : "Product Name"} <span className="text-primary">*</span>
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
                    placeholder={isBangla ? "যেমন: চিনিগুড়া চাল ৫ কেজি" : "e.g. Premium Jasmine Rice 5kg"}
                    className={`w-full bg-background/50 border ${
                      errors.name ? "border-destructive" : "border-input"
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
                            {isBangla ? "মাস্টার আইটেম থেকে সাজেশন" : "Suggestions from Master Items"}
                          </span>
                          <span>{masterItems.length} found</span>
                        </div>
                        {masterItems.map((item: any) => {
                          const categoryName =
                            typeof item.category === "object"
                              ? item.category?.name
                              : item.category ||
                                itemCategories?.find(
                                  (c: any) => c.id === item.categoryId,
                                )?.name ||
                                "";
                          const unitName =
                            typeof item.unit === "object"
                              ? item.unit?.name
                              : item.unit ||
                                units?.find((u: any) => u.id === item.unitId)
                                  ?.name ||
                                "";

                          return (
                            <button
                              key={item.id}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                handleSelectMasterItem(item);
                              }}
                              className="w-full text-left p-3 hover:bg-muted/80 hover:border-l-2 hover:border-l-primary transition-all flex items-center justify-between gap-3 group cursor-pointer"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                                  {item.name}{" "}
                                  {item.nameBn ? `(${item.nameBn})` : ""}
                                </p>
                                <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[10px] text-muted-foreground">
                                  {categoryName && (
                                    <span className="px-1.5 py-0.5 rounded bg-muted text-foreground font-medium">
                                      {categoryName}
                                    </span>
                                  )}
                                  {unitName && <span>Unit: {unitName}</span>}
                                  {item.barcode && (
                                    <span>• Barcode: {item.barcode}</span>
                                  )}
                                  {item.sku && <span>• SKU: {item.sku}</span>}
                                  {item.brand && (
                                    <span>• Brand: {item.brand}</span>
                                  )}
                                </div>
                              </div>

                              <div className="text-right shrink-0">
                                {item.sellingPrice !== undefined &&
                                  item.sellingPrice !== null && (
                                    <div className="text-xs font-bold font-mono text-primary">
                                      ${Number(item.sellingPrice).toFixed(2)}
                                    </div>
                                  )}
                                {item.costPrice !== undefined &&
                                  item.costPrice !== null && (
                                    <div className="text-[10px] font-mono text-muted-foreground">
                                      Cost: ${Number(item.costPrice).toFixed(2)}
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
                        className="text-[11px] text-primary hover:underline font-medium cursor-pointer"
                      >
                        {isBangla ? "এসকেইউ তৈরি করুন" : "Generate SKU"}
                      </button>
                    </div>
                    <input
                      type="text"
                      value={sku}
                      onChange={(e) => setSku(e.target.value)}
                      placeholder="e.g. JSM-RC-5KG"
                      className="w-full bg-background/50 border border-input rounded-lg px-3 h-10 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all"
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
                      placeholder="e.g. 8901030700812"
                      className="w-full bg-background/50 border border-input rounded-lg px-3 h-10 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-xs font-medium text-foreground">
                        {isBangla ? "ক্যাটাগরি" : "Category"}
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowCategoryModal(true)}
                        className="text-[11px] text-primary hover:underline font-medium cursor-pointer"
                      >
                        + Add
                      </button>
                    </div>
                    <select
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      className="w-full bg-background/50 border border-input rounded-lg px-2.5 h-10 text-xs text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all"
                    >
                      <option value="">{isBangla ? "ক্যাটাগরি নির্বাচন করুন" : "Select Category"}</option>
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
                    </div>
                    <input
                      type="text"
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                      placeholder="e.g. Royal Harvest"
                      className="w-full bg-background/50 border border-input rounded-lg px-3 h-10 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">
                      {isBangla ? "পরিমাপ একক" : "Unit Measure"} <span className="text-primary">*</span>
                    </label>
                    <select
                      value={unitId}
                      onChange={(e) => {
                        setUnitId(e.target.value);
                        if (errors.unitId)
                          setErrors((prev) => ({ ...prev, unitId: "" }));
                      }}
                      className={`w-full bg-background/50 border ${
                        errors.unitId ? "border-destructive" : "border-input"
                      } rounded-lg px-2.5 h-10 text-xs text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all`}
                    >
                      <option value="">{isBangla ? "একক নির্বাচন করুন" : "Select Unit"}</option>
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
                      className="w-full bg-background/50 border border-input rounded-lg px-2.5 h-10 text-xs text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all"
                    >
                      <option value="PRODUCT">Physical Product</option>
                      <option value="DIGITAL">Digital Product</option>
                      <option value="SERVICE">Service</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">
                      {isBangla ? "স্ট্যাটাস" : "Initial Status"}
                    </label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className="w-full bg-background/50 border border-input rounded-lg px-2.5 h-10 text-xs text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all"
                    >
                      <option value="ACTIVE">Active</option>
                      <option value="INACTIVE">Inactive</option>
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
                          "bg-background/50 border border-input rounded-lg px-2.5 h-10 text-xs text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all",
                          warranty === "YES" ? "w-24 shrink-0" : "w-full",
                        )}
                      >
                        <option value="NO">No</option>
                        <option value="YES">Yes</option>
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
                            className="w-full bg-background/50 border border-input rounded-lg px-2.5 h-10 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all font-mono min-w-0"
                          />
                          <select
                            value={warrantyUnit}
                            onChange={(e) =>
                              setWarrantyUnit(
                                e.target.value as "DAYS" | "MONTHS" | "YEARS",
                              )
                            }
                            className="bg-background/50 border border-input rounded-lg px-2.5 h-10 text-xs text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all shrink-0 cursor-pointer"
                          >
                            <option value="DAYS">Days</option>
                            <option value="MONTHS">Months</option>
                            <option value="YEARS">Years</option>
                          </select>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Batch & Expiry Tracking + Dates Row */}
                <div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-end py-3">
                    {/* Batch Tracking */}
                    <div className="flex items-center h-10">
                      <label className="flex items-center gap-2.5 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={trackBatch}
                          onChange={handleTrackBatchChange}
                          className="sr-only peer"
                        />
                        <div className="w-8 h-4 bg-muted border border-input peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-foreground after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-foreground after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-primary relative"></div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs text-foreground font-medium block">
                              {isBangla ? "ব্যাচ ট্র্যাকিং" : "Batch Tracking"}
                            </span>
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-semibold tracking-wide uppercase bg-amber-500/10 text-amber-500 border border-amber-500/20 rounded-md">
                              <Sparkles className="w-2.5 h-2.5" />
                              PRO
                            </span>
                          </div>
                          <span className="text-[10px] text-muted-foreground block leading-tight">
                            Assign lot numbers on receipt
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
                        <div className="w-8 h-4 bg-muted border border-input peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-foreground after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-foreground after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-primary relative peer-disabled:opacity-50"></div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs text-foreground font-medium block">
                              {isBangla ? "মেয়াদ ট্র্যাকিং" : "Expiry Tracking"}
                            </span>
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-semibold tracking-wide uppercase bg-amber-500/10 text-amber-500 border border-amber-500/20 rounded-md">
                              <Sparkles className="w-2.5 h-2.5" />
                              PRO
                            </span>
                          </div>
                          <span className="text-[10px] text-muted-foreground block leading-tight">
                            Monitor expiration dates
                          </span>
                        </div>
                      </label>
                    </div>

                    {/* Manufacture Date */}
                    {trackExpiry ? (
                      <div className="animate-in fade-in duration-200">
                        <label className="block text-xs font-medium text-foreground mb-1">
                          {isBangla ? "উৎপাদন তারিখ" : "Manufacture Date"}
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
                          className={`w-full bg-background/50 border ${
                            errors.manufactureDate
                              ? "border-destructive"
                              : "border-input"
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
                          {isBangla ? "মেয়াদের তারিখ" : "Expiry Date"}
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
                          className={`w-full bg-background/50 border ${
                            errors.expiryDate
                              ? "border-destructive"
                              : "border-input"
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
            <section className="bg-card border border-border rounded-xl px-5 py-4.5 space-y-4 shadow-xs">
              <div className="flex items-center justify-between pb-2.5 border-b border-border">
                <div className="flex items-center gap-2">
                  <CircleDollarSign className="w-4 h-4 text-primary" />
                  <h3 className="text-base font-semibold text-foreground">
                    {isBangla ? "মূল্য ও লাভ মার্জিন" : "Pricing & Profit Margins"}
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
                        {isBangla ? "ক্রয় খরচ" : "Purchase Cost"} <span className="text-primary">*</span>
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs font-mono">
                          ৳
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
                          className={`w-full bg-background/50 border ${
                            errors.costPrice
                              ? "border-destructive"
                              : "border-input"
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
                        {isBangla ? "খুচরা বিক্রয় মূল্য" : "Retail Selling Price"} <span className="text-primary">*</span>
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs font-mono">
                          ৳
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
                          className={`w-full bg-background/50 border ${
                            errors.sellingPrice
                              ? "border-destructive"
                              : "border-input"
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
                        className="w-full bg-background/50 border border-input rounded-lg px-2.5 h-10 text-xs text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all"
                      >
                        <option value="">{isBangla ? "ট্যাক্স ক্যাটাগরি নির্বাচন" : "Select Tax Category"}</option>
                        {taxCategories?.map((tc: any) => (
                          <option key={tc.id} value={tc.id}>
                            {tc.name} {tc.rate}%
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAdvancePricing((prev) => !prev)}
                    className="text-xs text-primary hover:underline font-medium flex items-center gap-1 transition-all cursor-pointer"
                  >
                    {showAdvancePricing
                      ? (isBangla ? "– অতিরিক্ত মূল্য লুকান" : "– Hide Advance Pricing")
                      : (isBangla ? "+ অতিরিক্ত মূল্য" : "+ Advance Pricing")}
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
                            ৳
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
                            className="w-full bg-background/50 border border-input rounded-lg pl-7 pr-3 h-10 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all font-mono"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-foreground mb-1">
                          {isBangla ? "ভিআইপি মূল্য" : "VIP Price"}
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs font-mono">
                            ৳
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
                            className="w-full bg-background/50 border border-input rounded-lg pl-7 pr-3 h-10 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all font-mono"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-foreground mb-1">
                          {isBangla ? "সর্বনিম্ন মূল্য" : "Min Price"}
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-xs font-mono">
                            ৳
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
                            className="w-full bg-background/50 border border-input rounded-lg pl-7 pr-3 h-10 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all font-mono"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Dynamic Calculation Sidebar Box */}
                <div className="bg-background/40 border border-border/60 rounded-lg p-3 flex flex-col justify-between space-y-1.5 self-stretch">
                  <div className="flex items-center justify-between text-xs pb-1 border-b border-border">
                    <span className="text-muted-foreground font-medium">
                      {isBangla ? "লাভ ও মার্জিন" : "Profit & Margin"}
                    </span>
                    <span className="text-primary font-mono text-[11px]">
                      %
                    </span>
                  </div>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        {isBangla ? "মোট লাভ / ইউনিট:" : "Gross Profit / Unit:"}
                      </span>
                      <span className="font-mono text-foreground">
                        ৳{grossProfit.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Markup %:</span>
                      <span className="font-mono text-primary">
                        {markupPercent}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Profit Margin %:</span>
                      <span className="font-mono text-primary">
                        {marginPercent}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* CARD 3: Inventory Stock Levels */}
            <section className="bg-card border border-border rounded-xl px-5 py-4.5 space-y-4 shadow-xs">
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
                      {isBangla ? "প্রারম্ভিক স্টক" : "Opening Stock"}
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
                      className="w-full bg-background/50 border border-input rounded-lg px-3 h-10 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">
                      {isBangla ? "সর্বনিম্ন স্টক সতর্কবার্তা" : "Min Stock Alert"}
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
                      className="w-full bg-background/50 border border-input rounded-lg px-3 h-10 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all font-mono"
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
                      <div className="w-8 h-4 bg-muted border border-input peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-foreground after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-foreground after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-primary relative"></div>
                      <div>
                        <span className="text-xs text-foreground font-medium block">
                          {isBangla ? "লো স্টক অ্যালার্ট" : "Low Stock Alert"}
                        </span>
                        <span className="text-[10px] text-muted-foreground block leading-tight">
                          Notify when stock is below minimum
                        </span>
                      </div>
                    </label>
                  </div>
                </div>

                {/* Summary Breakdown Box */}
                <div className="bg-background/40 border border-border/60 rounded-lg p-3 flex flex-col justify-between space-y-1.5">
                  <span className="text-xs text-muted-foreground font-medium block pb-1 border-b border-border">
                    {isBangla ? "স্টক বিবরণ" : "Stock Summary"}
                  </span>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        {isBangla ? "প্রারম্ভিক ব্যালেন্স:" : "Opening Balance:"}
                      </span>
                      <span className="font-mono text-foreground">
                        {currentStock || 0} pcs
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        {isBangla ? "সতর্কবার্তা লেভেল:" : "Min Alert Level:"}
                      </span>
                      <span className="font-mono text-amber-500 dark:text-amber-400">
                        {minStock || 0} pcs
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN SIDEBAR CARDS */}
          <div className={cn("space-y-4 sm:space-y-5", !isModal && "lg:sticky lg:top-6")}>
            {/* Product Media Dropzone Card */}
            <section className="bg-card border border-border rounded-xl p-4.5 space-y-3 shadow-xs">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-border">
                <div className="flex items-center gap-2">
                  <UploadCloud className="w-4 h-4 text-primary" />
                  <h3 className="text-sm font-semibold text-foreground">
                    {isBangla ? "পণ্যের ছবি" : "Product Media"}
                  </h3>
                </div>
                {imageUrl && !isUploading && (
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="inline-flex items-center gap-1 text-xs text-destructive hover:underline cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {isBangla ? "মুছে ফেলুন" : "Remove"}
                  </button>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                disabled={isUploading}
                className="hidden"
              />

              <div
                onClick={() => {
                  if (!isUploading) fileInputRef.current?.click();
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (!isUploading) setIsDraggingImage(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDraggingImage(false);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDraggingImage(false);
                  if (isUploading) return;
                  const file = e.dataTransfer.files?.[0];
                  if (file) {
                    handleImageFile(file);
                  }
                }}
                className={cn(
                  "border-2 border-dashed rounded-lg text-center transition-colors bg-background/30 hover:bg-background/50 group overflow-hidden",
                  isUploading ? "cursor-wait opacity-75" : "cursor-pointer",
                  isDraggingImage
                    ? "border-primary bg-primary/5"
                    : errors.image
                      ? "border-destructive hover:border-destructive"
                      : "border-input hover:border-primary/60",
                  imageUrl && !isUploading ? "p-4" : "p-10",
                )}
              >
                {isUploading ? (
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <Loader2 className="w-8 h-8 text-primary animate-spin" />
                    <p className="text-xs text-foreground font-medium">
                      {isBangla ? "ছবি আপলোড হচ্ছে..." : "Uploading image..."}
                    </p>
                  </div>
                ) : imageUrl ? (
                  <div className="space-y-3">
                    <div className="relative mx-auto w-full max-w-[220px] aspect-square rounded-lg overflow-hidden border border-border bg-muted/20">
                      <img
                        src={imageUrl}
                        alt={name || "Product preview"}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <p className="text-xs text-primary underline font-medium">
                      {isBangla ? "ছবি পরিবর্তন করতে ক্লিক বা ড্র্যাগ করুন" : "Click or drag to replace image"}
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="w-14 h-14 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto mb-2 group-hover:scale-105 transition-transform">
                      <UploadCloud className="w-7 h-7" />
                    </div>
                    <p className="text-xs text-foreground font-medium mt-1.5">
                      {isBangla ? "ছবি এখানে ড্র্যাগ করুন অথবা " : "Drag & drop image here, or "}
                      <span className="text-primary underline font-medium">
                        {isBangla ? "ব্রাউজ করুন" : "browse"}
                      </span>
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-1">
                      PNG, JPG, WEBP up to 5MB
                    </p>
                  </>
                )}
              </div>

              {errors.image && (
                <p className="text-[11px] text-destructive font-medium">
                  {errors.image}
                </p>
              )}

              {/* Image URL Input & Use This Image Button */}
              {!imageUrl && (
                <div className="pt-2 border-t border-border space-y-2">
                  <label className="block text-xs font-semibold text-foreground">
                    {isBangla ? "ছবির লিঙ্ক (Image URL)" : "Image URL"}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      ref={imageUrlInputRef}
                      type="url"
                      placeholder="https://example.com/image.png"
                      className="w-full h-9 px-3 rounded-lg bg-background border border-input focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none text-xs transition-all placeholder:text-muted-foreground"
                    />
                    <button
                      type="button"
                      onClick={handleUseImageUrl}
                      className="shrink-0 h-9 px-3 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-medium transition-colors cursor-pointer"
                    >
                      {isBangla ? "ব্যবহার করুন" : "Use this image"}
                    </button>
                  </div>
                </div>
              )}
            </section>

            {/* CARD 5: Description Section */}
            <section className="bg-card border border-border rounded-xl px-5 py-4.5 space-y-4 shadow-xs">
              <div className="flex items-center gap-2 pb-2.5 border-b border-border">
                <Tag className="w-4 h-4 text-primary" />
                <h3 className="text-base font-semibold text-foreground">
                  {isBangla ? "বিবরণ" : "Description"}
                </h3>
              </div>

              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  {isBangla ? "পণ্যের বিবরণ" : "Description"}
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={
                    isBangla
                      ? "পণ্যের বিস্তারিত বিবরণ, স্পেসিফিকেশন বা নোট লিখুন..."
                      : "Enter full product details, specifications, packaging notes, tags, or internal metadata..."
                  }
                  className="w-full bg-background/50 border border-input rounded-lg px-3.5 py-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all resize-none"
                />
              </div>
            </section>
          </div>
        </div>

      </main>

      {/* Action Buttons for Modal Mode (Fixed / Sticky at bottom) */}
      {isModal && (
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-t border-border bg-card/95 backdrop-blur z-20">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            className="cursor-pointer h-10 px-5"
          >
            {isBangla ? "বাতিল" : "Cancel"}
          </Button>
          <Button
            type="button"
            disabled={isSaving}
            onClick={handleSaveProduct}
            className="cursor-pointer font-semibold h-10 px-6"
          >
            {isSaving && <Loader2 className="w-4 h-4 animate-spin mr-1.5" />}
            {isBangla ? "পণ্য সংরক্ষণ করুন" : "Save Product"}
          </Button>
        </div>
      )}

      {/* ================= FIXED BOTTOM ACTION BAR (Page Mode Only) ================= */}
      {!isModal && (
        <footer
          className={cn(
            "fixed bottom-0 right-0 h-20 bg-background/95 backdrop-blur border-t border-border flex items-center justify-between px-4 sm:px-6 z-30 shadow-lg transition-all duration-300 ease-smooth",
            "left-0 md:left-64",
            sidebarCollapsed && "md:left-16",
          )}
        >
          <button
            type="button"
            onClick={() => (onCancel ? onCancel() : router.back())}
            className="px-4 py-2 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            {isBangla ? "বাতিল" : "Cancel"}
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={isSaving}
              onClick={handleSaveProduct}
              className="px-8 py-4 text-xs font-semibold text-primary-foreground bg-primary hover:bg-primary/90 rounded-lg transition-all shadow-sm shadow-primary/20 cursor-pointer flex items-center gap-2"
            >
              {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
              {isBangla ? "পণ্য সংরক্ষণ করুন" : "Save Product"}
            </button>
          </div>
        </footer>
      )}

      {/* ================= ADD CATEGORY MODAL ================= */}
      <Dialog open={showCategoryModal} onOpenChange={setShowCategoryModal}>
        <DialogContent className="sm:max-w-md z-[70]">
          <DialogHeader>
            <DialogTitle className="text-base">
              {isBangla ? "নতুন ক্যাটাগরি যোগ করুন" : "Add New Category"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="category-name" className="text-xs">
                {isBangla ? "নাম" : "Name"} <span className="text-primary">*</span>
              </Label>
              <Input
                id="category-name"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="Enter category name"
                className="text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="category-name-bn" className="text-xs">
                {isBangla ? "নাম (বাংলা)" : "Name (Bangla)"}
              </Label>
              <Input
                id="category-name-bn"
                value={newCategoryNameBn}
                onChange={(e) => setNewCategoryNameBn(e.target.value)}
                placeholder="ক্যাটাগরির নাম লিখুন"
                className="text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="category-description" className="text-xs">
                {isBangla ? "বিবরণ" : "Description"}
              </Label>
              <Textarea
                id="category-description"
                rows={3}
                value={newCategoryDescription}
                onChange={(e) => setNewCategoryDescription(e.target.value)}
                placeholder="Enter category description..."
                className="text-xs resize-none"
              />
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowCategoryModal(false)}
            >
              {isBangla ? "বাতিল" : "Cancel"}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isCreatingCategory}
              onClick={handleCreateCategory}
            >
              {isCreatingCategory && (
                <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />
              )}
              {isBangla ? "সংরক্ষণ করুন" : "Save Category"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
