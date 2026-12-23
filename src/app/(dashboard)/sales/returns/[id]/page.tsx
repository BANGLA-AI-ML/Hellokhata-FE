// Hello Khata OS - Sales Return Details View Page
// হ্যালো খাতা - বিক্রয় ফেরত বিবরণ পেজ

"use client";

import React, { useMemo, Suspense, Fragment } from "react";
import { useRouter, useParams } from "next/navigation";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/common";
import { Label } from "@/components/ui/label";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";
import {
  RotateCcw,
  ArrowLeft,
  Loader2,
  Receipt,
  FileText,
  ImageIcon,
  Banknote,
  Smartphone,
  CreditCard,
  Calendar as CalendarIcon,
  Printer,
  Package,
  User,
  Phone,
  ExternalLink,
} from "lucide-react";
import { useCurrency, useAppTranslation } from "@/hooks/useAppTranslation";
import { useGetSalesReturnById } from "@/hooks/api/useReturns";
import { useGetSaleById } from "@/hooks/api/useSales";
import { useParty } from "@/hooks/api/useParties";
import { cn } from "@/lib/utils";

const METHODS = [
  {
    id: "cash",
    label: "Cash",
    labelBn: "নগদ",
    icon: Banknote,
    colorClass: "text-emerald-600 dark:text-emerald-400",
    bgClass: "bg-emerald-500/10",
    borderClass: "border-emerald-500/30",
  },
  {
    id: "bank",
    label: "Bank/Card",
    labelBn: "ব্যাংক/কার্ড",
    icon: CreditCard,
    colorClass: "text-blue-600 dark:text-blue-400",
    bgClass: "bg-blue-500/10",
    borderClass: "border-blue-500/30",
  },
  {
    id: "mobile_banking",
    label: "Mobile Banking",
    labelBn: "মোবাইল ব্যাংকিং",
    icon: Smartphone,
    colorClass: "text-orange-600 dark:text-orange-400",
    bgClass: "bg-orange-500/10",
    borderClass: "border-orange-500/30",
  },
];

