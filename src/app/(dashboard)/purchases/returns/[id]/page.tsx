// Hello Khata OS - Purchase Return Details View Page
// হ্যালো খাতা - ক্রয় ফেরত বিবরণ পেজ

"use client";

import { useMemo, Suspense, Fragment } from "react";
import { useRouter, useParams } from "next/navigation";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/common";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Loader2,
  Printer,
  Calendar as CalendarIcon,
  Banknote,
  CreditCard,
  Smartphone,
  Receipt,
  ImageIcon,
  ArrowLeft,
  User,
  Phone,
  Package,
  RotateCcw,
  Store,
  Building2,
  ExternalLink,
} from "lucide-react";
import { useCurrency, useAppTranslation } from "@/hooks/useAppTranslation";
import { useGetPurchaseReturnById } from "@/hooks/api/useReturns";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const METHODS = [
  {
    id: "cash",
    label: "Cash",
    icon: Banknote,
    accent: "var(--emerald-500)",
    colorClass: "text-emerald-600 dark:text-emerald-400",
    bgClass: "bg-emerald-500/10",
    borderClass: "border-emerald-500/20",
  },
  {
    id: "bank",
    label: "Bank/Card",
    icon: CreditCard,
    accent: "var(--blue-500)",
    colorClass: "text-blue-600 dark:text-blue-400",
    bgClass: "bg-blue-500/10",
    borderClass: "border-blue-500/20",
  },
  {
    id: "mobile_banking",
    label: "Mobile Banking",
    icon: Smartphone,
    accent: "var(--orange-500)",
    colorClass: "text-orange-600 dark:text-orange-400",
    bgClass: "bg-orange-500/10",
    borderClass: "border-orange-500/20",
  },
];

const statusConfig: Record<
  string,
  { label: string; labelBn: string; color: string }
