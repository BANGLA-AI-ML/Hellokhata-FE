"use client";

import React, { useMemo, useState, Suspense } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { format } from "date-fns";
import { toast } from "sonner";
import { FallbackImage } from "@/components/common";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Package,
  Pencil,
  Trash2,
  MoreHorizontal,
  Tag,
  Layers,
  Barcode,
  Copy,
  FileText,
  Building2,
  Loader2,
  ChevronRight,
  ShoppingBag,
  Box,
  ShoppingCart,
  RefreshCw,
  SlidersHorizontal,
} from "lucide-react";
import {
  useDeleteItem,
  useGetItemBatches,
  useGetSingleItem,
} from "@/hooks/api/useItems";
import { useGetItemsCategories } from "@/hooks/api/useItemCategories";
import { useGetUnits } from "@/hooks/api/useUnits";
import { useGetTaxCategories } from "@/hooks/api/useTaxCategories";
import { useAppTranslation, useCurrency } from "@/hooks/useAppTranslation";
import { BatchesModal } from "@/components/inventory/BatchesModal";
import { cn } from "@/lib/utils";

type TabKey =
  | "basic"
  | "inventory"
  | "variations"
  | "tax"
  | "description";

function formatWarrantyLabel(
  days: number | null | undefined,
  isBangla: boolean,
): string {
  const numDays = Number(days) || 0;
  if (numDays <= 0) return isBangla ? "নেই (No)" : "No Warranty";
  if (numDays % 365 === 0) {
    const yrs = numDays / 365;
    return isBangla
      ? `${yrs} বছর (${numDays} দিন)`
      : `${yrs} ${yrs === 1 ? "Year" : "Years"} (${numDays} days)`;
  }
  if (numDays % 30 === 0) {
    const mos = numDays / 30;
    return isBangla
      ? `${mos} মাস (${numDays} দিন)`
      : `${mos} ${mos === 1 ? "Month" : "Months"} (${numDays} days)`;
  }
  return isBangla ? `${numDays} দিন` : `${numDays} Days`;
}

function formatDateSafe(
  dateVal: string | null | undefined,
  pattern = "dd MMM yyyy, hh:mm a",
): string {
  if (!dateVal) return "—";
  try {
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return "—";
    return format(d, pattern);
  } catch {
    return "—";
  }
}