function SalesReturnDetailsContent() {
  const router = useRouter();
  const params = useParams();
  const id = (params?.id as string) || "";

  const { isBangla } = useAppTranslation();
  const { formatCurrency } = useCurrency();

  // Fetch Return Details from API
  const { data: apiReturnData, isLoading } = useGetSalesReturnById(id);

  // If saleId exists, fetch the sale data to get full invoice total, paid, due, sale date
  const saleId = apiReturnData?.saleId || "";
  const { data: singleSaleData } = useGetSaleById(saleId);
  const sale = singleSaleData?.data || apiReturnData?.sale || {};

  // If partyId exists, fetch party to get customer phone/name
  const partyId = apiReturnData?.partyId || sale?.partyId || "";
  const { data: partyData } = useParty(partyId, { enabled: !!partyId });
  const party =
    partyData?.data || partyData || sale?.party || apiReturnData?.party || {};

  const returnData = useMemo(() => {
    if (!apiReturnData) return null;
    const saleItems = sale.items || [];

    // Map return items
    const rawItems = apiReturnData.items || [];
    const items = rawItems.map((it: any, idx: number) => {
      const originalSaleItem = saleItems.find(
        (si: any) => si.id === it.saleItemId || si.itemId === it.itemId,
      );
      return {
        id: it.id || String(idx),
        itemId: it.itemId || originalSaleItem?.itemId || "",
        itemName:
          it.itemName ||
          originalSaleItem?.itemName ||
          originalSaleItem?.item?.name ||
          "Product",
        sku:
          it.sku ||
          originalSaleItem?.sku ||
          originalSaleItem?.item?.sku ||
          "—",
        unitPrice: Number(it.unitPrice ?? originalSaleItem?.unitPrice ?? 0),
        soldQuantity: originalSaleItem?.quantity,
        quantity: Number(it.quantity ?? 1),
        maxQuantity: originalSaleItem?.quantity,
        returnType: it.returnType || "refund",
        reason: it.reason || apiReturnData.reason || "defective",
        total: Number(it.total ?? it.quantity * (it.unitPrice ?? 0)),
        imageUrl: it.imageUrl || originalSaleItem?.item?.imageUrl || it.item?.imageUrl || "",
        batchNo: it.batchNo || originalSaleItem?.batchNo || "",
      };
    });

    const invoiceTotal = Number(sale.total ?? apiReturnData.subtotal ?? 0);
    const paidAmount = Number(sale.paidAmount ?? sale.paid ?? invoiceTotal);
    const dueBalance = Number(sale.dueAmount ?? invoiceTotal - paidAmount);

    return {
      id: apiReturnData.id || id,
      saleId: saleId || apiReturnData.saleId || "",
      returnNo: apiReturnData.returnNo || `SR-${id.slice(-6)}`,
      saleInvoiceNo: sale.invoiceNo || apiReturnData.sale?.invoiceNo || "—",
      createdAt: apiReturnData.createdAt || new Date().toISOString(),
      saleDate: sale.createdAt || apiReturnData.createdAt,
      partyName:
        party.name ||
        apiReturnData.partyName ||
        (isBangla ? "খুচরা কাস্টমার" : "Retail Customer"),
      phone: party.phone || sale.phone || apiReturnData.customerPhone || "—",
      invoiceTotal,
      paidAmount,
      dueBalance,
      items,
      notes: apiReturnData.notes || "",
      imageUrl: apiReturnData.imageUrl || null,
      refundMethod: apiReturnData.refundMethod || "cash",
      accountId: apiReturnData.accountId || "",
      status: apiReturnData.status || "completed",
    };
  }, [apiReturnData, sale, party, id, saleId, isBangla]);

  const subtotalRefund = useMemo(() => {
    if (!returnData) return 0;
    return returnData.items.reduce(
      (sum: number, item: any) => sum + (item.total || item.quantity * item.unitPrice),
      0,
    );
  }, [returnData]);

  const grandTotalRefund = useMemo(() => {
    return Math.max(0, subtotalRefund);
  }, [subtotalRefund]);

  const handlePrint = () => {
    window.print();
  };

  const getReturnTypeLabel = (type?: string) => {
    if (!type) return isBangla ? "রিফান্ড" : "Refund";
    const map: Record<string, { en: string; bn: string }> = {
      refund: { en: "Refund", bn: "রিফান্ড" },
      exchange: { en: "Exchange", bn: "বিনিময়" },
      restock: { en: "Return to Stock", bn: "স্টকে ফেরত" },
      damage: { en: "Damaged", bn: "ড্যামেজ" },
      damaged: { en: "Damaged", bn: "ড্যামেজ" },
    };
    return map[type.toLowerCase()]
      ? isBangla
        ? map[type.toLowerCase()].bn
        : map[type.toLowerCase()].en
      : type;
  };

  const getReasonLabel = (reason?: string) => {
    if (!reason) return isBangla ? "ত্রুটিপূর্ণ" : "Defective";
    const map: Record<string, { en: string; bn: string }> = {
      defective: { en: "Defective / Damaged", bn: "ত্রুটিপূর্ণ / ড্যামেজ" },
      damaged: { en: "Defective / Damaged", bn: "ত্রুটিপূর্ণ / ড্যামেজ" },
      expired: { en: "Expired", bn: "মেয়াদোত্তীর্ণ" },
      wrong_item: { en: "Wrong Item", bn: "ভুল পণ্য" },
      not_satisfied: { en: "Not Satisfied", bn: "গ্রাহক অসন্তুষ্ট" },
      customer_change_mind: { en: "Customer Request", bn: "কাস্টমারের অনুরোধ" },
      other: { en: "Other", bn: "অন্যান্য" },
    };
    return map[reason.toLowerCase()]
      ? isBangla
        ? map[reason.toLowerCase()].bn
        : map[reason.toLowerCase()].en
      : reason;
  };

  const status = useMemo(() => {
    const statusConfig: Record<string, { label: string; labelBn: string; color: string }> = {
      completed: {
        label: "Completed",
        labelBn: "সম্পন্ন",
        color: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
      },
      pending: {
        label: "Pending",
        labelBn: "অপেক্ষমান",
        color: "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20",
      },
      approved: {
        label: "Approved",
        labelBn: "অনুমোদিত",
        color: "text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/20",
      },
      rejected: {
        label: "Rejected",
        labelBn: "বাতিল",
        color: "text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/20",
      },
      refunded: {
        label: "Refunded",
        labelBn: "রিফান্ডেড",
        color: "text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 border-indigo-500/20",
      },
    };
    const st = returnData?.status?.toLowerCase() || "completed";
    return (
      statusConfig[st] || {
        label: "Completed",
        labelBn: "সম্পন্ন",
        color: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
      }
    );
  }, [returnData?.status]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!returnData) {
    return (
      <div className="bg-card border border-border rounded-xl p-12 text-center space-y-3">
        <div className="h-12 w-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto">
          <RotateCcw className="h-6 w-6" />
        </div>
        <h3 className="text-base font-semibold text-foreground">
          {isBangla ? "রিটার্ন তথ্য পাওয়া যায়নি" : "Sales Return Not Found"}
        </h3>
        <Button variant="outline" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          {isBangla ? "পেছনে ফিরে যান" : "Go Back"}
        </Button>
      </div>
    );
  }

  const formattedReturnDate = returnData.createdAt
    ? format(new Date(returnData.createdAt), "dd MMM yyyy")
    : "—";

  const formattedSaleDate = returnData.saleDate
    ? format(new Date(returnData.saleDate), "dd MMM yyyy")
    : "—";

  return (
    <div className="space-y-4 md:space-y-6 pb-24 lg:pb-6">
      {/* Top Header Section */}
      <PageHeader
        title={
          isBangla
            ? `বিক্রয় ফেরত #${returnData.returnNo}`
            : `Sales Return #${returnData.returnNo}`
        }
        showBack
        fallbackHref="/sales/returns"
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
                ? "বিক্রয় ফেরত সংক্রান্ত তথ্য এবং মেটাডেটা"
                : "Sales Return Information & Metadata"}
            </span>
          </div>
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
          {/* Return Invoice No */}
          <div className="space-y-1.5">
            <Label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
              {isBangla ? "রিটার্ন ইনভয়েস নং" : "Return Invoice No"}
            </Label>
            <div className="h-10 bg-muted/40 dark:bg-[#1a1d27] border border-border dark:border-white/5 rounded-lg flex items-center px-3.5">
              <span className="text-primary dark:text-indigo-400 font-bold text-xs font-mono">
                {returnData.returnNo}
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
                {formattedReturnDate}
              </span>
              <CalendarIcon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            </div>
          </div>

          {/* Original Sale Invoice */}
          <div className="space-y-1.5">
            <Label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
              {isBangla ? "মূল বিক্রয় ইনভয়েস" : "Original Sale"}
            </Label>
            <div className="h-10 bg-muted/40 dark:bg-[#1a1d27] border border-border dark:border-white/5 rounded-lg flex items-center justify-between px-3.5">
              <span className="text-foreground font-semibold text-xs font-mono truncate">
                {returnData.saleInvoiceNo}
              </span>
              {returnData.saleId && (
                <button
                  type="button"
                  onClick={() => router.push(`/sales/${returnData.saleId}`)}
                  className="text-primary hover:text-primary/80 transition-colors ml-1 shrink-0 cursor-pointer"
                  title={isBangla ? "বিক্রয় দেখুন" : "View Sale"}
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Customer */}
          <div className="space-y-1.5">
            <Label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
              {isBangla ? "গ্রাহক" : "Customer"}
            </Label>
            <div className="h-10 bg-muted/40 dark:bg-[#1a1d27] border border-border dark:border-white/5 rounded-lg flex items-center px-3.5">
              <span className="text-foreground font-semibold text-xs truncate">
                {returnData.partyName}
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
              {returnData.returnNo}
            </span>
            <span className="text-muted-foreground/40 text-[10px]">•</span>
            <span className="text-[10px] text-muted-foreground shrink-0">
              {formattedReturnDate}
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

        {/* Original Sale Reference Bar */}
        <div className="p-2.5 rounded-lg bg-muted/30 dark:bg-[#111622] border border-border/40 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold flex items-center gap-1">
              <Receipt className="h-3 w-3 text-primary" />
              {isBangla ? "মূল ইনভয়েস" : "Original Sale"}
            </span>
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-xs font-semibold text-foreground">
                {returnData.saleInvoiceNo}
              </span>
              {returnData.saleId && (
                <button
                  type="button"
                  onClick={() => router.push(`/sales/${returnData.saleId}`)}
                  className="text-primary hover:text-primary/80 transition-colors p-0.5"
                  title={isBangla ? "বিক্রয় দেখুন" : "View Sale"}
                >
                  <ExternalLink className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>

          {/* Mini financials strip */}
          <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-border/30 text-[11px]">
            <div className="text-left">
              <span className="text-[9px] text-muted-foreground block">
                {isBangla ? "মোট" : "Total"}
              </span>
              <span className="font-semibold text-foreground font-mono">
                {formatCurrency(returnData.invoiceTotal)}
              </span>
            </div>
            <div className="text-center">
              <span className="text-[9px] text-emerald-600 dark:text-emerald-400 block">
                {isBangla ? "পরিশোধিত" : "Paid"}
              </span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400 font-mono">
                {formatCurrency(returnData.paidAmount)}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[9px] text-rose-500 block">
                {isBangla ? "বাকি" : "Due"}
              </span>
              <span className="font-semibold text-rose-500 font-mono">
                {formatCurrency(returnData.dueBalance)}
              </span>
            </div>
          </div>
        </div>

        {/* Customer Banner */}
        <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-muted/30 dark:bg-[#111622] border border-border/40">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <User className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                {isBangla ? "গ্রাহক" : "Customer"}
              </p>
              <h4 className="text-xs font-bold text-foreground truncate">
                {returnData.partyName}
              </h4>
            </div>
          </div>
          {returnData.phone && returnData.phone !== "—" && (
            <a
              href={`tel:${returnData.phone}`}
              className="inline-flex items-center gap-1 text-[11px] font-mono text-primary bg-primary/10 hover:bg-primary/20 px-2 py-1 rounded-md shrink-0 transition-colors"
            >
              <Phone className="h-3 w-3" />
              <span>{returnData.phone}</span>
            </a>
          )}
        </div>
      </div>

      {/* ========================================================= */}
      {/* MAIN RESPONSIVE GRID LAYOUT                              */}
      {/* ========================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Form Content (9 Columns on Desktop) */}
        <div className="col-span-1 lg:col-span-9 space-y-4 md:space-y-6">
          {/* Return Items Container */}
          <div className="bg-card dark:bg-zinc-900/20 border border-border rounded-xl p-4 md:p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-primary shrink-0" />
                <span className="text-sm font-semibold text-foreground">
                  {isBangla ? "ফেরত পণ্য তালিকা" : "Returned Items Details"}
                </span>
              </div>
              <span className="text-xs font-semibold text-muted-foreground bg-muted/50 px-2 py-0.5 rounded-full">
                {returnData.items.length} {isBangla ? "টি আইটেম" : "items"}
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
                      {isBangla ? "বিক্রয় দর" : "Selling Price"}
                    </th>
                    <th className="px-3 py-3 text-center">
                      {isBangla ? "বিক্রয় পরিমাণ" : "Sold Qty"}
                    </th>
                    <th className="px-4 py-3 text-center">
                      {isBangla ? "ফেরত পরিমাণ" : "Return Qty"}
                    </th>
                    <th className="px-3 py-3">{isBangla ? "ফেরত টাইপ" : "Return Type"}</th>
                    <th className="px-3 py-3">{isBangla ? "কারণ" : "Reason"}</th>
                    <th className="px-3 py-3 text-right">{isBangla ? "মোট" : "Total"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {returnData.items.map((item: any, idx: number) => (
                    <tr key={item.id || idx} className="hover:bg-muted/30 transition-colors">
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
                              <TooltipContent side="top" className="max-w-[250px]">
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
                        {formatCurrency(item.unitPrice)}
                      </td>
                      <td className="px-3 py-3.5 align-middle text-center text-muted-foreground font-medium">
                        {item.maxQuantity ?? item.soldQuantity ?? item.quantity}
                      </td>
                      <td className="px-4 py-3.5 align-middle text-center">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-primary/10 text-primary font-bold text-xs">
                          {item.quantity}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 align-middle">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-muted/50 border border-border text-xs font-semibold text-foreground capitalize">
                          {getReturnTypeLabel(item.returnType)}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 align-middle">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-muted/50 border border-border text-xs text-muted-foreground capitalize">
                          {getReasonLabel(item.reason)}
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
              {returnData.items.map((item: any, idx: number) => (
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
                          {item.sku && item.sku !== "—" ? `SKU: ${item.sku}` : ""}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-xs font-bold font-mono text-primary">
                        {formatCurrency(item.total)}
                      </span>
                    </div>
                  </div>

                  {/* Middle Row: Rate & Quantity Info */}
                  <div className="flex items-center justify-between text-xs text-muted-foreground pt-1.5 border-t border-border/40">
                    <div className="text-[11px] font-medium">
                      <span>
                        {item.quantity} × {formatCurrency(item.unitPrice)}
                      </span>
                      <span className="text-muted-foreground/50 mx-1.5">•</span>
                      <span>
                        {isBangla ? "বিক্রয়:" : "Sold:"}{" "}
                        {item.maxQuantity ?? item.soldQuantity ?? item.quantity}
                      </span>
                    </div>

                    <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-primary/10 text-primary font-bold text-xs">
                      {isBangla ? "ফেরত:" : "Return:"} {item.quantity}
                    </span>
                  </div>

                  {/* Badges Row: Return Type, Reason, Batch */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[9px] bg-muted/60 border border-border px-2 py-0.5 rounded text-foreground font-medium capitalize">
                      {getReturnTypeLabel(item.returnType)}
                    </span>
                    <span className="text-[9px] bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded font-medium capitalize">
                      {getReasonLabel(item.reason)}
                    </span>
                    {item.batchNo && item.batchNo !== "—" && (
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
                  {formatCurrency(subtotalRefund)}
                </span>
              </div>
            </div>
          </div>

          {/* Notes & Document/Image Card */}
          <div className="bg-card dark:bg-zinc-900/20 border border-border rounded-xl p-4 md:p-5 shadow-xs space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Remarks/Notes */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-foreground">
                  {isBangla ? "মন্তব্য বা বিশেষ নির্দেশনা" : "Remarks or Special Notes"}
                </Label>
                <div className="bg-muted/30 dark:bg-background/50 border border-border rounded-lg p-3 text-xs text-muted-foreground min-h-[80px]">
                  {returnData.notes ||
                    (isBangla ? "কোনো বিশেষ মন্তব্য নেই" : "No special remarks")}
                </div>
              </div>

              {/* Document Image Preview */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-foreground">
                  {isBangla ? "প্রমাণ ডকুমেন্ট বা ছবি" : "Return Image / Document"}
                </Label>
                {returnData.imageUrl ? (
                  <div className="relative h-28 md:h-32 w-full rounded-lg border border-border bg-muted/20 overflow-hidden flex items-center justify-center">
                    <img
                      src={returnData.imageUrl}
                      alt="Return proof"
                      className="h-full w-full object-contain p-1"
                    />
                  </div>
                ) : (
                  <div className="h-28 md:h-32 w-full rounded-lg border-2 border-dashed border-input bg-muted/20 flex flex-col items-center justify-center text-center p-4">
                    <ImageIcon className="h-6 w-6 text-muted-foreground mb-1.5 opacity-50" />
                    <span className="text-xs text-muted-foreground">
                      {isBangla ? "কোনো ছবি সংযুক্ত নেই" : "No image attached"}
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
                  {formatCurrency(subtotalRefund)}
                </span>
              </div>

              {/* Grand Total */}
              <div className="flex justify-between items-center border-t border-border pt-2.5 text-sm font-bold">
                <span className="text-foreground">
                  {isBangla ? "সর্বমোট ফেরতযোগ্য" : "Grand Total"}
                </span>
                <span className="text-primary text-base font-mono">
                  {formatCurrency(grandTotalRefund)}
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
                    const isActive = returnData.refundMethod?.toLowerCase().includes(m.id);
                    return (
                      <div
                        key={m.id}
                        className={cn(
                          "flex flex-col items-center gap-1 py-2 rounded-lg border",
                          isActive
                            ? cn(m.bgClass, m.borderClass)
                            : "border-border/40 bg-muted/20 opacity-50",
                        )}
                      >
                        <Icon
                          size={16}
                          className={isActive ? m.colorClass : "text-muted-foreground"}
                          strokeWidth={2}
                        />
                        <span
                          className={cn(
                            "text-[10px] font-medium",
                            isActive ? m.colorClass : "text-muted-foreground",
                          )}
                        >
                          {isBangla ? m.labelBn : m.label}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {returnData.accountId && (
                  <div className="flex justify-between items-center text-xs text-muted-foreground bg-muted/30 p-2 rounded-lg border border-border">
                    <span>{isBangla ? "অ্যাকাউন্ট" : "Account"}:</span>
                    <span className="font-semibold text-foreground font-mono">
                      {returnData.accountId}
                    </span>
                  </div>
                )}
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
                <span>{isBangla ? "মোট আইটেম" : "Total Return Items"}</span>
                <span className="font-semibold text-foreground font-mono">
                  {returnData.items.length}
                </span>
              </div>

              <div className="flex justify-between items-center text-muted-foreground">
                <span>{isBangla ? "আইটেম উপমোট" : "Item Subtotal"}</span>
                <span className="font-semibold text-foreground font-mono">
                  {formatCurrency(subtotalRefund)}
                </span>
              </div>

              {/* Grand Total */}
              <div className="flex justify-between items-center border-t border-border pt-3 text-sm font-bold">
                <span className="text-foreground">
                  {isBangla ? "সর্বমোট ফেরতযোগ্য" : "Grand Total"}
                </span>
                <span className="text-primary text-base font-mono">
                  {formatCurrency(grandTotalRefund)}
                </span>
              </div>

              {/* Refund Method Section */}
              <div className="pt-3 border-t border-border space-y-3">
                <Label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                  {isBangla ? "রিফান্ড মাধ্যম" : "Refund Method"}
                </Label>

                <div className="grid grid-cols-3 gap-2">
                  {METHODS.map((m) => {
                    const Icon = m.icon;
                    const isActive = returnData.refundMethod?.toLowerCase().includes(m.id);
                    return (
                      <div
                        key={m.id}
                        className={cn(
                          "flex flex-col items-center gap-1 py-2 rounded-lg border",
                          isActive
                            ? cn(m.bgClass, m.borderClass)
                            : "border-border/40 bg-muted/20 opacity-50",
                        )}
                      >
                        <Icon
                          size={16}
                          className={isActive ? m.colorClass : "text-muted-foreground"}
                          strokeWidth={2}
                        />
                        <span
                          className={cn(
                            "text-[10px] font-medium",
                            isActive ? m.colorClass : "text-muted-foreground",
                          )}
                        >
                          {isBangla ? m.labelBn : m.label}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {returnData.accountId && (
                  <div className="flex justify-between items-center text-xs text-muted-foreground bg-muted/30 p-2 rounded-lg border border-border">
                    <span>{isBangla ? "অ্যাকাউন্ট" : "Account"}:</span>
                    <span className="font-semibold text-foreground font-mono">
                      {returnData.accountId}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-3 pt-3 border-t border-border flex flex-col pointer-events-auto">
              <Button
                type="button"
                onClick={handlePrint}
                className="w-full h-10 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold flex items-center justify-center gap-1.5 cursor-pointer text-xs transition-colors"
              >
                <Printer className="h-4 w-4" />
                <span>{isBangla ? "প্রিন্ট করুন" : "Print Invoice"}</span>
              </Button>

              <Button
                type="button"
                onClick={() => router.push("/sales/returns")}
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
        <div className="flex items-center gap-2 max-w-lg mx-auto">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/sales/returns")}
            className="h-10 px-3 bg-secondary/60 hover:bg-secondary text-secondary-foreground border-border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">{isBangla ? "ফিরে যান" : "Back"}</span>
          </Button>

          <Button
            type="button"
            onClick={handlePrint}
            className="flex-1 h-10 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Printer className="h-4 w-4" />
            <span>{isBangla ? "ইনভয়েস প্রিন্ট" : "Print Invoice"}</span>
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function SalesReturnDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      }
    >
      <SalesReturnDetailsContent />
    </Suspense>
  );
}
