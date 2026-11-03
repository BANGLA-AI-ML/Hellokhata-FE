"use client";

import React, { useMemo, useState, Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import { format } from "date-fns";
import { toast } from "sonner";
import { PageHeader } from "@/components/common";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  MoreVertical,
  Tag,
  DollarSign,
  Layers,
  Barcode,
  Boxes,
  ShieldCheck,
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Copy,
  TrendingUp,
  FileText,
  Sparkles,
  Building2,
  Percent,
  Loader2,
  ArrowUpRight,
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
  pattern = "dd MMM yyyy",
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
    if (!item) return "—";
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
    return isBangla ? "প্রযোজ্য নয় (০%)" : "None (0%)";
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
      <div className="space-y-6 py-6">
        <PageHeader
          title={isBangla ? "পণ্য পাওয়া যায়নি" : "Product Not Found"}
          showBack
          fallbackHref="/inventory"
        />
        <Card className="border border-border/80 rounded-2xl bg-card shadow-sm p-10 text-center space-y-3">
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
  const minStock = Number(item.minStock ?? item.minStockAlert ?? 10);
  const vatRate = Number(item.vatRate ?? item.taxRate ?? 0);

  const unitProfit = sellingPrice - costPrice;
  const profitMarginPct =
    sellingPrice > 0
      ? Math.round(((sellingPrice - costPrice) / sellingPrice) * 1000) / 10
      : 0;
  const markupPct =
    costPrice > 0
      ? Math.round(((sellingPrice - costPrice) / costPrice) * 1000) / 10
      : 0;

  const totalCostValuation = currentStock * costPrice;
  const totalRetailValuation = currentStock * sellingPrice;

  const isOutOfStock = currentStock <= 0;
  const isLowStock = !isOutOfStock && currentStock <= minStock;

  const uniqueBranchesCount = new Set(
    batches
      .map((b: any) => b.branch?.name || b.branchName || b.branchId)
      .filter(Boolean),
  ).size;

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

  return (
    <div className="space-y-6 pb-16 py-4">
      {/* 1. Page Header (Breadcrumbs + Back Button) */}
      <PageHeader
        title={item.name || (isBangla ? "পণ্যের বিবরণ" : "Product Details")}
        subtitle={
          isBangla
            ? "পণ্যের সম্পূর্ণ পরিচিতি, মূল্য, স্টক ও ব্যাচ সংক্রান্ত তথ্য"
            : "Complete product identity, pricing tiers, stock valuation & batch details"
        }
        breadcrumbs={[
          { label: "Inventory", labelBn: "ইনভেন্টরি", href: "/inventory" },
          { label: "Products", labelBn: "পণ্য", href: "/inventory" },
          { label: item.name || "Details" },
        ]}
        showBack
        backAction={() => router.back()}
        fallbackHref="/inventory"
      />

      {/* 2. Product Identity Hero Card (Matches existing page layout with real product data) */}
      <Card className="border border-border/80 rounded-2xl bg-card shadow-sm overflow-hidden">
        <CardContent className="p-5 md:p-6">
          <div className="flex flex-col md:flex-row items-stretch gap-6">
            {/* Left Side: Product Image */}
            <div className="relative group w-full md:w-40 lg:w-48 min-h-[160px] md:min-h-0 self-stretch rounded-2xl overflow-hidden border border-border bg-muted/40 flex items-center justify-center shrink-0 shadow-inner transition-all hover:border-primary/50">
              <img
                src={item.imageUrl || item.image || "/images/image.png"}
                alt={item.name || "Product Image"}
                onError={(e) => {
                  const target = e.currentTarget;
                  if (!target.src.endsWith("/images/image.png")) {
                    target.src = "/images/image.png";
                  }
                }}
                className="h-full w-full object-cover rounded-2xl"
              />
            </div>

            {/* Right Side: Identity Details & Summary Cards */}
            <div className="flex-1 min-w-0 space-y-4 w-full">
              {/* Top Row: Brand, Name, Category, Status & Actions */}
              <div className="flex items-start justify-between pb-3.5 border-b border-border/40 gap-4 flex-wrap">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    {item.brand && (
                      <span className="text-xs font-semibold text-primary bg-primary/10 px-2.5 py-0.5 rounded-lg">
                        {isBangla ? "ব্র্যান্ড:" : "Brand:"} {item.brand}
                      </span>
                    )}
                    <Badge variant="outline" className="text-xs font-medium">
                      {categoryName}
                    </Badge>
                    <Badge
                      variant="outline"
                      className="text-xs font-medium uppercase tracking-wide"
                    >
                      {item.productType || "PRODUCT"}
                    </Badge>
                    <Badge
                      variant="outline"
                      className={cn(
                        "px-2.5 py-0.5 text-xs font-semibold",
                        item.status === "INACTIVE"
                          ? "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-300 dark:border-zinc-700"
                          : isOutOfStock
                            ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30"
                            : isLowStock
                              ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30"
                              : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800",
                      )}
                    >
                      {item.status === "INACTIVE"
                        ? isBangla
                          ? "নিষ্ক্রিয়"
                          : "Inactive"
                        : isOutOfStock
                          ? isBangla
                            ? "স্টক শেষ"
                            : "Out of Stock"
                          : isLowStock
                            ? isBangla
                              ? "স্টক কম"
                              : "Low Stock"
                            : item.status || "Active"}
                    </Badge>
                  </div>

                  <h2 className="text-xl md:text-2xl font-extrabold text-foreground tracking-tight">
                    {item.name}
                  </h2>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="outline"
                    onClick={() => setShowBatchesModal(true)}
                    className="h-9 px-3.5 text-xs font-semibold rounded-xl cursor-pointer flex items-center gap-1.5"
                  >
                    <Layers className="h-3.5 w-3.5 text-indigo-500" />
                    {isBangla ? "ব্যাচ দেখুন" : "View Batches"} (
                    {batches.length})
                  </Button>

                  <Button
                    onClick={() => router.push(`/inventory/edit/${item.id}`)}
                    className="bg-primary hover:bg-primary/90 text-primary-foreground h-9 px-3.5 text-xs font-semibold rounded-xl cursor-pointer flex items-center gap-1.5"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    {isBangla ? "এডিট পণ্য" : "Edit Product"}
                  </Button>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-9 w-9 border-input bg-background hover:bg-accent text-muted-foreground hover:text-foreground rounded-xl cursor-pointer shrink-0"
                      >
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      align="end"
                      className="w-48 bg-card border border-border rounded-xl"
                    >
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
                        className="text-xs font-medium cursor-pointer flex items-center py-2 px-3 text-red-600 dark:text-red-400 focus:text-red-600 focus:bg-red-50 dark:focus:bg-red-950/20"
                      >
                        <Trash2 className="h-3.5 w-3.5 mr-2 text-red-500" />
                        {isBangla ? "পণ্য মুছে ফেলুন" : "Delete Product"}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>

              {/* Bottom Row: Key Identifiers (Left) & 4 Summary KPI Cards (Right) */}
              <div className="flex flex-col xl:flex-row items-start xl:items-center justify-between gap-6">
                {/* Left Side: Barcode, SKU, Unit, Warranty & Description */}
                <div className="space-y-3 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-6 sm:gap-8">
                    {/* Barcode */}
                    <div className="space-y-1">
                      <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block">
                        {isBangla ? "বারকোড" : "Barcode"}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy("Barcode", item.barcode || "")
                        }
                        className="text-sm font-mono font-bold text-foreground hover:text-primary transition-colors flex items-center gap-1 cursor-pointer"
                        title="Click to copy"
                      >
                        {item.barcode || "—"}
                      </button>
                    </div>

                    {/* SKU Code */}
                    <div className="space-y-1">
                      <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block">
                        {isBangla ? "এসকেইউ (SKU)" : "SKU Code"}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy("SKU", item.sku || "")}
                        className="text-sm font-mono font-bold text-foreground hover:text-primary transition-colors flex items-center gap-1 cursor-pointer"
                        title="Click to copy"
                      >
                        {item.sku || "N/A"}
                      </button>
                    </div>

                    {/* Unit Measure */}
                    <div className="space-y-1">
                      <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block">
                        {isBangla ? "একক (Unit)" : "Unit"}
                      </span>
                      <p className="text-sm font-semibold text-foreground">
                        {unitName}
                      </p>
                    </div>

                    {/* Warranty */}
                    <div className="space-y-1">
                      <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block">
                        {isBangla ? "ওয়ারেন্টি" : "Warranty"}
                      </span>
                      <p className="text-sm font-semibold text-foreground">
                        {formatWarrantyLabel(item.warrantyDays, isBangla)}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {item.description ||
                      (isBangla
                        ? "এই পণ্যের জন্য কোনো অতিরিক্ত বিবরণ যুক্ত করা হয়নি।"
                        : "No additional description provided for this product.")}
                  </p>
                </div>

                {/* Right Side: 4 Quick Summary Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full xl:w-auto shrink-0">
                  {/* Total Stock */}
                  <div className="bg-muted/30 border border-border/40 rounded-2xl p-3.5 min-w-[130px] transition-all hover:bg-muted/40 hover:border-border/60">
                    <div className="flex justify-between items-start gap-2">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                        {isBangla ? "মোট স্টক" : "Total Stock"}
                      </span>
                      <Package className="h-4 w-4 text-primary shrink-0" />
                    </div>
                    <p className="text-xl font-extrabold text-foreground mt-1.5 tracking-tight">
                      {currentStock}{" "}
                      <span className="text-xs font-semibold text-muted-foreground">
                        {unitName}
                      </span>
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5 truncate">
                      {isBangla
                        ? `সর্বনিম্ন সীমা: ${minStock}`
                        : `Min alert: ${minStock} ${unitName}`}
                    </p>
                  </div>

                  {/* Selling Price */}
                  <div className="bg-muted/30 border border-border/40 rounded-2xl p-3.5 min-w-[130px] transition-all hover:bg-muted/40 hover:border-border/60">
                    <div className="flex justify-between items-start gap-2">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                        {isBangla ? "বিক্রয় মূল্য" : "Selling Price"}
                      </span>
                      <Tag className="h-4 w-4 text-emerald-500 shrink-0" />
                    </div>
                    <p className="text-xl font-extrabold text-foreground mt-1.5 tracking-tight">
                      {formatCurrency(sellingPrice)}
                    </p>
                    <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5 truncate">
                      {unitProfit >= 0
                        ? `+${formatCurrency(unitProfit)} (${profitMarginPct}%)`
                        : `${formatCurrency(unitProfit)}`}
                    </p>
                  </div>

                  {/* Cost Price */}
                  <div className="bg-muted/30 border border-border/40 rounded-2xl p-3.5 min-w-[130px] transition-all hover:bg-muted/40 hover:border-border/60">
                    <div className="flex justify-between items-start gap-2">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                        {isBangla ? "ক্রয় মূল্য" : "Avg Cost"}
                      </span>
                      <DollarSign className="h-4 w-4 text-amber-500 shrink-0" />
                    </div>
                    <p className="text-xl font-extrabold text-foreground mt-1.5 tracking-tight">
                      {formatCurrency(costPrice)}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5 truncate">
                      {isBangla ? "প্রতি একক খরচ" : "Unit Cost Price"}
                    </p>
                  </div>

                  {/* Batches */}
                  <div
                    onClick={() => setShowBatchesModal(true)}
                    className="bg-muted/30 border border-border/40 rounded-2xl p-3.5 min-w-[130px] transition-all hover:bg-muted/40 hover:border-primary/40 cursor-pointer"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                        {isBangla ? "ব্যাচসমূহ" : "Batches"}
                      </span>
                      <Layers className="h-4 w-4 text-indigo-500 shrink-0" />
                    </div>
                    <p className="text-xl font-extrabold text-foreground mt-1.5 tracking-tight">
                      {isBatchesLoading ? "..." : batches.length}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-0.5 truncate">
                      {uniqueBranchesCount > 0
                        ? isBangla
                          ? `${uniqueBranchesCount}টি শাখায় স্টক`
                          : `Across ${uniqueBranchesCount} branch(es)`
                        : isBangla
                          ? "ব্যাচ বিস্তারিত দেখুন"
                          : "Click to view batches"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 3. Detailed Product Information Grid (All Product Fields) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Card A: Pricing Tiers, Valuation & Profit Margin */}
        <Card className="border border-border/80 rounded-2xl bg-card shadow-sm overflow-hidden">
          <CardHeader className="p-5 pb-3.5 border-b border-border/40">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <DollarSign className="h-4 w-4" />
              </div>
              <div>
                <CardTitle className="text-sm font-bold text-foreground">
                  {isBangla
                    ? "মূল্য নির্ধারণ ও মুনাফা বিশ্লেষণ"
                    : "Pricing Tiers & Margin Analysis"}
                </CardTitle>
                <p className="text-[11px] text-muted-foreground">
                  {isBangla
                    ? "সকল মূল্য স্তর এবং স্টকের আর্থিক মূল্যায়ন"
                    : "All price tiers, tax & total stock valuation"}
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-5 space-y-3.5 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground font-medium">
                {isBangla ? "ক্রয় মূল্য (Cost Price)" : "Cost Price"}
              </span>
              <span className="font-mono font-bold text-sm text-foreground">
                {formatCurrency(costPrice)}
              </span>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground font-medium">
                {isBangla
                  ? "খুচরা বিক্রয় মূল্য (Selling Price)"
                  : "Selling Price (SRP)"}
              </span>
              <span className="font-mono font-bold text-sm text-emerald-600 dark:text-emerald-400">
                {formatCurrency(sellingPrice)}
              </span>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground font-medium">
                {isBangla
                  ? "পাইকারি মূল্য (Wholesale Price)"
                  : "Wholesale Price"}
              </span>
              <span className="font-mono font-semibold text-foreground">
                {wholesalePrice !== null && wholesalePrice > 0
                  ? formatCurrency(wholesalePrice)
                  : "—"}
              </span>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground font-medium">
                {isBangla ? "ভিআইপি মূল্য (VIP Price)" : "VIP Price"}
              </span>
              <span className="font-mono font-semibold text-foreground">
                {vipPrice !== null && vipPrice > 0
                  ? formatCurrency(vipPrice)
                  : "—"}
              </span>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground font-medium">
                {isBangla
                  ? "সর্বনিম্ন বিক্রয় মূল্য (Minimum Price)"
                  : "Minimum Selling Price"}
              </span>
              <span className="font-mono font-semibold text-foreground">
                {minimumPrice !== null && minimumPrice > 0
                  ? formatCurrency(minimumPrice)
                  : "—"}
              </span>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground font-medium">
                {isBangla ? "একক প্রতি সম্ভাব্য লাভ" : "Profit Per Unit"}
              </span>
              <span
                className={cn(
                  "font-mono font-bold",
                  unitProfit >= 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-rose-600 dark:text-rose-400",
                )}
              >
                {formatCurrency(unitProfit)} ({profitMarginPct}% margin ·{" "}
                {markupPct}% markup)
              </span>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground font-medium">
                {isBangla ? "ভ্যাট / ট্যাক্স ক্যাটাগরি" : "Tax / VAT Rate"}
              </span>
              <span className="font-semibold text-foreground">
                {taxCategoryName} {vatRate > 0 ? `(${vatRate}%)` : ""}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <div className="rounded-xl bg-muted/40 border border-border/50 p-3">
                <span className="text-[10px] font-semibold uppercase text-muted-foreground block">
                  {isBangla ? "মোট ক্রয় মূল্যায়ন" : "Stock Cost Value"}
                </span>
                <span className="text-sm font-extrabold font-mono text-foreground mt-1 block">
                  {formatCurrency(totalCostValuation)}
                </span>
              </div>
              <div className="rounded-xl bg-emerald-500/5 border border-emerald-500/20 p-3">
                <span className="text-[10px] font-semibold uppercase text-emerald-700 dark:text-emerald-400 block">
                  {isBangla ? "মোট বিক্রয় মূল্যায়ন" : "Stock Retail Value"}
                </span>
                <span className="text-sm font-extrabold font-mono text-emerald-600 dark:text-emerald-400 mt-1 block">
                  {formatCurrency(totalRetailValuation)}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card B: Stock Level, Tracking & Expiry Rules */}
        <Card className="border border-border/80 rounded-2xl bg-card shadow-sm overflow-hidden">
          <CardHeader className="p-5 pb-3.5 border-b border-border/40">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                <Boxes className="h-4 w-4" />
              </div>
              <div>
                <CardTitle className="text-sm font-bold text-foreground">
                  {isBangla
                    ? "স্টক, ট্র্যাকিং ও মেয়াদ"
                    : "Inventory & Tracking Rules"}
                </CardTitle>
                <p className="text-[11px] text-muted-foreground">
                  {isBangla
                    ? "স্টক সতর্কতা, ব্যাচ ও মেয়াদ উত্তীর্ণের নিয়ম"
                    : "Stock thresholds, batch tracking & dates"}
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-5 space-y-3.5 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground font-medium">
                {isBangla ? "বর্তমান স্টক (Current Stock)" : "Current Stock"}
              </span>
              <span className="font-mono font-bold text-sm text-foreground">
                {currentStock} {unitName}
              </span>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground font-medium">
                {isBangla
                  ? "সর্বনিম্ন স্টক সতর্কতা সীমা"
                  : "Minimum Stock Alert Level"}
              </span>
              <span className="font-mono font-semibold text-foreground">
                {minStock} {unitName}
              </span>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground font-medium">
                {isBangla
                  ? "কম স্টক অ্যালার্ট (Low Stock Alert)"
                  : "Low Stock Alert Enabled"}
              </span>
              <Badge
                variant="outline"
                className={cn(
                  "text-[11px]",
                  item.lowStockAlert
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                    : "text-muted-foreground",
                )}
              >
                {item.lowStockAlert
                  ? isBangla
                    ? "চালু (Yes)"
                    : "Enabled"
                  : isBangla
                    ? "বন্ধ (No)"
                    : "Disabled"}
              </Badge>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground font-medium">
                {isBangla ? "ব্যাচ ট্র্যাকিং (Track Batch)" : "Batch Tracking"}
              </span>
              <Badge
                variant="outline"
                className={cn(
                  "text-[11px]",
                  item.trackBatch
                    ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20"
                    : "text-muted-foreground",
                )}
              >
                {item.trackBatch
                  ? isBangla
                    ? "চালু (Yes)"
                    : "Enabled"
                  : isBangla
                    ? "বন্ধ (No)"
                    : "Disabled"}
              </Badge>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground font-medium">
                {isBangla
                  ? "মেয়াদ ট্র্যাকিং (Track Expiry)"
                  : "Expiry Date Tracking"}
              </span>
              <Badge
                variant="outline"
                className={cn(
                  "text-[11px]",
                  item.trackExpiry
                    ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                    : "text-muted-foreground",
                )}
              >
                {item.trackExpiry
                  ? isBangla
                    ? "চালু (Yes)"
                    : "Enabled"
                  : isBangla
                    ? "বন্ধ (No)"
                    : "Disabled"}
              </Badge>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground font-medium">
                {isBangla
                  ? "উৎপাদন তারিখ (Manufacture Date)"
                  : "Manufacture Date"}
              </span>
              <span className="font-semibold text-foreground">
                {formatDateSafe(item.manufactureDate)}
              </span>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground font-medium">
                {isBangla
                  ? "মেয়াদ উত্তীর্ণের তারিখ (Expiry Date)"
                  : "Expiry Date"}
              </span>
              <span className="font-semibold text-foreground">
                {formatDateSafe(item.expiryDate)}
              </span>
            </div>

            <div className="flex items-center justify-between py-1.5">
              <span className="text-muted-foreground font-medium">
                {isBangla ? "ওয়ারেন্টি সময়কাল" : "Warranty Period"}
              </span>
              <span className="font-semibold text-foreground">
                {formatWarrantyLabel(item.warrantyDays, isBangla)}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Card C: Classification, Identifiers & Audit Metadata */}
        <Card className="border border-border/80 rounded-2xl bg-card shadow-sm overflow-hidden">
          <CardHeader className="p-5 pb-3.5 border-b border-border/40">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <FileText className="h-4 w-4" />
              </div>
              <div>
                <CardTitle className="text-sm font-bold text-foreground">
                  {isBangla
                    ? "পণ্যের শ্রেণিবিন্যাস ও মেটাডেটা"
                    : "Product Specifications & Metadata"}
                </CardTitle>
                <p className="text-[11px] text-muted-foreground">
                  {isBangla
                    ? "আইডি, ক্যাটাগরি, ব্র্যান্ড ও তৈরির সময়কাল"
                    : "System identifiers, category, brand & timestamps"}
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-5 space-y-3.5 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-border/40 gap-4">
              <span className="text-muted-foreground font-medium shrink-0">
                {isBangla ? "পণ্য আইডি (Product ID)" : "Product ID"}
              </span>
              <button
                type="button"
                onClick={() => handleCopy("Product ID", item.id)}
                className="font-mono text-[11px] font-semibold text-foreground hover:text-primary truncate cursor-pointer"
                title={item.id}
              >
                {item.id}
              </button>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground font-medium">
                {isBangla ? "ক্যাটাগরি (Category)" : "Category"}
              </span>
              <span className="font-semibold text-foreground">
                {categoryName}
              </span>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground font-medium">
                {isBangla ? "ব্র্যান্ড (Brand)" : "Brand"}
              </span>
              <span className="font-semibold text-foreground">
                {item.brand || "—"}
              </span>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground font-medium">
                {isBangla ? "পণ্যের ধরন (Product Type)" : "Product Type"}
              </span>
              <Badge variant="outline" className="text-[11px] font-semibold">
                {item.productType || "PRODUCT"}
              </Badge>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground font-medium">
                {isBangla ? "একক (Unit)" : "Unit of Measure"}
              </span>
              <span className="font-semibold text-foreground">{unitName}</span>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground font-medium">
                {isBangla ? "এসকেইউ (SKU)" : "SKU Code"}
              </span>
              <span className="font-mono font-semibold text-foreground">
                {item.sku || "—"}
              </span>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground font-medium">
                {isBangla ? "বারকোড (Barcode)" : "Barcode"}
              </span>
              <span className="font-mono font-semibold text-foreground">
                {item.barcode || "—"}
              </span>
            </div>

            <div className="flex items-center justify-between py-1.5 border-b border-border/40">
              <span className="text-muted-foreground font-medium">
                {isBangla ? "যুক্ত করার তারিখ" : "Created At"}
              </span>
              <span className="font-medium text-foreground">
                {formatDateSafe(item.createdAt, "dd MMM yyyy, hh:mm a")}
              </span>
            </div>

            <div className="flex items-center justify-between py-1.5">
              <span className="text-muted-foreground font-medium">
                {isBangla ? "সর্বশেষ আপডেট" : "Last Updated"}
              </span>
              <span className="font-medium text-foreground">
                {formatDateSafe(
                  item.updatedAt || item.createdAt,
                  "dd MMM yyyy, hh:mm a",
                )}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 4. Product Batches & Branch Stock Table */}
      <Card className="border border-border/80 rounded-2xl bg-card shadow-sm overflow-hidden">
        <CardHeader className="p-5 border-b border-border/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <Layers className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-sm font-bold text-foreground">
                {isBangla
                  ? `ব্যাচ ও শাখাভিত্তিক স্টক (${batches.length})`
                  : `Product Batches & Stock Lots (${batches.length})`}
              </CardTitle>
              <p className="text-[11px] text-muted-foreground">
                {isBangla
                  ? "এই পণ্যের সকল ব্যাচ, শাখা, ক্রয়মূল্য এবং অবশিষ্ট স্টকের তালিকা"
                  : "Batch numbers, branch locations, unit cost, expiry dates & remaining stock"}
              </p>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowBatchesModal(true)}
            className="rounded-xl text-xs font-semibold h-8 px-3 cursor-pointer"
          >
            {isBangla ? "ব্যাচ ম্যানেজমেন্ট খুলুন" : "Manage Batches"}
            <ArrowUpRight className="h-3.5 w-3.5 ml-1" />
          </Button>
        </CardHeader>

        <CardContent className="p-0">
          {isBatchesLoading ? (
            <div className="p-8 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              {isBangla ? "ব্যাচ লোড হচ্ছে..." : "Loading batches..."}
            </div>
          ) : batches.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <Layers className="h-8 w-8 text-muted-foreground/40 mx-auto" />
              <p className="text-xs font-semibold text-foreground">
                {isBangla
                  ? "কোনো আলাদা ব্যাচ পাওয়া যায়নি"
                  : "No individual batches recorded"}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {isBangla
                  ? `মোট স্টক: ${currentStock} ${unitName}`
                  : `Current global stock: ${currentStock} ${unitName}`}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/50 text-muted-foreground font-semibold uppercase border-b border-border/40">
                  <tr>
                    <th className="px-5 py-3">
                      {isBangla ? "ব্যাচ নং" : "Batch No"}
                    </th>
                    <th className="px-5 py-3">
                      {isBangla ? "শাখা" : "Branch"}
                    </th>
                    <th className="px-5 py-3 text-right">
                      {isBangla ? "প্রাথমিক স্টক" : "Initial Qty"}
                    </th>
                    <th className="px-5 py-3 text-right">
                      {isBangla ? "বর্তমান স্টক" : "Remaining Qty"}
                    </th>
                    <th className="px-5 py-3 text-right">
                      {isBangla ? "ক্রয় মূল্য" : "Cost Price"}
                    </th>
                    <th className="px-5 py-3 text-right">
                      {isBangla ? "বিক্রয় মূল্য" : "Selling Price"}
                    </th>
                    <th className="px-5 py-3">
                      {isBangla ? "মেয়াদ" : "Expiry Date"}
                    </th>
                    <th className="px-5 py-3">
                      {isBangla ? "তারিখ" : "Created"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {batches.map((b: any, index: number) => {
                    const batchNo =
                      b.batchNumber || b.batchId || b.id || `#${index + 1}`;
                    const branchName =
                      b.branch?.name ||
                      b.branchName ||
                      b.branchId ||
                      (isBangla ? "প্রধান শাখা" : "Main Branch");
                    const initialQty =
                      b.initialQty ??
                      b.initialQuantity ??
                      b.quantity ??
                      currentStock;
                    const remainingQty =
                      b.remainingQty ?? b.quantity ?? currentStock;
                    const bCost = b.costPrice ?? costPrice;
                    const bSell = b.sellingPrice ?? sellingPrice;

                    return (
                      <tr
                        key={b.id || index}
                        className="hover:bg-muted/30 transition-colors"
                      >
                        <td className="px-5 py-3 font-mono font-bold text-foreground">
                          {batchNo}
                        </td>
                        <td className="px-5 py-3 font-medium text-foreground">
                          {branchName}
                        </td>
                        <td className="px-5 py-3 text-right font-mono text-muted-foreground">
                          {initialQty} {unitName}
                        </td>
                        <td className="px-5 py-3 text-right font-mono font-bold text-foreground">
                          {remainingQty} {unitName}
                        </td>
                        <td className="px-5 py-3 text-right font-mono">
                          {formatCurrency(Number(bCost || 0))}
                        </td>
                        <td className="px-5 py-3 text-right font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                          {formatCurrency(Number(bSell || 0))}
                        </td>
                        <td className="px-5 py-3 text-muted-foreground">
                          {formatDateSafe(b.expiryDate || item.expiryDate)}
                        </td>
                        <td className="px-5 py-3 text-muted-foreground">
                          {formatDateSafe(b.createdAt || b.receivedDate)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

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
            {/* <p className=" text-wrap"> */}
            {isBangla
              ? `আপনি কি নিশ্চিত যে "${item.name}" পণ্যটি মুছে ফেলতে চান? এই কাজটি বাতিল করা যাবে না।`
              : `Are you sure you want to delete "${item.name}"? This action cannot be undone.`}
            {/* </p> */}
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