> = {
  completed: {
    label: "Completed",
    labelBn: "সম্পন্ন",
    color:
      "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  },
  pending: {
    label: "Pending",
    labelBn: "অপেক্ষমান",
    color:
      "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  },
  approved: {
    label: "Approved",
    labelBn: "অনুমোদিত",
    color: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
  },
  rejected: {
    label: "Rejected",
    labelBn: "বাতিল",
    color: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
  },
  refunded: {
    label: "Refunded",
    labelBn: "রিফান্ডেড",
    color:
      "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20",
  },
  processing: {
    label: "Processing",
    labelBn: "প্রক্রিয়াধীন",
    color:
      "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20",
  },
  cancelled: {
    label: "Cancelled",
    labelBn: "বাতিল",
    color: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
  },
};

function PurchaseReturnDetailsContent() {
  const router = useRouter();
  const params = useParams();
  const id = (params?.id as string) || "";

  const { isBangla } = useAppTranslation();
  const { formatCurrency } = useCurrency();

  // Fetch Purchase Return details from API
  const { data: apiReturnData, isLoading } = useGetPurchaseReturnById(id);

  const returnDetails = useMemo(() => {
    const data = apiReturnData?.data || apiReturnData || {};
    const purchase = data.purchase || {};
    const supplier = data.supplier || purchase.supplier || {};

    const items = (data.items || []).map((item: any) => {
      const unit =
        typeof item?.unit === "object"
          ? item?.unit?.symbol || item?.unit?.name || "pcs"
          : typeof item?.item?.unit === "object"
            ? item?.item?.unit?.symbol || item?.item?.unit?.name || "pcs"
            : item?.unit || item?.item?.unit || "pcs";

      return {
        id: item.id || item.purchaseItemId,
        itemName: item.itemName || item.item?.name || item.name || "Product",
        sku: item.sku || item.item?.sku || "—",
        batchNo: item.batchNo || item.batch?.batchNo || item.batchNumber || "",
        unitCost: Number(item.unitCost ?? item.unitPrice ?? item.rate ?? 0),
        taxPercent: Number(item.taxPercent ?? item.taxRate ?? item.tax ?? 0),
        quantity: Number(item.quantity ?? 0),
        maxQuantity: Number(
          item.maxQuantity ?? item.purchaseQuantity ?? item.quantity ?? 0,
        ),
        unit,
        returnType: item.returnType || "refund",
        reason: item.reason || "damaged",
        total: Number(
          item.total ?? item.quantity * (item.unitCost ?? item.unitPrice ?? 0),
        ),
        imageUrl: item.imageUrl || item.item?.imageUrl || "",
      };
    });

    const subtotal =
      data.subtotal != null
        ? Number(data.subtotal)
        : items.reduce(
            (sum: number, item: any) => sum + item.quantity * item.unitCost,
            0,
          );

    const taxAmount =
      data.tax != null
        ? Number(data.tax)
        : items.reduce(
            (sum: number, item: any) =>
              sum +
              (item.quantity * item.unitCost * (item.taxPercent || 0)) / 100,
            0,
          );

    const additionalCharges = Number(
      data.additionalCharges ?? data.shippingAdjustment ?? 0,
    );
    const grandTotal =
      data.total != null
        ? Number(data.total)
        : subtotal + taxAmount + additionalCharges;

    const rawReturnDate = data.returnDate || data.createdAt;
    const formattedReturnDate = (() => {
      if (!rawReturnDate) return "—";
      const parsed = new Date(rawReturnDate);
      return !isNaN(parsed.getTime()) ? format(parsed, "dd MMM yyyy") : "—";
    })();

    const rawPurchaseDate = purchase.createdAt || data.purchaseDate;
    const formattedPurchaseDate = (() => {
      if (!rawPurchaseDate) return "—";
      const parsed = new Date(rawPurchaseDate);
      return !isNaN(parsed.getTime()) ? format(parsed, "dd MMM yyyy") : "—";
    })();

    const returnNo =
      data.returnNo ||
      data.returnInvoiceNo ||
      data.invoiceNo ||
      (id ? `RET-${id.slice(-6)}` : "—");
    const purchaseInvoiceNo =
      purchase.grnNo || purchase.invoiceNo || data.purchaseInvoiceNo || "—";
    const purchaseId = data.purchaseId || purchase.id || "";

    const supplierName =
      supplier.name ||
      data.supplierName ||
      (isBangla ? "সাধারণ সরবরাহকারী" : "General Supplier");
    const supplierPhone = supplier.phone || data.supplierPhone || "";

    const branchName =
      data.branchName ||
      data.branch?.name ||
      purchase.branchName ||
      purchase.branch?.name ||
      (isBangla ? "প্রধান শাখা" : "Main Branch");
    const creatorName =
      data.user?.name ||
      purchase.user?.name ||
      (isBangla ? "অ্যাডমিন" : "Admin");

    const statusKey = (data.status || "completed").toLowerCase();
    const status = statusConfig[statusKey] || statusConfig.completed;

    return {
      id: data.id || id,
      returnNo,
      purchaseId,
      purchaseInvoiceNo,
      purchaseDate: formattedPurchaseDate,
      purchaseTotal: Number(purchase.total || 0),
      purchasePaid: Number(purchase.paidAmount || 0),
      purchaseDue: Number(purchase.dueAmount || 0),
      supplierName,
      supplierPhone,
      supplierBalance: Number(supplier.currentBalance ?? 0),
      returnDate: formattedReturnDate,
      status,
      branchName,
      creatorName,
      items,
      subtotal,
      taxAmount,
      additionalCharges,
      grandTotal,
      refundMethod: data.refundMethod || data.paymentMethod || "cash",
      accountId: data.accountId || data.account?.id || "",
      accountName: data.account?.name || data.accountName || "",
      refundAmount:
        data.refundAmount != null ? Number(data.refundAmount) : grandTotal,
      notes: data.notes || "",
      invoiceImage:
        data.invoiceImage || data.imageUrl || data.uploadedImage || "",
    };
  }, [apiReturnData, id, isBangla]);

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-xs text-muted-foreground">
          {isBangla
            ? "ক্রয় ফেরত বিবরণ লোড হচ্ছে..."
            : "Loading purchase return details..."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6 pb-24 lg:pb-6">
      {/* Top Header Section */}
      <PageHeader
        title={
          isBangla
            ? `ক্রয় ফেরত #${returnDetails.returnNo}`
            : `Purchase Return #${returnDetails.returnNo}`
        }
        showBack
        fallbackHref="/purchases/returns"
      />

      {/* ========================================================= */}
      {/* 1. METADATA CARDS: DESKTOP & MOBILE VIEWS                 */}
      {/* ========================================================= */}

      {/* Desktop Metadata Card (md and up) */}
      <div className="hidden md:block bg-card dark:bg-zinc-900/20 border border-border rounded-xl p-5 space-y-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
          <div className="flex items-center gap-2">
            <RotateCcw className="h-4 w-4 text-primary shrink-0" />
            <span className="text-[13px] font-bold text-foreground">
              {isBangla
                ? "ক্রয় ফেরত সংক্রান্ত তথ্য এবং মেটাডেটা"
                : "Purchase Return Information & Metadata"}
            </span>
          </div>
          <div
            className={cn(
              "flex items-center gap-1.5 border px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
              returnDetails.status.color,
            )}
          >
            <div className="h-1.5 w-1.5 rounded-full bg-current" />
            {isBangla
              ? returnDetails.status.labelBn
              : returnDetails.status.label}
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Return Invoice No */}
          <div className="space-y-1.5">
            <Label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
              {isBangla ? "রিটার্ন ইনভয়েস নং" : "Return Invoice No"}
            </Label>
            <div className="h-10 bg-muted/40 dark:bg-[#1a1d27] border border-border dark:border-white/5 rounded-lg flex items-center px-3.5">
              <span className="text-primary dark:text-indigo-400 font-bold text-xs font-mono">
                {returnDetails.returnNo}
              </span>
            </div>
          </div>

          {/* Return Date */}
          <div className="space-y-1.5">
            <Label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
              {isBangla ? "ফেরতের তারিখ" : "Return Date"}
            </Label>
            <div className="h-10 bg-muted/40 dark:bg-[#1a1d27] border border-border dark:border-white/5 rounded-lg flex items-center justify-between px-3.5">
              <span className="text-foreground font-semibold text-xs">
                {returnDetails.returnDate}
              </span>
              <CalendarIcon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            </div>
          </div>

          {/* Original Purchase Invoice */}
          <div className="space-y-1.5">
            <Label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
              {isBangla ? "মূল ক্রয় ইনভয়েস" : "Original Purchase"}
            </Label>
            <div className="h-10 bg-muted/40 dark:bg-[#1a1d27] border border-border dark:border-white/5 rounded-lg flex items-center justify-between px-3.5">
              <span className="text-foreground font-semibold text-xs font-mono truncate">
                {returnDetails.purchaseInvoiceNo}
              </span>
              {returnDetails.purchaseId && (
                <button
                  type="button"
                  onClick={() =>
                    router.push(`/purchases/${returnDetails.purchaseId}`)
                  }
                  className="text-primary hover:text-primary/80 transition-colors ml-1 shrink-0"
                  title={isBangla ? "ক্রয় দেখুন" : "View Purchase"}
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Supplier */}
          <div className="space-y-1.5">
            <Label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
              {isBangla ? "সরবরাহকারী" : "Supplier"}
            </Label>
            <div className="h-10 bg-muted/40 dark:bg-[#1a1d27] border border-border dark:border-white/5 rounded-lg flex items-center px-3.5">
              <span className="text-foreground font-semibold text-xs truncate">
                {returnDetails.supplierName}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Metadata Card (< md) */}
      <div className="md:hidden bg-card dark:bg-[#151b27] border border-border/70 dark:border-[#1e2738] rounded-xl p-3.5 shadow-2xs space-y-3">
        {/* Top Header Row: Return No + Date & Status */}
        <div className="flex items-center justify-between gap-2 border-b border-border/50 pb-2.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <RotateCcw className="h-4 w-4 text-primary shrink-0" />
            <span className="font-mono text-xs font-bold text-foreground truncate">
              {returnDetails.returnNo}
            </span>
            <span className="text-muted-foreground/40 text-[10px]">•</span>
            <span className="text-[10px] text-muted-foreground shrink-0">
              {returnDetails.returnDate}
            </span>
          </div>

          <span
            className={cn(
              "inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0",
              returnDetails.status.color,
            )}
          >
            <span className="h-1 w-1 rounded-full bg-current" />
            {isBangla
              ? returnDetails.status.labelBn
              : returnDetails.status.label}
          </span>
        </div>

        {/* Original Purchase Reference Bar */}
        <div className="p-2.5 rounded-lg bg-muted/30 dark:bg-[#111622] border border-border/40 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold flex items-center gap-1">
              <Receipt className="h-3 w-3 text-primary" />
              {isBangla ? "মূল ইনভয়েস" : "Original Invoice"}
            </span>
            <div className="flex items-center gap-1 font-mono font-bold text-foreground text-xs">
              <span>{returnDetails.purchaseInvoiceNo}</span>
              {returnDetails.purchaseId && (
                <button
                  type="button"
                  onClick={() =>
                    router.push(`/purchases/${returnDetails.purchaseId}`)
                  }
                  className="text-primary hover:text-primary/80 transition-colors p-0.5 cursor-pointer"
                  title={isBangla ? "ক্রয় দেখুন" : "View Purchase"}
                >
                  <ExternalLink className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>

          {returnDetails.purchaseTotal > 0 && (
            <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/30 text-[11px]">
              <span className="text-muted-foreground">
                {isBangla ? "মোট:" : "Total:"}{" "}
                <strong className="text-foreground font-mono">
                  {formatCurrency(returnDetails.purchaseTotal)}
                </strong>
              </span>
              <span className="text-emerald-600 dark:text-emerald-400 font-mono">
                {isBangla ? "পরিশোধিত:" : "Paid:"}{" "}
                {formatCurrency(returnDetails.purchasePaid)}
              </span>
              {returnDetails.purchaseDue > 0 && (
                <span className="text-rose-500 font-mono">
                  {isBangla ? "বাকি:" : "Due:"}{" "}
                  {formatCurrency(returnDetails.purchaseDue)}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Supplier Banner */}
        <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-muted/20 border border-border/40">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <User className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                {isBangla ? "সরবরাহকারী" : "Supplier"}
              </p>
              <h4 className="text-xs font-bold text-foreground truncate">
                {returnDetails.supplierName}
              </h4>
            </div>
          </div>
          {returnDetails.supplierPhone && (
            <a
              href={`tel:${returnDetails.supplierPhone}`}
              className="inline-flex items-center gap-1 text-[11px] font-mono text-primary bg-primary/10 hover:bg-primary/20 px-2 py-1 rounded-md shrink-0 transition-colors"
            >
              <Phone className="h-3 w-3" />
              <span>{returnDetails.supplierPhone}</span>
            </a>
          )}
        </div>

        {/* Branch & Handled By Grid */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="p-2.5 rounded-lg bg-muted/20 border border-border/40 space-y-0.5">
            <span className="text-[10px] text-muted-foreground font-medium flex items-center gap-1">
              <Store className="h-3 w-3 text-primary shrink-0" />
              {isBangla ? "শাখা" : "Branch"}
            </span>
            <p className="text-xs font-semibold text-foreground truncate">
              {returnDetails.branchName}
            </p>
          </div>

          <div className="p-2.5 rounded-lg bg-muted/20 border border-border/40 space-y-0.5">
            <span className="text-[10px] text-muted-foreground font-medium flex items-center gap-1">
              <User className="h-3 w-3 text-primary shrink-0" />
              {isBangla ? "দায়িত্বপ্রাপ্ত" : "Handled By"}
            </span>
            <p className="text-xs font-semibold text-foreground truncate">
              {returnDetails.creatorName}
            </p>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* MAIN RESPONSIVE GRID LAYOUT                              */}
      {/* ========================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Form Content (9 Columns wide on Desktop) */}
        <div className="col-span-1 lg:col-span-9 space-y-4 md:space-y-6">
          {/* Returned Items Card */}
          <div className="bg-card dark:bg-zinc-900/20 border border-border rounded-xl p-4 md:p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-primary shrink-0" />
                <span className="text-sm font-semibold text-foreground">
                  {isBangla
                    ? "ফেরতকৃত পণ্য ও বিবরণ"
                    : "Returned Items & Details"}
                </span>
              </div>
              <span className="text-xs font-semibold text-muted-foreground bg-muted/50 px-2 py-0.5 rounded-full">
                {returnDetails.items.length} {isBangla ? "টি আইটেম" : "items"}
              </span>
            </div>

            {/* Desktop Table View (md and up) */}
            <div className="hidden md:block overflow-x-auto border border-border rounded-lg">
              <table className="w-full border-collapse text-left text-xs min-w-[720px]">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-muted-foreground font-semibold">
                    <th className="px-3 py-3 w-[4%] text-center">#</th>
                    <th className="px-4 py-3 w-[26%]">
                      {isBangla ? "আইটেম বিবরণ" : "Item & SKU"}
                    </th>
                    <th className="px-3 py-3 text-right">
                      {isBangla ? "ক্রয় দর" : "Price"}
                    </th>
                    <th className="px-3 py-3 text-center">
                      {isBangla ? "ট্যাক্স (%)" : "Tax (%)"}
                    </th>
                    <th className="px-3 py-3 text-center">
                      {isBangla ? "ক্রয় পরিমাণ" : "Purchase Qty"}
                    </th>
                    <th className="px-4 py-3 text-center">
                      {isBangla ? "ফেরত পরিমাণ" : "Return Qty"}
                    </th>
                    <th className="px-3 py-3">
                      {isBangla ? "ফেরত টাইপ" : "Return Type"}
                    </th>
                    <th className="px-3 py-3">
                      {isBangla ? "কারণ" : "Reason"}
                    </th>
                    <th className="px-3 py-3 text-right">
                      {isBangla ? "মোট" : "Total"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {returnDetails.items.map((item: any, idx: number) => (
                    <tr
                      key={item.id || idx}
                      className="hover:bg-muted/30 transition-colors"
                    >
                      <td className="px-3 py-3.5 font-semibold text-amber-600 dark:text-amber-500/80 align-middle text-center">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3.5 align-middle">
                        <div className="flex items-center gap-3">
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt={item.itemName}
                              className="h-8 w-8 rounded object-cover border border-border shrink-0"
                            />
                          ) : (
                            <div className="h-8 w-8 rounded bg-muted/60 flex items-center justify-center border border-border/60 shrink-0 text-muted-foreground">
                              <Package className="h-4 w-4" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <p className="font-semibold text-foreground text-xs leading-tight truncate cursor-pointer hover:text-primary transition-colors max-w-[180px]">
                                  {item.itemName}
                                </p>
                              </TooltipTrigger>
                              <TooltipContent
                                side="top"
                                className="max-w-[250px]"
                              >
                                <p className="text-xs">{item.itemName}</p>
                              </TooltipContent>
                            </Tooltip>
                            {item.sku && item.sku !== "—" && (
                              <p className="text-[10px] text-muted-foreground font-mono mt-0.5">
                                SKU: {item.sku}
                              </p>
                            )}
                            {item.batchNo && (
                              <span className="inline-block mt-0.5 text-[9px] bg-muted/60 text-muted-foreground px-1.5 py-0.5 rounded font-mono">
                                Batch: {item.batchNo}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3.5 align-middle text-right font-medium text-foreground font-mono">
                        {formatCurrency(item.unitCost)}
                      </td>
                      <td className="px-3 py-3.5 align-middle text-center text-muted-foreground font-semibold">
                        {item.taxPercent || 0}%
                      </td>
                      <td className="px-3 py-3.5 align-middle text-center text-muted-foreground font-medium">
                        {item.maxQuantity || item.quantity} {item.unit}
                      </td>
                      <td className="px-4 py-3.5 align-middle text-center">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-primary/10 text-primary font-bold text-xs">
                          {item.quantity} {item.unit}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 align-middle">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-muted/50 border border-border text-xs font-semibold text-foreground capitalize">
                          {item.returnType}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 align-middle">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-muted/50 border border-border text-xs text-muted-foreground capitalize">
                          {item.reason}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 align-middle text-right font-bold text-primary font-mono text-xs">
                        {formatCurrency(item.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile View Item Cards (< md) */}
            <div className="md:hidden space-y-2.5">
              {returnDetails.items.map((item: any, idx: number) => (
                <div
                  key={item.id || idx}
                  className="p-3 rounded-xl bg-card dark:bg-[#151b27] border border-border/70 dark:border-[#1e2738] shadow-2xs space-y-2"
                >
                  {/* Top Row: Thumbnail + Item Name + Total */}
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.itemName}
                          className="h-10 w-10 rounded-lg object-cover border border-border shrink-0"
                        />
                      ) : (
                        <div className="h-10 w-10 rounded-lg bg-muted/60 dark:bg-muted/30 border border-border/60 flex items-center justify-center shrink-0 text-muted-foreground">
                          <Package className="h-5 w-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-foreground leading-tight truncate">
                          {item.itemName}
                        </p>
                        <p className="text-[10px] text-muted-foreground font-mono mt-0.5">
                          {item.sku && item.sku !== "—"
                            ? `SKU: ${item.sku} • `
                            : ""}
                          {item.unit}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-xs font-bold font-mono text-primary">
                        {formatCurrency(item.total)}
                      </span>
                      {item.taxPercent > 0 && (
                        <p className="text-[9px] text-muted-foreground">
                          +{item.taxPercent}% {isBangla ? "ট্যাক্স" : "tax"}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Middle Row: Rate & Quantity Info */}
                  <div className="flex items-center justify-between text-xs text-muted-foreground pt-1.5 border-t border-border/40">
                    <div className="text-[11px] font-medium">
                      <span>
                        {item.quantity} {item.unit} ×{" "}
                        {formatCurrency(item.unitCost)}
                      </span>
                      <span className="text-muted-foreground/50 mx-1.5">•</span>
                      <span>
                        {isBangla ? "ক্রয়:" : "Purchased:"}{" "}
                        {item.maxQuantity || item.quantity} {item.unit}
                      </span>
                    </div>

                    <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-primary/10 text-primary font-bold text-xs">
                      {isBangla ? "ফেরত:" : "Return:"} {item.quantity}{" "}
                      {item.unit}
                    </span>
                  </div>

                  {/* Badges Row: Return Type, Reason, Batch */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[9px] bg-muted/60 border border-border px-2 py-0.5 rounded text-foreground font-medium capitalize">
                      {item.returnType}
                    </span>
                    <span className="text-[9px] bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded font-medium capitalize">
                      {item.reason}
                    </span>
                    {item.batchNo && (
                      <span className="text-[9px] bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 px-1.5 py-0.5 rounded font-mono font-medium">
                        Batch: {item.batchNo}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom Subtotal Bar */}
            <div className="flex justify-end items-center pt-2 border-t border-border">
              <div className="flex items-center gap-4 text-xs">
                <span className="text-muted-foreground font-semibold">
                  {isBangla ? "আইটেম উপমোট পরিমাণ" : "Return Subtotal"}
                </span>
                <span className="font-bold text-foreground text-sm font-mono">
                  {formatCurrency(returnDetails.subtotal)}
                </span>
              </div>
            </div>
          </div>

          {/* Notes & Invoice Image Card */}
          <div className="bg-card dark:bg-zinc-900/20 border border-border rounded-xl p-4 md:p-5 shadow-xs space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Remarks/Notes */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-foreground">
                  {isBangla
                    ? "মন্তব্য বা বিশেষ নির্দেশনা"
                    : "Remarks or Special Notes"}
                </Label>
                <div className="bg-muted/30 dark:bg-background/50 border border-border rounded-lg p-3 text-xs text-muted-foreground min-h-[80px]">
                  {returnDetails.notes ||
                    (isBangla
                      ? "কোনো বিশেষ মন্তব্য নেই"
                      : "No special remarks")}
                </div>
              </div>

              {/* Invoice Image Preview */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-foreground">
                  {isBangla
                    ? "ইনভয়েস বা রসিদের ছবি"
                    : "Invoice / Receipt Image"}
                </Label>
                {returnDetails.invoiceImage ? (
                  <div className="relative h-28 md:h-32 w-full rounded-lg border border-border bg-muted/20 overflow-hidden flex items-center justify-center">
                    <img
                      src={returnDetails.invoiceImage}
                      alt="Invoice preview"
                      className="h-full w-full object-contain p-1"
                    />
                  </div>
                ) : (
                  <div className="h-28 md:h-32 w-full rounded-lg border-2 border-dashed border-input bg-muted/20 flex flex-col items-center justify-center text-center p-4">
                    <ImageIcon className="h-6 w-6 text-muted-foreground mb-1.5 opacity-50" />
                    <span className="text-xs text-muted-foreground">
                      {isBangla
                        ? "কোনো ছবি সংযুক্ত নেই"
                        : "No invoice image attached"}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ========================================================= */}
          {/* MOBILE REFUND SUMMARY (< lg)                              */}
          {/* ========================================================= */}
          <div className="lg:hidden bg-card dark:bg-zinc-900/20 border border-border rounded-xl p-4 space-y-3.5 shadow-xs">
            <h3 className="text-sm font-semibold text-foreground border-b border-border pb-2">
              {isBangla ? "ফেরত বিবরণী" : "Refund Summary"}
            </h3>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between items-center text-muted-foreground">
                <span>{isBangla ? "আইটেম উপমোট" : "Item Subtotal"}</span>
                <span className="font-semibold text-foreground font-mono">
                  {formatCurrency(returnDetails.subtotal)}
                </span>
              </div>

              <div className="flex justify-between items-center text-muted-foreground">
                <span>{isBangla ? "ট্যাক্স" : "Tax"}</span>
                <span className="font-semibold text-foreground font-mono">
                  +{formatCurrency(returnDetails.taxAmount)}
                </span>
              </div>

              {returnDetails.additionalCharges > 0 && (
                <div className="flex justify-between items-center text-muted-foreground">
                  <span>{isBangla ? "অতিরিক্ত খরচ" : "Additional Cost"}</span>
                  <span className="font-semibold text-foreground font-mono">
                    +{formatCurrency(returnDetails.additionalCharges)}
                  </span>
                </div>
              )}

              {/* Grand Total */}
              <div className="flex justify-between items-center border-t border-border pt-2.5 text-sm font-bold">
                <span className="text-foreground">
                  {isBangla ? "সর্বমোট ফেরতযোগ্য" : "Grand Total"}
                </span>
                <span className="text-primary text-base font-mono">
                  {formatCurrency(returnDetails.grandTotal)}
                </span>
              </div>

              {/* Refund Method Chips */}
              <div className="pt-2 border-t border-border space-y-2">
                <Label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider block">
                  {isBangla ? "রিফান্ড মাধ্যম" : "Refund Method"}
                </Label>
                <div className="grid grid-cols-3 gap-2">
                  {METHODS.map((m) => {
                    const Icon = m.icon;
                    const isActive = returnDetails.refundMethod === m.id;
                    return (
                      <div
                        key={m.id}
                        className={cn(
                          "flex flex-col items-center gap-1 py-2 rounded-lg border",
                          isActive
                            ? cn(m.bgClass, m.borderClass)
                            : "border-border/40 bg-muted/20",
                        )}
                      >
                        <Icon
                          size={16}
                          className={
                            isActive ? m.colorClass : "text-muted-foreground"
                          }
                          strokeWidth={2}
                        />
                        <span
                          className={cn(
                            "text-[10px] font-medium",
                            isActive ? m.colorClass : "text-muted-foreground",
                          )}
                        >
                          {m.label}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {returnDetails.accountName && (
                  <div className="flex justify-between items-center text-xs text-muted-foreground bg-muted/30 p-2 rounded-lg border border-border">
                    <span>{isBangla ? "অ্যাকাউন্ট" : "Account"}:</span>
                    <span className="font-semibold text-foreground">
                      {returnDetails.accountName}
                    </span>
                  </div>
                )}

                <div className="flex justify-between items-center text-muted-foreground pt-1.5 border-t border-border/40">
                  <span>{isBangla ? "রিফান্ড পরিমাণ" : "Refund Amount"}</span>
                  <span className="font-bold text-foreground font-mono">
                    {formatCurrency(returnDetails.refundAmount)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* DESKTOP REFUND SUMMARY (lg and up)                        */}
        {/* ========================================================= */}
        <div className="hidden lg:block lg:col-span-3 lg:sticky lg:top-6 space-y-6">
          <div className="bg-card dark:bg-zinc-900/20 border border-border rounded-xl p-5 space-y-4 shadow-xs">
            <h3 className="text-sm font-semibold text-foreground border-b border-border pb-2">
              {isBangla ? "ফেরত বিবরণী" : "Refund Summary"}
            </h3>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between items-center text-muted-foreground">
                <span>{isBangla ? "আইটেম উপমোট" : "Item Subtotal"}</span>
                <span className="font-semibold text-foreground font-mono">
                  {formatCurrency(returnDetails.subtotal)}
                </span>
              </div>

              {/* Calculated Tax */}
              <div className="flex justify-between items-center text-muted-foreground pt-1.5 border-t border-border/40">
                <span>{isBangla ? "ট্যাক্স" : "Tax"}</span>
                <span className="font-semibold text-foreground font-mono">
                  +{formatCurrency(returnDetails.taxAmount)}
                </span>
              </div>

              {/* Additional Cost */}
              {returnDetails.additionalCharges > 0 && (
                <div className="flex justify-between items-center text-muted-foreground">
                  <span>{isBangla ? "অতিরিক্ত খরচ" : "Additional Cost"}</span>
                  <span className="font-semibold text-foreground font-mono">
                    +{formatCurrency(returnDetails.additionalCharges)}
                  </span>
                </div>
              )}

              {/* Grand Total */}
              <div className="flex justify-between items-center border-t border-border pt-3 text-sm font-bold">
                <span className="text-foreground">
                  {isBangla ? "সর্বমোট ফেরতযোগ্য" : "Grand Total"}
                </span>
                <span className="text-primary text-base font-mono">
                  {formatCurrency(returnDetails.grandTotal)}
                </span>
              </div>

              {/* Refund Method Section */}
              <div className="pt-3 border-t border-border space-y-3">
                <Label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                  {isBangla ? "রিফান্ড মাধ্যম" : "Refund Method"}
                </Label>

                {/* Method Chip Display */}
                <div className="grid grid-cols-3 gap-2">
                  {METHODS.map((m) => {
                    const Icon = m.icon;
                    const isActive = returnDetails.refundMethod === m.id;
                    return (
                      <div
                        key={m.id}
                        className={cn(
                          "flex flex-col items-center gap-1.5 py-3 rounded-xl border transition-all",
                          isActive
                            ? cn(m.bgClass, m.borderClass)
                            : "border-border/40 bg-muted/20 hover:bg-muted/40",
                        )}
                      >
                        <Icon
                          size={18}
                          className={
                            isActive ? m.colorClass : "text-muted-foreground"
                          }
                          strokeWidth={2}
                        />
                        <span
                          className={cn(
                            "text-[10px] font-medium leading-tight text-center",
                            isActive ? m.colorClass : "text-muted-foreground",
                          )}
                        >
                          {m.label}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Account Details if applicable */}
                {returnDetails.accountName && (
                  <div className="flex justify-between items-center text-xs text-muted-foreground bg-muted/40 p-2.5 rounded-lg border border-border">
                    <span>{isBangla ? "অ্যাকাউন্ট" : "Account"}:</span>
                    <span className="font-semibold text-foreground">
                      {returnDetails.accountName}
                    </span>
                  </div>
                )}

                {/* Refund Paid Info */}
                <div className="flex justify-between items-center text-muted-foreground pt-1.5 border-t border-border/40 mt-1.5">
                  <span>{isBangla ? "রিফান্ড পরিমাণ" : "Refund Amount"}</span>
                  <span className="font-bold text-foreground font-mono">
                    {formatCurrency(returnDetails.refundAmount)}
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom Actions inside Sticky Panel */}
            <div className="space-y-2 pt-3 border-t border-border">
              <Button
                type="button"
                onClick={handlePrint}
                className="w-full h-10 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold flex items-center justify-center gap-1.5 cursor-pointer text-xs"
              >
                <Printer className="h-4 w-4" />
                <span>
                  {isBangla
                    ? "রিটার্ন ইনভয়েস প্রিন্ট করুন"
                    : "Print Return Invoice"}
                </span>
              </Button>

              {returnDetails.purchaseId && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    router.push(`/purchases/${returnDetails.purchaseId}`)
                  }
                  className="w-full h-9 text-xs border-border flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Receipt className="h-4 w-4" />
                  <span>
                    {isBangla ? "মূল ক্রয় দেখুন" : "View Original Purchase"}
                  </span>
                </Button>
              )}

              <Button
                type="button"
                variant="ghost"
                onClick={() => router.push("/purchases/returns")}
                className="w-full h-9 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
              >
                {isBangla ? "পেছনে ফিরে যান" : "Back to Purchase Returns"}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* MOBILE STICKY BOTTOM ACTION BAR (< lg)                     */}
      {/* ========================================================= */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-card/95 backdrop-blur-md border-t border-border/80 p-3 pb-safe shadow-xl">
        <div className="flex items-center justify-between gap-2 mx-auto">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/purchases/returns")}
            className="h-10 px-3 bg-secondary/60 hover:bg-secondary text-secondary-foreground border-border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">
              {isBangla ? "ফিরে যান" : "Back"}
            </span>
          </Button>

          {returnDetails.purchaseId && (
            <Button
              type="button"
              onClick={() =>
                router.push(`/purchases/${returnDetails.purchaseId}`)
              }
              className="flex-1 h-10 bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-500 border border-amber-500/30 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer truncate"
            >
              <Receipt className="h-4 w-4 shrink-0" />
              <span className="truncate">
                {isBangla ? "মূল ক্রয়" : "Main Purchase"}
              </span>
            </Button>
          )}

          <Button
            type="button"
            onClick={handlePrint}
            className="flex-1 h-10 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs truncate"
          >
            <Printer className="h-4 w-4 shrink-0" />
            <span className="truncate">{isBangla ? "ইনভয়েস" : "Invoice"}</span>
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function PurchaseReturnDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      }
    >
      <PurchaseReturnDetailsContent />
    </Suspense>
  );
}
