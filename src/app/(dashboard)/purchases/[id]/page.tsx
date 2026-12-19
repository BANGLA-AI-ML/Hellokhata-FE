"use client";

import { Suspense, Fragment, useState, useMemo, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/common";
import { Label } from "@/components/ui/label";

import {
  Calendar as CalendarIcon,
  ArrowLeft,
  Loader2,
  Download,
  Undo2,
  User,
  Phone,
  Building2,
  Store,
  Package,
  Receipt,
  CheckCircle2,
  Clock,
  Eye,
  Printer,
} from "lucide-react";
import { useCurrency } from "@/hooks/useAppTranslation";
import { useAppTranslation } from "@/hooks/useAppTranslation";
import { useUser, useSessionStore } from "@/stores/sessionStore";
import { useBranchStore } from "@/stores/branchStore";
import Image from "next/image";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useGetPurchaseById } from "@/hooks/api/usePurchases";
import { useGetBranches } from "@/hooks/api/useBranches";
import {
  useInvoiceActions,
  InvoiceOffscreen,
  InvoicePreviewDialog,
} from "@/components/invoice/InvoiceActions";
import {
  buildInvoiceData,
  extractUnitLabel,
  getSavedInvoiceSettings,
  resolveRealBusinessInfo,
  SavedInvoiceSettings,
} from "@/utils/buildInvoiceData";
import { InvoiceItem } from "@/types/invoice";
import { cn } from "@/lib/utils";

const statusConfig: Record<
  string,
  { label: string; labelBn: string; color: string }