function ProductDetailsContent() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const { isBangla } = useAppTranslation();
  const { formatCurrency } = useCurrency();

  const { data: itemData, isLoading: isItemLoading } = useGetSingleItem(id);
  const { data: batchRes, isLoading: isBatchesLoading } = useGetItemBatches(id);
  const { data: categories } = useGetItemsCategories();
  const { data: units } = useGetUnits();
  const { data: taxCategories } = useGetTaxCategories();
  const { mutate: deleteItem, isPending: isDeleting } = useDeleteItem();

  const [activeTab, setActiveTab] = useState<TabKey>("basic");
  const [showBatchesModal, setShowBatchesModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const item = itemData?.data || itemData;

  const batches = useMemo(() => {
    if (!batchRes) return [];
    const payload =
      (batchRes as any)?.data !== undefined ? (batchRes as any).data : batchRes;
    if (Array.isArray(payload)) return payload;
    if (payload && typeof payload === "object") {
      if (Array.isArray(payload.batches)) return payload.batches;
      if (payload.id || payload.batchNumber || payload.batchId)
        return [payload];
    }
    return [];
  }, [batchRes]);

  const categoryName = useMemo(() => {
    if (!item) return "—";
    if (typeof item.category === "string" && item.category)
      return item.category;
    if (item.category?.name) return item.category.name;
    if (item.categoryId && Array.isArray(categories)) {
      const found = categories.find((c: any) => c.id === item.categoryId);
      if (found?.name) return found.name;
    }
    return isBangla ? "সাধারণ পণ্য" : "Uncategorized";
  }, [item, categories, isBangla]);

  const unitName = useMemo(() => {
    if (!item) return "pcs";
    if (typeof item.unit === "string" && item.unit) return item.unit;
    if (item.unit?.name || item.unit?.shortName)
      return item.unit.name || item.unit.shortName;
    if (item.unitId && Array.isArray(units)) {
      const found = units.find((u: any) => u.id === item.unitId);
      if (found) return found.name || found.shortName || "pcs";
    }
    return "pcs";
  }, [item, units]);

  const taxCategoryName = useMemo(() => {
    if (!item) return "Not applicable";
    if (item.taxCategory?.name)
      return `${item.taxCategory.name} (${item.taxCategory.rate ?? item.vatRate ?? 0}%)`;
    if (item.taxCategoryId && Array.isArray(taxCategories)) {
      const found = taxCategories.find(
        (tc: any) => tc.id === item.taxCategoryId,
      );
      if (found) return `${found.name} (${found.rate ?? item.vatRate ?? 0}%)`;
    }
    if (item.vatRate != null && Number(item.vatRate) > 0) {
      return `${Number(item.vatRate)}% VAT`;
    }
    return isBangla ? "প্রযোজ্য নয়" : "Not applicable";
  }, [item, taxCategories, isBangla]);

  if (isItemLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[420px] py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary mb-2" />
        <p className="text-sm text-muted-foreground">
          {isBangla ? "পণ্যের তথ্য লোড হচ্ছে..." : "Loading product details..."}
        </p>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="space-y-6 py-4">
        <Card className="border border-border rounded-2xl bg-card shadow-xs p-10 text-center space-y-3">
          <Package className="h-12 w-12 text-muted-foreground/50 mx-auto" />
          <h3 className="text-base font-bold text-foreground">
            {isBangla
              ? "এই পণ্যের কোনো তথ্য পাওয়া যায়নি"
              : "Could not find details for this product"}
          </h3>
          <Button
            onClick={() => router.push("/inventory")}
            className="rounded-xl"
          >
            {isBangla ? "ইনভেন্টরিতে ফিরে যান" : "Back to Inventory"}
          </Button>
        </Card>
      </div>
    );
  }

  const costPrice = Number(item.costPrice ?? 0);
  const sellingPrice = Number(item.sellingPrice ?? 0);
  const wholesalePrice =
    item.wholesalePrice != null ? Number(item.wholesalePrice) : null;
  const vipPrice = item.vipPrice != null ? Number(item.vipPrice) : null;
  const minimumPrice =
    item.minimumPrice != null ? Number(item.minimumPrice) : null;

  const currentStock = Number(item.currentStock ?? item.totalStock ?? 0);
  const openingStock = Number(
    item.openingStock ??
      batches[0]?.initialQty ??
      batches[0]?.initialQuantity ??
      currentStock,
  );
  const minStock = Number(item.minStock ?? item.minStockAlert ?? 10);
  const vatRate = Number(item.vatRate ?? item.taxRate ?? 0);

  const unitProfit = sellingPrice - costPrice;
  const profitMarginPct =
    sellingPrice > 0
      ? ((unitProfit / sellingPrice) * 100).toFixed(2)
      : "0.00";
  const markupPct =
    costPrice > 0 ? ((unitProfit / costPrice) * 100).toFixed(2) : "0.00";

  const totalCostValuation = currentStock * costPrice;
  const totalRetailValuation = currentStock * sellingPrice;

  const isOutOfStock = currentStock <= 0;
  const isLowStock = !isOutOfStock && currentStock <= minStock;

  const warehouseName =
    batches[0]?.branch?.name ||
    batches[0]?.branchName ||
    item.branch?.name ||
    (isBangla ? "প্রধান স্টোর" : "Main Store");

  const createdByName =
    item.createdBy?.name ||
    (typeof item.createdBy === "string" ? item.createdBy : null) ||
    "System Admin";

  const updatedByName =
    item.updatedBy?.name ||
    (typeof item.updatedBy === "string" ? item.updatedBy : null) ||
    createdByName;

  const handleCopy = (label: string, text: string) => {
    if (!text || text === "N/A" || text === "—") return;
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard`);
  };

  const handleConfirmDelete = () => {
    deleteItem(item.id, {
      onSuccess: () => {
        toast.success(
          isBangla ? "পণ্যটি মুছে ফেলা হয়েছে" : "Product deleted successfully",
        );
        setShowDeleteConfirm(false);
        router.push("/inventory");
      },
      onError: () => {
        toast.error(
          isBangla ? "পণ্যটি মুছে ফেলা যায়নি" : "Failed to delete product",
        );
      },
    });
  };

  const tabs: { key: TabKey; label: string }[] = [
    {
      key: "basic",
      label: isBangla ? "মৌলিক তথ্য" : "Basic Information",
    },
    {
      key: "inventory",
      label: isBangla ? "ইনভেন্টরি" : "Inventory",
    },
    {
      key: "variations",
      label: isBangla ? "ভ্যারিয়েশন" : "Variations",
    },
    {
      key: "tax",
      label: isBangla ? "ট্যাক্স ও অ্যাকাউন্টিং" : "Tax & Accounting",
    },
    {
      key: "description",
      label: isBangla ? "বিবরণ" : "Description",
    },
  ];

  const recentActivities = [
    {
      id: "stock",
      title: isBangla ? "স্টক আপডেট" : "Stock updated",
      detail: `${currentStock} ${unitName} ${isBangla ? "মজুদ আছে" : "in hand"}`,
      time: formatDateSafe(item.updatedAt || item.createdAt, "dd MMM yyyy, hh:mm a"),
      author: updatedByName,
      icon: ShoppingCart,
      iconClass: "bg-primary/10 text-primary",
    },
    {
      id: "purchase",
      title: isBangla ? "ক্রয় রেকর্ড" : "Purchase recorded",
      detail: `${openingStock} ${unitName} ${isBangla ? "যুক্ত হয়েছে" : "added"}`,
      time: formatDateSafe(
        batches[0]?.createdAt || item.createdAt,
        "dd MMM yyyy, hh:mm a",
      ),
      author: createdByName,
      icon: FileText,
      iconClass: "bg-sky-500/10 text-sky-500",
    },
    {
      id: "price",
      title: isBangla ? "মূল্য নির্ধারণ" : "Price updated",
      detail: `${formatCurrency(costPrice)} → ${formatCurrency(sellingPrice)}`,
      time: formatDateSafe(item.updatedAt || item.createdAt, "dd MMM yyyy, hh:mm a"),
      author: updatedByName,
      icon: RefreshCw,
      iconClass: "bg-amber-500/10 text-amber-500",
    },
    {
      id: "created",
      title: isBangla ? "পণ্য তৈরি হয়েছে" : "Product created",
      detail: "",
      time: formatDateSafe(item.createdAt, "dd MMM yyyy, hh:mm a"),
      author: createdByName,
      icon: Tag,
      iconClass: "bg-purple-500/10 text-purple-500",
    },
  ];

  return (
    <div className="space-y-5 pb-12">
      {/* Breadcrumb Row */}
      <nav className="flex items-center gap-2 text-xs sm:text-sm">
        <Link
          href="/inventory"
          className="text-muted-foreground hover:text-foreground font-medium transition-colors"
        >
          {isBangla ? "পণ্যসমূহ" : "Products"}
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="font-semibold text-foreground truncate">
          {item.name}
        </span>
      </nav>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT / MAIN CONTENT COLUMN */}
        <div className="xl:col-span-9 space-y-5">
          {/* 1. Product Identity Card */}
          <div className="bg-card border border-border rounded-2xl p-5 sm:p-6 shadow-xs">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
              {/* Left: Image + Product Info */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 min-w-0 flex-1">
                {/* Product Image Box */}
                <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-xl border border-border bg-background/60 p-2 flex items-center justify-center shrink-0 overflow-hidden">
                  <FallbackImage
                    src={item.imageUrl || item.image}
                    alt={item.name || "Product Image"}
                    className="h-full w-full object-contain rounded-lg"
                  />
                </div>

                {/* Product Title, SKU/Barcode & Badges */}
                <div className="space-y-2.5 min-w-0 flex-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h1 className="text-xl sm:text-2xl font-bold text-foreground tracking-tight">
                      {item.name}
                    </h1>
                    <span
                      className={cn(
                        "px-2.5 py-0.5 rounded-md text-xs font-semibold",
                        item.status === "INACTIVE"
                          ? "bg-muted text-muted-foreground"
                          : "bg-primary/10 text-primary",
                      )}
                    >
                      {item.status === "INACTIVE"
                        ? isBangla
                          ? "নিষ্ক্রিয়"
                          : "Inactive"
                        : isBangla
                          ? "সক্রিয়"
                          : "Active"}
                    </span>
                  </div>

                  {/* SKU & Barcode Row */}
                  <div className="flex items-center gap-5 flex-wrap text-xs text-muted-foreground">
                    <span>
                      SKU:{" "}
                      <span className="text-foreground/90 font-medium">
                        {item.sku || "N/A"}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      Barcode:{" "}
                      <span className="text-foreground/90 font-medium">
                        {item.barcode || "—"}
                      </span>
                      {item.barcode && (
                        <button
                          type="button"
                          onClick={() => handleCopy("Barcode", item.barcode)}
                          className="text-muted-foreground hover:text-primary transition-colors cursor-pointer"
                          title="Copy Barcode"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </span>
                  </div>

                  {/* Stock Badge & Category Badge */}
                  <div className="flex items-center gap-2 flex-wrap pt-1">
                    <span
                      className={cn(
                        "px-2.5 py-1 rounded-md text-xs font-semibold",
                        isOutOfStock
                          ? "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                          : isLowStock
                            ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                            : "bg-primary/10 text-primary",
                      )}
                    >
                      {isOutOfStock
                        ? isBangla
                          ? "স্টক শেষ"
                          : "Out of Stock"
                        : isLowStock
                          ? isBangla
                            ? "স্টক কম"
                            : "Low Stock"
                          : isBangla
                            ? "স্টকে আছে"
                            : "In Stock"}
                    </span>
                    <span className="px-2.5 py-1 rounded-md text-xs font-medium bg-muted text-muted-foreground">
                      {categoryName}
                    </span>
                  </div>
                </div>
              </div>

              {/* Right: Edit Product & More Actions */}
              <div className="flex items-center gap-2.5 shrink-0 self-start sm:self-center">
                <Button
                  variant="outline"
                  onClick={() => router.push(`/inventory/edit/${item.id}`)}
                  className="h-9 px-3.5 rounded-lg border-primary/40 text-primary hover:bg-primary/10 hover:text-primary bg-transparent text-xs font-semibold cursor-pointer flex items-center gap-1.5"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  {isBangla ? "এডিট পণ্য" : "Edit Product"}
                </Button>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-9 w-9 rounded-lg border-border bg-background hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    className="w-48 bg-card border border-border rounded-xl"
                  >
                    <DropdownMenuItem
                      onClick={() => setShowBatchesModal(true)}
                      className="text-xs font-medium cursor-pointer flex items-center py-2 px-3"
                    >
                      <Layers className="h-3.5 w-3.5 mr-2 text-muted-foreground" />
                      {isBangla ? "ব্যাচ দেখুন" : "View Batches"} ({batches.length})
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => handleCopy("SKU", item.sku || "")}
                      className="text-xs font-medium cursor-pointer flex items-center py-2 px-3"
                    >
                      <Copy className="h-3.5 w-3.5 mr-2 text-muted-foreground" />
                      {isBangla ? "SKU কপি করুন" : "Copy SKU"}
                    </DropdownMenuItem>
                    {item.barcode && (
                      <DropdownMenuItem
                        onClick={() => handleCopy("Barcode", item.barcode)}
                        className="text-xs font-medium cursor-pointer flex items-center py-2 px-3"
                      >
                        <Barcode className="h-3.5 w-3.5 mr-2 text-muted-foreground" />
                        {isBangla ? "বারকোড কপি করুন" : "Copy Barcode"}
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem
                      onClick={() => setShowDeleteConfirm(true)}
                      className="text-xs font-medium cursor-pointer flex items-center py-2 px-3 text-destructive focus:text-destructive focus:bg-destructive/10"
                    >
                      <Trash2 className="h-3.5 w-3.5 mr-2 text-destructive" />
                      {isBangla ? "পণ্য মুছে ফেলুন" : "Delete Product"}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </div>

          {/* 2. 4 KPI Metric Cards Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Selling Price */}
            <div className="bg-card border border-border rounded-2xl p-4 sm:p-5 shadow-xs flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Package className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground font-medium">
                  {isBangla ? "বিক্রয় মূল্য" : "Selling Price"}
                </p>
                <p className="text-lg sm:text-xl font-bold text-primary mt-1">
                  {formatCurrency(sellingPrice)}
                </p>
              </div>
            </div>

            {/* Purchase Price */}
            <div className="bg-card border border-border rounded-2xl p-4 sm:p-5 shadow-xs flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-sky-500/10 text-sky-500 flex items-center justify-center shrink-0">
                <ShoppingBag className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground font-medium">
                  {isBangla ? "ক্রয় মূল্য" : "Purchase Price"}
                </p>
                <p className="text-lg sm:text-xl font-bold text-foreground mt-1">
                  {formatCurrency(costPrice)}
                </p>
              </div>
            </div>

            {/* Available Stock */}
            <div className="bg-card border border-border rounded-2xl p-4 sm:p-5 shadow-xs flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center shrink-0">
                <Building2 className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground font-medium">
                  {isBangla ? "উপলব্ধ স্টক" : "Available Stock"}
                </p>
                <p className="text-lg sm:text-xl font-bold text-foreground mt-1">
                  {currentStock}{" "}
                  <span className="text-xs font-normal text-muted-foreground">
                    {unitName}
                  </span>
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {isBangla ? "হাতে আছে" : "In Hand"}
                </p>
              </div>
            </div>

            {/* Profit / Unit */}
            <div className="bg-card border border-border rounded-2xl p-4 sm:p-5 shadow-xs flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
                <Box className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground font-medium">
                  {isBangla ? "মুনাফা / একক" : "Profit / Unit"}
                </p>
                <p
                  className={cn(
                    "text-lg sm:text-xl font-bold mt-1",
                    unitProfit >= 0 ? "text-primary" : "text-destructive",
                  )}
                >
                  {formatCurrency(unitProfit)}
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {profitMarginPct}% {isBangla ? "মার্জিন" : "Margin"}
                </p>
              </div>
            </div>
          </div>

          {/* 3. Tabbed Information Card */}
          <div className="bg-card border border-border rounded-2xl shadow-xs overflow-hidden">
            {/* Tabs Header */}
            <div className="flex items-center gap-6 px-6 border-b border-border overflow-x-auto">
              {tabs.map((tab) => {
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={cn(
                      "py-3.5 text-xs whitespace-nowrap border-b-2 transition-colors cursor-pointer",
                      isActive
                        ? "border-primary text-primary font-semibold"
                        : "border-transparent text-muted-foreground hover:text-foreground font-medium",
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Tab Content */}
            <div className="p-6">
              {activeTab === "basic" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
                  {/* Left Column */}
                  <div className="divide-y divide-border/60 text-xs">
                    <div className="grid grid-cols-2 py-3 items-center">
                      <span className="text-muted-foreground">
                        {isBangla ? "ক্যাটাগরি" : "Category"}
                      </span>
                      <span className="font-medium text-foreground">
                        {categoryName}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 py-3 items-center">
                      <span className="text-muted-foreground">
                        {isBangla ? "ব্র্যান্ড" : "Brand"}
                      </span>
                      <span className="font-medium text-foreground">
                        {item.brand || "—"}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 py-3 items-center">
                      <span className="text-muted-foreground">
                        {isBangla ? "একক" : "Unit"}
                      </span>
                      <span className="font-medium text-foreground">
                        {unitName}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 py-3 items-center">
                      <span className="text-muted-foreground">
                        {isBangla ? "ভ্যারিয়েশন" : "Variation"}
                      </span>
                      <span className="font-medium text-foreground">
                        {item.variation || unitName}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 py-3 items-center">
                      <span className="text-muted-foreground">
                        {isBangla ? "পণ্যের ধরন" : "Product Type"}
                      </span>
                      <span className="font-medium text-foreground">
                        {item.productType === "PRODUCT" || !item.productType
                          ? "Standard"
                          : item.productType}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 py-3 items-center">
                      <span className="text-muted-foreground">
                        {isBangla ? "ট্যাক্স" : "Tax"}
                      </span>
                      <span className="font-medium text-foreground">
                        {taxCategoryName}
                      </span>
                    </div>
                  </div>

                  {/* Right Column */}
                  <div className="divide-y divide-border/60 text-xs md:border-l md:border-border/60 md:pl-12">
                    <div className="grid grid-cols-2 py-3 items-center">
                      <span className="text-muted-foreground">
                        {isBangla ? "তৈরি করেছেন" : "Created By"}
                      </span>
                      <span className="font-medium text-foreground">
                        {createdByName}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 py-3 items-center">
                      <span className="text-muted-foreground">
                        {isBangla ? "তৈরির তারিখ" : "Created On"}
                      </span>
                      <span className="font-medium text-foreground">
                        {formatDateSafe(item.createdAt)}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 py-3 items-center">
                      <span className="text-muted-foreground">
                        {isBangla ? "সর্বশেষ আপডেটকারী" : "Last Updated By"}
                      </span>
                      <span className="font-medium text-foreground">
                        {updatedByName}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 py-3 items-center">
                      <span className="text-muted-foreground">
                        {isBangla ? "সর্বশেষ আপডেট" : "Last Updated On"}
                      </span>
                      <span className="font-medium text-foreground">
                        {formatDateSafe(item.updatedAt || item.createdAt)}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 py-3 items-center">
                      <span className="text-muted-foreground">
                        {isBangla ? "ওয়ারেন্টি" : "Warranty"}
                      </span>
                      <span className="font-medium text-foreground">
                        {formatWarrantyLabel(item.warrantyDays, isBangla)}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "inventory" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 text-xs">
                  <div className="divide-y divide-border/60">
                    <div className="grid grid-cols-2 py-3 items-center">
                      <span className="text-muted-foreground">
                        {isBangla ? "বর্তমান স্টক" : "Current Stock"}
                      </span>
                      <span className="font-semibold text-foreground">
                        {currentStock} {unitName}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 py-3 items-center">
                      <span className="text-muted-foreground">
                        {isBangla ? "সর্বনিম্ন স্টক সতর্কতা" : "Min Stock Alert"}
                      </span>
                      <span className="font-semibold text-amber-500">
                        {minStock} {unitName}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 py-3 items-center">
                      <span className="text-muted-foreground">
                        {isBangla ? "কম স্টক অ্যালার্ট" : "Low Stock Alert"}
                      </span>
                      <span className="font-medium text-foreground">
                        {item.lowStockAlert ? "Enabled" : "Disabled"}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 py-3 items-center">
                      <span className="text-muted-foreground">
                        {isBangla ? "ব্যাচ ট্র্যাকিং" : "Batch Tracking"}
                      </span>
                      <span className="font-medium text-foreground">
                        {item.trackBatch ? "Enabled" : "Disabled"}
                      </span>
                    </div>
                  </div>

                  <div className="divide-y divide-border/60 md:border-l md:border-border/60 md:pl-12">
                    <div className="grid grid-cols-2 py-3 items-center">
                      <span className="text-muted-foreground">
                        {isBangla ? "মেয়াদ ট্র্যাকিং" : "Expiry Tracking"}
                      </span>
                      <span className="font-medium text-foreground">
                        {item.trackExpiry ? "Enabled" : "Disabled"}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 py-3 items-center">
                      <span className="text-muted-foreground">
                        {isBangla ? "উৎপাদন তারিখ" : "Manufacture Date"}
                      </span>
                      <span className="font-medium text-foreground">
                        {formatDateSafe(item.manufactureDate, "dd MMM yyyy")}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 py-3 items-center">
                      <span className="text-muted-foreground">
                        {isBangla ? "মেয়াদ উত্তীর্ণের তারিখ" : "Expiry Date"}
                      </span>
                      <span className="font-medium text-foreground">
                        {formatDateSafe(item.expiryDate, "dd MMM yyyy")}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 py-3 items-center">
                      <span className="text-muted-foreground">
                        {isBangla ? "ওয়্যারহাউস" : "Warehouse"}
                      </span>
                      <span className="font-medium text-foreground">
                        {warehouseName}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "variations" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                    <div className="p-3 rounded-xl border border-border bg-background/50">
                      <span className="text-muted-foreground block">
                        Selling Price
                      </span>
                      <span className="font-bold text-primary text-sm mt-1 block">
                        {formatCurrency(sellingPrice)}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl border border-border bg-background/50">
                      <span className="text-muted-foreground block">
                        Purchase Price
                      </span>
                      <span className="font-bold text-foreground text-sm mt-1 block">
                        {formatCurrency(costPrice)}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl border border-border bg-background/50">
                      <span className="text-muted-foreground block">
                        Wholesale Price
                      </span>
                      <span className="font-bold text-foreground text-sm mt-1 block">
                        {wholesalePrice ? formatCurrency(wholesalePrice) : "—"}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl border border-border bg-background/50">
                      <span className="text-muted-foreground block">
                        VIP Price
                      </span>
                      <span className="font-bold text-foreground text-sm mt-1 block">
                        {vipPrice ? formatCurrency(vipPrice) : "—"}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl border border-border bg-background/50">
                      <span className="text-muted-foreground block">
                        Minimum Price
                      </span>
                      <span className="font-bold text-foreground text-sm mt-1 block">
                        {minimumPrice ? formatCurrency(minimumPrice) : "—"}
                      </span>
                    </div>
                  </div>

                  {batches.length > 0 && (
                    <div className="overflow-x-auto border border-border rounded-xl">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-muted/50 text-muted-foreground font-semibold border-b border-border">
                          <tr>
                            <th className="px-4 py-2.5">Batch No</th>
                            <th className="px-4 py-2.5">Warehouse</th>
                            <th className="px-4 py-2.5 text-right">Stock</th>
                            <th className="px-4 py-2.5 text-right">Cost</th>
                            <th className="px-4 py-2.5 text-right">Selling</th>
                            <th className="px-4 py-2.5">Expiry</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/50">
                          {batches.map((b: any, idx: number) => (
                            <tr key={b.id || idx}>
                              <td className="px-4 py-2.5 font-mono font-semibold">
                                {b.batchNumber || b.batchId || `#${idx + 1}`}
                              </td>
                              <td className="px-4 py-2.5">
                                {b.branch?.name || b.branchName || warehouseName}
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono">
                                {b.remainingQty ?? b.quantity ?? currentStock}{" "}
                                {unitName}
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono">
                                {formatCurrency(Number(b.costPrice ?? costPrice))}
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono text-primary font-semibold">
                                {formatCurrency(
                                  Number(b.sellingPrice ?? sellingPrice),
                                )}
                              </td>
                              <td className="px-4 py-2.5 text-muted-foreground">
                                {formatDateSafe(
                                  b.expiryDate || item.expiryDate,
                                  "dd MMM yyyy",
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {activeTab === "tax" && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 text-xs">
                  <div className="divide-y divide-border/60">
                    <div className="grid grid-cols-2 py-3 items-center">
                      <span className="text-muted-foreground">
                        {isBangla ? "ট্যাক্স ক্যাটাগরি" : "Tax Category"}
                      </span>
                      <span className="font-medium text-foreground">
                        {taxCategoryName}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 py-3 items-center">
                      <span className="text-muted-foreground">
                        {isBangla ? "ভ্যাট হার" : "VAT Rate"}
                      </span>
                      <span className="font-medium text-foreground">
                        {vatRate}%
                      </span>
                    </div>
                    <div className="grid grid-cols-2 py-3 items-center">
                      <span className="text-muted-foreground">
                        {isBangla ? "মুনাফার হার" : "Profit Margin"}
                      </span>
                      <span className="font-semibold text-primary">
                        {profitMarginPct}%
                      </span>
                    </div>
                    <div className="grid grid-cols-2 py-3 items-center">
                      <span className="text-muted-foreground">
                        {isBangla ? "মার্কআপ" : "Markup"}
                      </span>
                      <span className="font-medium text-foreground">
                        {markupPct}%
                      </span>
                    </div>
                  </div>

                  <div className="divide-y divide-border/60 md:border-l md:border-border/60 md:pl-12">
                    <div className="grid grid-cols-2 py-3 items-center">
                      <span className="text-muted-foreground">
                        {isBangla ? "মোট ক্রয় মূল্যায়ন" : "Stock Cost Value"}
                      </span>
                      <span className="font-semibold text-foreground">
                        {formatCurrency(totalCostValuation)}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 py-3 items-center">
                      <span className="text-muted-foreground">
                        {isBangla ? "মোট বিক্রয় মূল্যায়ন" : "Stock Retail Value"}
                      </span>
                      <span className="font-semibold text-primary">
                        {formatCurrency(totalRetailValuation)}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "description" && (
                <div className="text-xs text-muted-foreground leading-relaxed">
                  {item.description ||
                    (isBangla
                      ? "এই পণ্যের জন্য কোনো অতিরিক্ত বিবরণ যুক্ত করা হয়নি।"
                      : "No description provided for this product.")}
                </div>
              )}
            </div>
          </div>

          {/* 4. Inventory Summary Card */}
          <div className="bg-card border border-border rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-foreground">
                {isBangla ? "ইনভেন্টরি সারসংক্ষেপ" : "Inventory Summary"}
              </h3>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowBatchesModal(true)}
                className="h-8 px-3 rounded-lg border-primary/40 text-primary hover:bg-primary/10 hover:text-primary bg-transparent text-xs font-semibold cursor-pointer flex items-center gap-1.5"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                {isBangla ? "স্টক সমন্বয়" : "Adjust Stock"}
              </Button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:divide-x sm:divide-border">
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">
                  {isBangla ? "প্রাথমিক স্টক" : "Opening Stock"}
                </p>
                <p className="text-base sm:text-lg font-bold text-foreground">
                  {openingStock}{" "}
                  <span className="text-xs font-normal text-muted-foreground">
                    {unitName}
                  </span>
                </p>
              </div>

              <div className="space-y-1 sm:pl-6">
                <p className="text-xs text-muted-foreground">
                  {isBangla ? "বর্তমান স্টক" : "Current Stock"}
                </p>
                <p className="text-base sm:text-lg font-bold text-primary">
                  {currentStock}{" "}
                  <span className="text-xs font-normal text-primary/80">
                    {unitName}
                  </span>
                </p>
              </div>

              <div className="space-y-1 sm:pl-6">
                <p className="text-xs text-muted-foreground">
                  {isBangla ? "স্টক অ্যালার্ট" : "Stock Alert"}
                </p>
                <p className="text-base sm:text-lg font-bold text-amber-500">
                  {minStock}{" "}
                  <span className="text-xs font-normal text-amber-500/80">
                    {unitName}
                  </span>
                </p>
              </div>

              <div className="space-y-1 sm:pl-6">
                <p className="text-xs text-muted-foreground">
                  {isBangla ? "ওয়্যারহাউস" : "Warehouse"}
                </p>
                <p className="text-sm sm:text-base font-bold text-foreground truncate">
                  {warehouseName}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT SIDEBAR COLUMN: RECENT ACTIVITY */}
        <div className="xl:col-span-3">
          <div className="bg-card border border-border rounded-2xl p-5 shadow-xs flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-bold text-foreground mb-5">
                {isBangla ? "সাম্প্রতিক কার্যক্রম" : "Recent Activity"}
              </h3>

              <div className="relative space-y-6 before:absolute before:left-4 before:top-2 before:bottom-2 before:w-px before:bg-border">
                {recentActivities.map((act) => {
                  const Icon = act.icon;
                  return (
                    <div
                      key={act.id}
                      className="relative flex items-start gap-3.5"
                    >
                      <div
                        className={cn(
                          "relative z-10 w-8 h-8 rounded-full flex items-center justify-center shrink-0 ring-4 ring-card",
                          act.iconClass,
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <p className="text-xs font-semibold text-foreground">
                          {act.title}
                        </p>
                        {act.detail && (
                          <p className="text-xs text-muted-foreground">
                            {act.detail}
                          </p>
                        )}
                        <p className="text-[11px] text-muted-foreground">
                          {act.time}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          By: {act.author}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <Button
              variant="outline"
              onClick={() => setShowBatchesModal(true)}
              className="w-full mt-6 h-9 rounded-lg border-border bg-background hover:bg-muted text-xs font-semibold text-foreground cursor-pointer"
            >
              {isBangla ? "সকল কার্যক্রম দেখুন" : "View All Activity"}
            </Button>
          </div>
        </div>
      </div>

      {/* Batches Modal */}
      {showBatchesModal && (
        <BatchesModal
          isOpen={showBatchesModal}
          onClose={() => setShowBatchesModal(false)}
          itemId={item.id}
          item={item}
          isBangla={isBangla}
          categories={categories || []}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent className="sm:max-w-[350px] rounded-2xl border border-border bg-card p-6">
          <DialogTitle className="text-base font-bold text-foreground">
            {isBangla ? "পণ্য মুছে ফেলতে চান?" : "Delete this product?"}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground mt-1 text-wrap">
            {isBangla
              ? `আপনি কি নিশ্চিত যে "${item.name}" পণ্যটি মুছে ফেলতে চান? এই কাজটি বাতিল করা যাবে না।`
              : `Are you sure you want to delete "${item.name}"? This action cannot be undone.`}
          </DialogDescription>
          <div className="flex items-center justify-end gap-2 mt-5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowDeleteConfirm(false)}
              className="rounded-xl"
            >
              {isBangla ? "বাতিল" : "Cancel"}
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={isDeleting}
              onClick={handleConfirmDelete}
              className="rounded-xl"
            >
              {isDeleting
                ? isBangla
                  ? "মুছে ফেলা হচ্ছে..."
                  : "Deleting..."
                : isBangla
                  ? "হ্যাঁ, মুছে ফেলুন"
                  : "Delete Product"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function ProductDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      }
    >
      <ProductDetailsContent />
    </Suspense>
  );
}