> = {
  received: {
    label: "Received",
    labelBn: "গৃহীত",
    color:
      "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  },
  pending: {
    label: "Pending",
    labelBn: "অপেক্ষমান",
    color:
      "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  },
  ordered: {
    label: "Ordered",
    labelBn: "অর্ডারকৃত",
    color: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
  },
};

function PurchaseDetailsContent() {
  const router = useRouter();
  const params = useParams();
  const id = (params?.id as string) || "";

  const { isBangla } = useAppTranslation();
  const { formatCurrency } = useCurrency();
  const user = useUser();
  const sessionBusiness = useSessionStore((state) => state.business);
  const { currentBranch } = useBranchStore();
  const { data: branchesData } = useGetBranches();
  const activeBranch = useMemo(() => {
    const list = Array.isArray(branchesData) ? branchesData : [];
    return (
      list.find((b: any) => b.id === (currentBranch?.id || user?.branchId)) ||
      list.find((b: any) => b.isMain) ||
      list[0] ||
      currentBranch
    );
  }, [branchesData, currentBranch, user?.branchId]);

  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [invoiceSettings, setInvoiceSettings] = useState<SavedInvoiceSettings>(
    {},
  );

  useEffect(() => {
    setInvoiceSettings(getSavedInvoiceSettings());
  }, []);

  const { data: purchaseData, isLoading: isPurchaseLoading } =
    useGetPurchaseById(id);

  const txData =
    purchaseData?.data &&
    (purchaseData?.data?.invoiceNo || purchaseData?.data?.items)
      ? purchaseData.data
      : purchaseData;

  const invoiceNo =
    txData?.grnNo || txData?.invoiceNo || (id ? `PUR-${id.slice(-6)}` : "—");

  const supplier = txData?.supplier || txData?.party;
  const supplierName =
    supplier?.name ||
    txData?.supplierName ||
    (isBangla ? "সাধারণ সরবরাহকারী" : "General Supplier");
  const supplierPhone = supplier?.phone || txData?.supplierPhone;
  const branchName =
    txData?.branchName ||
    txData?.branch?.name ||
    (isBangla ? "প্রধান শাখা" : "Main Branch");
  const creatorName = txData?.user?.name || user?.name || "—";

  const rawDate = txData?.purchaseDate || txData?.createdAt || txData?.date;
  const formattedDate = (() => {
    if (!rawDate) return "—";
    const parsed = new Date(rawDate);
    return !isNaN(parsed.getTime()) ? format(parsed, "dd MMM yyyy") : "—";
  })();

  const statusKey = (txData?.status || "received").toLowerCase();
  const status = statusConfig[statusKey] || statusConfig.received;
  const items = txData?.items || [];

  const invoiceData = useMemo(() => {
    const mappedItems: InvoiceItem[] = items.map(
      (rawItem: any, idx: number) => ({
        id: rawItem.id || idx,
        name: rawItem.itemName || rawItem.item?.name || "Product",
        qty: Number(rawItem.quantity ?? 1),
        price: Number(rawItem.unitCost ?? rawItem.rate ?? 0),
        unit: extractUnitLabel(rawItem.unit, rawItem.item?.unit),
      }),
    );

    const additionalCharges =
      Number(txData?.shippingCost || 0) +
      Number(txData?.additionalCharges || 0);

    return buildInvoiceData({
      documentType: "purchase",
      invoiceNumber: invoiceNo,
      date: formattedDate,
      party: {
        name: supplierName,
        phone: supplierPhone,
        address: supplier?.address,
      },
      items: mappedItems,
      subtotal: Number(txData?.subtotal || 0),
      discount: Number(txData?.discount || 0),
      tax: Number(txData?.tax || 0),
      additionalCharges,
      paidAmount: Number(txData?.paidAmount || 0),
      dueAmount: Number(txData?.dueAmount || 0),
      changeAmount: Number(txData?.changeReturned || 0),
      notes: txData?.notes,
      settings: invoiceSettings,
      business: resolveRealBusinessInfo({
        sessionBusiness,
        sessionUser: user,
        branch: activeBranch,
        txBusiness: txData?.business,
        txBranch: txData?.branch,
        settings: invoiceSettings,
        isBangla,
      }),
    });
  }, [
    items,
    txData,
    invoiceNo,
    formattedDate,
    supplierName,
    supplierPhone,
    supplier,
    invoiceSettings,
    sessionBusiness,
    activeBranch,
    user,
    isBangla,
  ]);

  const { invoiceRef, isDownloading, handleDownloadPdf, handlePrint } =
    useInvoiceActions(invoiceData, isBangla);

  if (isPurchaseLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-xs text-muted-foreground">
          {isBangla
            ? "ক্রয় বিবরণ লোড হচ্ছে..."
            : "Loading purchase details..."}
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
            ? `ক্রয় বিবরণ #${invoiceNo}`
            : `Purchase Details #${invoiceNo}`
        }
        showBack
        fallbackHref="/purchases"
      />

      {/* ========================================================= */}
      {/* 1. METADATA CARDS: DESKTOP & MOBILE VIEWS                 */}
      {/* ========================================================= */}

      {/* Desktop Metadata Card (md and up) */}
      <div className="hidden md:block bg-card dark:bg-zinc-900/20 border border-border rounded-xl p-5 space-y-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
          <span className="text-[13px] font-bold text-foreground">
            {isBangla
              ? "ক্রয় সংক্রান্ত তথ্য এবং মেটাডেটা"
              : "Purchase Information & Metadata"}
          </span>
          <div
            className={cn(
              "flex items-center gap-1.5 border px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
              status.color,
            )}
          >
            <div className="h-1.5 w-1.5 rounded-full bg-current" />
            {isBangla ? status.labelBn : status.label}
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {/* GRN Number */}
          <div className="space-y-1.5">
            <Label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
              {isBangla ? "জিআরএন নম্বর" : "GRN Number"}
            </Label>
            <div className="h-10 bg-muted/40 dark:bg-[#1a1d27] border border-border dark:border-white/5 rounded-lg flex items-center px-3.5">
              <span className="text-primary dark:text-indigo-400 font-bold text-xs font-mono">
                {invoiceNo}
              </span>
            </div>
          </div>

          {/* Purchase Date */}
          <div className="space-y-1.5">
            <Label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
              {isBangla ? "ক্রয়ের তারিখ" : "Purchase Date"}
            </Label>
            <div className="h-10 bg-muted/40 dark:bg-[#1a1d27] border border-border dark:border-white/5 rounded-lg flex items-center justify-between px-3.5">
              <span className="text-foreground font-semibold text-xs">
                {formattedDate}
              </span>
              <CalendarIcon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            </div>
          </div>

          {/* Branch */}
          <div className="space-y-1.5">
            <Label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
              {isBangla ? "শাখা" : "Branch"}
            </Label>
            <div className="h-10 bg-muted/40 dark:bg-[#1a1d27] border border-border dark:border-white/5 rounded-lg flex items-center px-3.5">
              <span className="text-foreground font-semibold text-xs truncate">
                {branchName}
              </span>
            </div>
          </div>

          {/* Responsible Person */}
          <div className="space-y-1.5">
            <Label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
              {isBangla ? "দায়িত্বশীল ব্যক্তি" : "Responsible Person"}
            </Label>
            <div className="h-10 bg-muted/40 dark:bg-[#1a1d27] border border-border dark:border-white/5 rounded-lg flex items-center px-3.5">
              <span className="text-foreground font-semibold text-xs truncate">
                {creatorName}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Metadata Card (< md) */}
      <div className="md:hidden bg-card dark:bg-[#151b27] border border-border/70 dark:border-[#1e2738] rounded-xl p-3.5 shadow-2xs space-y-3">
        {/* Top Header Row: Invoice No + Date & Status */}
        <div className="flex items-center justify-between gap-2 border-b border-border/50 pb-2.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <Receipt className="h-4 w-4 text-primary shrink-0" />
            <span className="font-mono text-xs font-bold text-foreground truncate">
              {invoiceNo}
            </span>
            <span className="text-muted-foreground/40 text-[10px]">•</span>
            <span className="text-[10px] text-muted-foreground shrink-0">
              {formattedDate}
            </span>
          </div>

          <span
            className={cn(
              "inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0",
              status.color,
            )}
          >
            <span className="h-1 w-1 rounded-full bg-current" />
            {isBangla ? status.labelBn : status.label}
          </span>
        </div>

        {/* Supplier Banner */}
        <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-muted/30 dark:bg-[#111622] border border-border/40">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <User className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                {isBangla ? "সরবরাহকারী" : "Supplier"}
              </p>
              <h4 className="text-xs font-bold text-foreground truncate">
                {supplierName}
              </h4>
            </div>
          </div>
          {supplierPhone && (
            <a
              href={`tel:${supplierPhone}`}
              className="inline-flex items-center gap-1 text-[11px] font-mono text-primary bg-primary/10 hover:bg-primary/20 px-2 py-1 rounded-md shrink-0 transition-colors"
            >
              <Phone className="h-3 w-3" />
              <span>{supplierPhone}</span>
            </a>
          )}
        </div>

        {/* Branch & Responsible Person Grid */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="p-2.5 rounded-lg bg-muted/20 border border-border/40 space-y-0.5">
            <span className="text-[10px] text-muted-foreground font-medium flex items-center gap-1">
              <Store className="h-3 w-3 text-primary shrink-0" />
              {isBangla ? "শাখা" : "Branch"}
            </span>
            <p className="text-xs font-semibold text-foreground truncate">
              {branchName}
            </p>
          </div>

          <div className="p-2.5 rounded-lg bg-muted/20 border border-border/40 space-y-0.5">
            <span className="text-[10px] text-muted-foreground font-medium flex items-center gap-1">
              <User className="h-3 w-3 text-primary shrink-0" />
              {isBangla ? "দায়িত্বপ্রাপ্ত" : "Handled By"}
            </span>
            <p className="text-xs font-semibold text-foreground truncate">
              {creatorName}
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
          {/* Billing Items Container */}
          <div className="bg-card dark:bg-zinc-900/20 border border-border rounded-xl p-4 md:p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-primary shrink-0" />
                <span className="text-sm font-semibold text-foreground">
                  {isBangla ? "পণ্য ও মূল্য নির্ধারণ" : "Items & Pricing"}
                </span>
              </div>
              <span className="text-xs font-semibold text-muted-foreground bg-muted/50 px-2 py-0.5 rounded-full">
                {items.length} {isBangla ? "টি আইটেম" : "items"}
              </span>
            </div>

            {/* ========================================================= */}
            {/* LARGE SCREEN TABLE (md and up)                           */}
            {/* ========================================================= */}
            <div className="hidden md:block overflow-x-auto border border-border rounded-lg">
              <table className="w-full text-left text-xs border-collapse min-w-[760px]">
                <thead>
                  <tr className="bg-muted/40 text-muted-foreground border-b border-border font-semibold">
                    <th className="px-3 py-3 w-[4%] text-center">#</th>
                    <th className="px-3 py-3 w-[26%]">
                      {isBangla ? "পণ্য বা ডেসক্রিপশন" : "Item"}
                    </th>
                    <th className="px-3 py-3 w-[11%] text-center">
                      {isBangla ? "ব্যাচ নং" : "Batch No"}
                    </th>
                    <th className="px-3 py-3 w-[11%] text-center">
                      {isBangla ? "মেয়াদ" : "Expiry Date"}
                    </th>
                    <th className="px-3 py-3 w-[8%] text-center">
                      {isBangla ? "পরিমাণ" : "Qty"}
                    </th>
                    <th className="px-3 py-3 w-[11%] text-center">
                      {isBangla ? "ক্রয় মূল্য / দর" : "Rate"}
                    </th>
                    <th className="px-3 py-3 w-[8%] text-center">
                      {isBangla ? "ট্যাক্স (%)" : "Tax (%)"}
                    </th>
                    <th className="px-3 py-3 w-[11%] text-center">
                      {isBangla ? "মোট" : "Amount"}
                    </th>
                    <th className="px-3 py-3 w-[3%] text-center"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.map((rawItem: any, idx: number) => {
                    const itemId =
                      rawItem.itemId || rawItem.id || `item-${idx}`;
                    const itemName =
                      rawItem.itemName || rawItem.item?.name || "—";
                    const quantity = rawItem.quantity || 0;
                    const unitCost = rawItem.unitCost || rawItem.rate || 0;
                    const total = rawItem.total || quantity * unitCost || 0;
                    const sku = rawItem.item?.sku || rawItem.sku || "";
                    const unit =
                      typeof rawItem.item?.unit === "object"
                        ? rawItem.item?.unit?.symbol ||
                          rawItem.item?.unit?.name ||
                          "Pcs"
                        : typeof rawItem.unit === "object"
                          ? rawItem.unit?.symbol || rawItem.unit?.name || "Pcs"
                          : rawItem.item?.unit || rawItem.unit || "Pcs";
                    const batchNo =
                      rawItem.batch?.batchNumber || rawItem.batchNumber || "—";
                    const rawExpiry =
                      rawItem.batch?.expiryDate || rawItem.expiryDate;
                    const isValidExpiry =
                      rawExpiry && !isNaN(new Date(rawExpiry).getTime());

                    return (
                      <Fragment key={itemId}>
                        <tr className="hover:bg-muted/30 transition-colors">
                          <td className="px-3 py-3 font-semibold text-amber-600 dark:text-amber-500/80 align-middle text-center">
                            {idx + 1}
                          </td>

                          {/* Product Image, Fixed Width Name with Truncate & Tooltip, SKU */}
                          <td className="px-3 py-3 align-middle">
                            <div className="flex items-center gap-3">
                              {rawItem.item?.imageUrl || rawItem.imageUrl ? (
                                <img
                                  src={
                                    rawItem.item?.imageUrl || rawItem.imageUrl
                                  }
                                  alt={itemName}
                                  className="h-8 w-8 rounded object-cover border border-border shrink-0"
                                />
                              ) : (
                                <div className="h-8 w-8 rounded bg-muted/60 flex items-center justify-center border border-border/60 shrink-0">
                                  <Image
                                    src="/images/image.png"
                                    width={40}
                                    height={40}
                                    alt="Image"
                                    className="h-5 w-5 text-muted-foreground/60"
                                  />
                                </div>
                              )}
                              <div className="w-[180px] min-w-[180px] max-w-[180px] shrink-0">
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <p className="font-semibold text-foreground text-xs leading-tight truncate cursor-pointer hover:text-primary transition-colors">
                                      {itemName}
                                    </p>
                                  </TooltipTrigger>
                                  {itemName && (
                                    <TooltipContent
                                      side="top"
                                      className="max-w-[250px]"
                                    >
                                      <p className="text-xs">{itemName}</p>
                                    </TooltipContent>
                                  )}
                                </Tooltip>
                                {sku && (
                                  <p className="text-[10px] text-muted-foreground mt-0.5 font-mono truncate">
                                    SKU: {sku}
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Batch No */}
                          <td className="px-3 py-3 align-middle text-center text-xs font-mono text-foreground font-medium">
                            {batchNo && batchNo !== "—" ? (
                              <span className="bg-muted/60 px-2 py-0.5 rounded border border-border text-foreground">
                                {batchNo}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>

                          {/* Expiry Date */}
                          <td className="px-3 py-3 align-middle text-center text-xs text-muted-foreground font-medium">
                            {isValidExpiry
                              ? format(new Date(rawExpiry), "dd MMM yyyy")
                              : "—"}
                          </td>

                          {/* Quantity */}
                          <td className="px-3 py-3 align-middle text-center font-semibold text-foreground text-sm">
                            {quantity} ({unit})
                          </td>

                          {/* Rate */}
                          <td className="px-3 py-3 align-middle text-center font-semibold text-foreground">
                            {formatCurrency(unitCost)}
                          </td>

                          {/* Tax % */}
                          <td className="px-3 py-3 align-middle text-center font-semibold text-muted-foreground">
                            {rawItem.taxPercent || 0}%
                          </td>

                          {/* Row Total */}
                          <td className="px-3 py-3 align-middle text-center font-bold text-primary font-mono text-sm">
                            {formatCurrency(total)}
                          </td>

                          <td className="px-3 py-3 align-middle text-right"></td>
                        </tr>
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* ========================================================= */}
            {/* MOBILE ITEM CARDS (< md)                                 */}
            {/* ========================================================= */}
            <div className="md:hidden space-y-2.5">
              {items.map((rawItem: any, idx: number) => {
                const itemId = rawItem.itemId || rawItem.id || `item-${idx}`;
                const itemName = rawItem.itemName || rawItem.item?.name || "—";
                const quantity = rawItem.quantity || 0;
                const unitCost = rawItem.unitCost || rawItem.rate || 0;
                const total = rawItem.total || quantity * unitCost || 0;
                const sku = rawItem.item?.sku || rawItem.sku || "";
                const unit =
                  typeof rawItem.item?.unit === "object"
                    ? rawItem.item?.unit?.symbol ||
                      rawItem.item?.unit?.name ||
                      "Pcs"
                    : typeof rawItem.unit === "object"
                      ? rawItem.unit?.symbol || rawItem.unit?.name || "Pcs"
                      : rawItem.item?.unit || rawItem.unit || "Pcs";
                const batchNo =
                  rawItem.batch?.batchNumber || rawItem.batchNumber;
                const rawExpiry =
                  rawItem.batch?.expiryDate || rawItem.expiryDate;
                const isValidExpiry =
                  rawExpiry && !isNaN(new Date(rawExpiry).getTime());
                const itemImg = rawItem.item?.imageUrl || rawItem.imageUrl;

                return (
                  <div
                    key={itemId}
                    className="p-3 rounded-xl bg-card dark:bg-[#151b27] border border-border/70 dark:border-[#1e2738] shadow-2xs space-y-2"
                  >
                    {/* Top Row: Thumbnail + Item Name + Line Total */}
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {itemImg ? (
                          <img
                            src={itemImg}
                            alt={itemName}
                            className="h-10 w-10 rounded-lg object-cover border border-border shrink-0"
                          />
                        ) : (
                          <div className="h-10 w-10 rounded-lg bg-muted/60 dark:bg-muted/30 border border-border/60 flex items-center justify-center shrink-0 text-muted-foreground">
                            <Package className="h-5 w-5" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-foreground leading-tight truncate">
                            {itemName}
                          </p>
                          <p className="text-[10px] text-muted-foreground font-mono mt-0.5">
                            {sku ? `SKU: ${sku} • ` : ""}
                            {unit}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-xs font-bold font-mono text-primary">
                          {formatCurrency(total)}
                        </span>
                        {rawItem.taxPercent > 0 && (
                          <p className="text-[9px] text-muted-foreground">
                            +{rawItem.taxPercent}%{" "}
                            {isBangla ? "ট্যাক্স" : "tax"}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Bottom Row: Qty x Rate and Badges */}
                    <div className="flex flex-wrap items-center justify-between gap-1.5 pt-2 border-t border-border/40 text-xs">
                      <div className="text-[11px] font-medium text-muted-foreground">
                        <span className="font-semibold text-foreground">
                          {quantity} {unit}
                        </span>
                        {" × "}
                        <span>{formatCurrency(unitCost)}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {batchNo && batchNo !== "—" && (
                          <span className="text-[9px] bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 px-1.5 py-0.5 rounded font-mono font-medium">
                            {isBangla ? "ব্যাচ:" : "Batch:"} {batchNo}
                          </span>
                        )}
                        {isValidExpiry && (
                          <span className="text-[9px] bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 px-1.5 py-0.5 rounded font-medium">
                            {isBangla ? "মেয়াদ:" : "Exp:"}{" "}
                            {format(new Date(rawExpiry), "dd/MM/yy")}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Remarks Card */}
          {txData?.notes && (
            <div className="bg-card dark:bg-zinc-900/20 border border-border rounded-xl p-4 md:p-5 space-y-2 shadow-xs">
              <Label className="text-xs font-semibold text-foreground">
                {isBangla
                  ? "মন্তব্য বা বিশেষ নির্দেশনা"
                  : "Remarks or Special Notes"}
              </Label>
              <div className="bg-muted/30 dark:bg-background/50 border border-border rounded-lg p-3 text-xs text-muted-foreground">
                {txData.notes}
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* MOBILE PURCHASE SUMMARY (< lg)                            */}
          {/* ========================================================= */}
          <div className="lg:hidden bg-card dark:bg-zinc-900/20 border border-border rounded-xl p-4 space-y-3.5 shadow-xs">
            <h3 className="text-sm font-semibold text-foreground border-b border-border pb-2">
              {isBangla ? "ক্রয় সারাংশ" : "Purchase Summary"}
            </h3>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between items-center text-muted-foreground">
                <span>{isBangla ? "আইটেম উপমোট" : "Item Subtotal"}</span>
                <span className="font-semibold text-foreground">
                  {formatCurrency(txData?.subtotal || 0)}
                </span>
              </div>
              <div className="flex justify-between items-center text-muted-foreground">
                <span>{isBangla ? "আইটেম ট্যাক্স" : "Item Tax"}</span>
                <span className="font-semibold text-foreground">
                  +{formatCurrency(txData?.tax || 0)}
                </span>
              </div>

              {Number(txData?.shippingCost || 0) > 0 && (
                <div className="flex justify-between items-center text-muted-foreground">
                  <span>{isBangla ? "পরিবহন খরচ" : "Shipping Cost"}</span>
                  <span className="font-semibold text-foreground">
                    +{formatCurrency(txData?.shippingCost)}
                  </span>
                </div>
              )}

              {Number(txData?.additionalCharges || 0) > 0 && (
                <div className="flex justify-between items-center text-muted-foreground">
                  <span>
                    {isBangla ? "অন্যান্য খরচ" : "Additional Charges"}
                  </span>
                  <span className="font-semibold text-foreground">
                    +{formatCurrency(txData?.additionalCharges)}
                  </span>
                </div>
              )}

              {/* Grand Total */}
              <div className="flex justify-between items-center border-t border-border pt-2.5 text-sm font-bold">
                <span className="text-foreground">
                  {isBangla ? "সর্বমোট" : "Grand Total"}
                </span>
                <span className="text-primary text-base font-mono">
                  {formatCurrency(txData?.total || 0)}
                </span>
              </div>

              {/* Payment Section */}
              <div className="flex justify-between items-center text-muted-foreground pt-2 border-t border-border/40">
                <span>{isBangla ? "পরিশোধিত" : "Paid Amount"}</span>
                <span className="font-bold text-foreground font-mono">
                  {formatCurrency(txData?.paidAmount || 0)}
                </span>
              </div>

              {Number(txData?.dueAmount || 0) > 0 && (
                <div className="flex justify-between items-center text-rose-500 font-bold">
                  <span>{isBangla ? "বাকি পরিমাণ" : "Due Amount"}</span>
                  <span className="font-mono">
                    {formatCurrency(txData?.dueAmount)}
                  </span>
                </div>
              )}

              {Number(txData?.changeReturned || 0) > 0 && (
                <div className="flex justify-between items-center text-blue-500 font-bold">
                  <span>{isBangla ? "ফেরত (Change)" : "Change Return"}</span>
                  <span className="font-mono">
                    {formatCurrency(txData?.changeReturned)}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* DESKTOP PURCHASE SUMMARY (lg and up)                      */}
        {/* ========================================================= */}
        <div className="hidden lg:block lg:col-span-3 lg:sticky lg:top-6 space-y-6">
          <div className="bg-card dark:bg-zinc-900/20 border border-border rounded-xl p-5 space-y-4 shadow-xs">
            <h3 className="text-sm font-semibold text-foreground border-b border-border pb-2">
              {isBangla ? "ক্রয় সারাংশ" : "Purchase Summary"}
            </h3>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between items-center text-muted-foreground">
                <span>{isBangla ? "আইটেম উপমোট" : "Item Subtotal"}</span>
                <span className="font-semibold text-foreground">
                  {formatCurrency(txData?.subtotal || 0)}
                </span>
              </div>
              <div className="flex justify-between items-center text-muted-foreground">
                <span>{isBangla ? "আইটেম ট্যাক্স" : "Item Tax"}</span>
                <span className="font-semibold text-foreground">
                  +{formatCurrency(txData?.tax || 0)}
                </span>
              </div>

              {Number(txData?.shippingCost || 0) > 0 && (
                <div className="flex justify-between items-center text-muted-foreground">
                  <span>{isBangla ? "পরিবহন খরচ" : "Shipping Cost"}</span>
                  <span className="font-semibold text-foreground">
                    +{formatCurrency(txData?.shippingCost)}
                  </span>
                </div>
              )}

              {Number(txData?.additionalCharges || 0) > 0 && (
                <div className="flex justify-between items-center text-muted-foreground">
                  <span>
                    {isBangla ? "অন্যান্য খরচ" : "Additional Charges"}
                  </span>
                  <span className="font-semibold text-foreground">
                    +{formatCurrency(txData?.additionalCharges)}
                  </span>
                </div>
              )}

              {/* Grand Total output */}
              <div className="flex justify-between items-center border-t border-border pt-3 text-sm font-bold">
                <span className="text-foreground">
                  {isBangla ? "সর্বমোট" : "Grand Total"}
                </span>
                <span className="text-primary text-base font-mono">
                  {formatCurrency(txData?.total || 0)}
                </span>
              </div>

              {/* Payment Info Section */}
              <div className="flex justify-between items-center text-muted-foreground pt-1.5 border-t border-border/40 mt-1.5">
                <span>{isBangla ? "পরিশোধিত" : "Paid Amount"}</span>
                <span className="font-bold text-foreground font-mono">
                  {formatCurrency(txData?.paidAmount || 0)}
                </span>
              </div>

              {Number(txData?.dueAmount || 0) > 0 && (
                <div className="flex justify-between items-center text-rose-500 font-bold">
                  <span>{isBangla ? "বাকি পরিমাণ" : "Due Amount"}</span>
                  <span className="font-mono">
                    {formatCurrency(txData?.dueAmount)}
                  </span>
                </div>
              )}

              {Number(txData?.changeReturned || 0) > 0 && (
                <div className="flex justify-between items-center text-blue-500 font-bold">
                  <span>{isBangla ? "ফেরত (Change)" : "Change Return"}</span>
                  <span className="font-mono">
                    {formatCurrency(txData?.changeReturned)}
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-3 pt-3 border-t border-border flex flex-col pointer-events-auto">
              <div className="flex gap-2">
                <Button
                  type="button"
                  onClick={() =>
                    router.push(`/purchases/returns/new?purchaseId=${id}`)
                  }
                  className="flex-1 h-10 bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-500 border border-amber-500/30 font-semibold flex items-center justify-center gap-1.5 cursor-pointer text-xs transition-colors"
                >
                  <Undo2 className="h-4 w-4" />
                  <span>{isBangla ? "ফেরত দিন" : "Return"}</span>
                </Button>
                <Button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={isDownloading}
                  className="flex-1 h-10 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold flex items-center justify-center gap-1.5 cursor-pointer text-xs transition-colors"
                >
                  {isDownloading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  <span>{isBangla ? "ইনভয়েস" : "Invoice"}</span>
                </Button>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsPreviewOpen(true)}
                  className="flex-1 h-10 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>{isBangla ? "প্রিভিউ" : "Preview"}</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handlePrint}
                  className="flex-1 h-10 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>{isBangla ? "প্রিন্ট" : "Print"}</span>
                </Button>
              </div>
              <Button
                type="button"
                onClick={() => router.push("/purchases")}
                className="w-full h-10 bg-secondary hover:bg-secondary/80 text-secondary-foreground border border-border font-semibold flex items-center justify-center gap-1.5 cursor-pointer text-xs transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>{isBangla ? "ফিরে যান" : "Back"}</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* MOBILE STICKY BOTTOM ACTION BAR (< lg)                     */}
      {/* ========================================================= */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-card/95 backdrop-blur-md border-t border-border/80 p-3 pb-safe shadow-xl">
        <div className="flex items-center gap-2 max-w-full mx-auto">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/purchases")}
            className="h-10 px-3 bg-secondary/60 hover:bg-secondary text-secondary-foreground border-border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">
              {isBangla ? "ফিরে যান" : "Back"}
            </span>
          </Button>
          <Button
            type="button"
            onClick={() =>
              router.push(`/purchases/returns/new?purchaseId=${id}`)
            }
            className="flex-1 h-10 bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-500 border border-amber-500/30 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Undo2 className="h-4 w-4" />
            <span>{isBangla ? "ফেরত দিন" : "Return"}</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => setIsPreviewOpen(true)}
            className="h-10 px-3 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <Eye className="h-4 w-4" />
            <span className="hidden sm:inline">
              {isBangla ? "প্রিভিউ" : "Preview"}
            </span>
          </Button>
          <Button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isDownloading}
            className="flex-1 h-10 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
          >
            {isDownloading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            <span>{isBangla ? "ইনভয়েস" : "Invoice"}</span>
          </Button>
        </div>
      </div>

      {/* Purchase Invoice Preview Dialog */}
      <InvoicePreviewDialog
        open={isPreviewOpen}
        onOpenChange={setIsPreviewOpen}
        data={invoiceData}
        isBangla={isBangla}
      />

      {/* Offscreen Invoice Template for 1:1 PDF download & printing */}
      <InvoiceOffscreen
        invoiceRef={invoiceRef}
        data={invoiceData}
        isBangla={isBangla}
      />
    </div>
  );
}

export default function PurchaseDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      }
    >
      <PurchaseDetailsContent />
    </Suspense>
  );
}
