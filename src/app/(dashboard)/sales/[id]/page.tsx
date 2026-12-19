// Hello Khata OS - Sale Details View Page
// হ্যালো খাতা - বিক্রয় বিবরণ পেজ

"use client";

import { useState, useEffect, useMemo, Suspense, Fragment } from "react";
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
  ArrowLeft,
  User,
  Loader2,
  Sparkles,
  Gift,
  Phone,
  Calendar as CalendarIcon,
  Receipt,
  Printer,
  Download,
  Eye,
  Banknote,
  CreditCard,
  Smartphone,
  Package,
  Store,
  Undo2,
} from "lucide-react";
import { useCurrency, useAppTranslation } from "@/hooks/useAppTranslation";
import { useGetSaleById } from "@/hooks/api/useSales";
import { useGetBranches } from "@/hooks/api/useBranches";
import { useParty } from "@/hooks/api/useParties";
import { useSessionStore } from "@/stores/sessionStore";
import { useBranchStore } from "@/stores/branchStore";
import {
  useInvoiceActions,
  InvoiceOffscreen,
  InvoicePreviewDialog,
} from "@/components/invoice/InvoiceActions";
import { InvoiceData, InvoiceItem } from "@/types/invoice";
import { resolveRealBusinessInfo } from "@/utils/buildInvoiceData";
import { amountToWords } from "@/utils/numberToWords";
import { cn } from "@/lib/utils";

const METHODS = [
  {
    id: "cash",
    label: "Cash",
    labelBn: "নগদ",
    icon: Banknote,
    colorClass: "text-emerald-500",
    bgClass: "bg-emerald-500/10",
    borderClass: "border-emerald-500/20",
  },
  {
    id: "bank",
    label: "Bank/Card",
    labelBn: "ব্যাংক/কার্ড",
    icon: CreditCard,
    colorClass: "text-blue-500",
    bgClass: "bg-blue-500/10",
    borderClass: "border-blue-500/20",
  },
  {
    id: "mobile_banking",
    label: "Mobile Banking",
    labelBn: "মোবাইল ব্যাংকিং",
    icon: Smartphone,
    colorClass: "text-orange-500",
    bgClass: "bg-orange-500/10",
    borderClass: "border-orange-500/20",
  },
];

function SaleDetailsContent() {
  const router = useRouter();
  const params = useParams();
  const id = (params?.id as string) || "";
  const { isBangla } = useAppTranslation();
  const { formatCurrency } = useCurrency();

  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [invoiceSettings, setInvoiceSettings] = useState<any>({});

  // Synchronize invoice settings from localStorage
  useEffect(() => {
    try {
      if (typeof window !== "undefined") {
        const saved = localStorage.getItem("hk_invoice_settings");
        if (saved) {
          setInvoiceSettings(JSON.parse(saved));
        }
      }
    } catch (e) {
      console.error("Error reading saved invoice settings:", e);
    }
  }, []);

  // Business, user and branch stores for fallback invoice info
  const sessionBusiness = useSessionStore((state) => state.business);
  const sessionUser = useSessionStore((state) => state.user);
  const currentBranch = useBranchStore((state) => state.currentBranch);
  const { data: branchesData } = useGetBranches();
  const activeBranch = useMemo(() => {
    const list = Array.isArray(branchesData) ? branchesData : [];
    return (
      list.find(
        (b: any) => b.id === (currentBranch?.id || sessionUser?.branchId),
      ) ||
      list.find((b: any) => b.isMain) ||
      list[0] ||
      currentBranch
    );
  }, [branchesData, currentBranch, sessionUser?.branchId]);

  // Fetch real sale details from API
  const { data: apiSaleData, isLoading } = useGetSaleById(id);
  const txData = apiSaleData?.data || apiSaleData;

  // Resolve customer party details if available
  const partyId = txData?.partyId || txData?.party?.id || "";
  const { data: partyData } = useParty(partyId, { enabled: !!partyId });
  const party = partyData?.data || partyData || txData?.party || {};

  const customerName =
    txData?.customerName ||
    party?.name ||
    txData?.partyName ||
    (isBangla ? "খুচরা গ্রাহক" : "Retail Customer");

  const customerPhone =
    txData?.customerPhone || txData?.phone || party?.phone || "—";

  const invoiceNo = txData?.invoiceNo || (id ? `INV-${id.slice(-6)}` : "—");
  const invoiceDate = txData?.createdAt
    ? new Date(txData.createdAt)
    : new Date();
  const formattedDate = format(invoiceDate, "dd MMM yyyy");
  const notes = txData?.notes || "";

  const branchName =
    currentBranch?.name ||
    txData?.branch?.name ||
    (isBangla ? "প্রধান শাখা" : "Main Branch");

  const creatorName =
    txData?.creator?.name ||
    txData?.createdByUser?.name ||
    txData?.user?.name ||
    (isBangla ? "অ্যাডমিন" : "Admin");

  // Selected items formatted for the table & mobile view
  const selectedItems = useMemo(() => {
    if (!txData?.items) return [];
    return txData.items.map((item: any, idx: number) => {
      const rawPrice = Number(item.unitPrice ?? item.price ?? 0);
      const rawQty = Number(item.quantity ?? 1);
      const rawDiscount = Number(item.discount ?? item.discountFlat ?? 0);
      const lineTotal = Number(item.total ?? rawPrice * rawQty - rawDiscount);

      return {
        id: item.id || String(idx),
        itemId: item.itemId || item.id,
        itemName: item.itemName || item.item?.name || "Product",
        sku: item.sku || item.item?.sku || "",
        batchNo: item.batchNo || item.batch?.batchNumber || item.batchId || "—",
        unit:
          item?.unit?.symbol ||
          item?.unit?.name ||
          (typeof item?.unit === "string" ? item.unit : "") ||
          item?.item?.unit?.symbol ||
          item?.item?.unit?.name ||
          (typeof item?.item?.unit === "string" ? item.item.unit : ""),
        quantity: rawQty,
        unitPrice: rawPrice,
        discountFlat: rawDiscount,
        total: lineTotal,
        imageUrl: item.imageUrl || item.item?.imageUrl || "",
        appliedOffer: item.appliedOffer || item.offer || null,
        chargedQuantity: item.chargedQuantity ?? rawQty,
        freeQuantity: Number(item.freeQuantity || 0),
        offerSavings: Number(item.offerSavings || 0),
      };
    });
  }, [txData]);

  // Calculations matching new sale page
  const rawSubtotal = Number(
    txData?.subtotal ??
      selectedItems.reduce(
        (acc: number, it: any) => acc + it.unitPrice * it.quantity,
        0,
      ),
  );
  const totalDiscount = Number(txData?.discount || 0);
  const totalOfferSavings = Number(
    txData?.totalOfferSavings ??
      selectedItems.reduce(
        (acc: number, it: any) => acc + (it.offerSavings || 0),
        0,
      ),
  );
  const taxVal = Number(txData?.tax || 0);
  const additionalChargeVal = Number(
    txData?.additionalCharge ?? txData?.additionalCharges ?? 0,
  );
  const grandTotal = Number(
    txData?.total ?? rawSubtotal - totalDiscount + taxVal + additionalChargeVal,
  );
  const rawPaymentsTotal = Array.isArray(txData?.payments)
    ? txData.payments.reduce(
        (sum: number, p: any) => sum + Number(p.amount || 0),
        0,
      )
    : Array.isArray(txData?.paymentMethods)
      ? txData.paymentMethods.reduce(
          (sum: number, p: any) => sum + Number(p.amount || 0),
          0,
        )
      : 0;

  const paidAmount = Number(
    txData?.paidAmount ??
      txData?.paid ??
      (rawPaymentsTotal > 0 ? rawPaymentsTotal : 0),
  );
  const due = Number(
    txData?.dueAmount !== undefined && txData?.dueAmount !== null
      ? txData.dueAmount
      : Math.max(0, grandTotal - paidAmount),
  );
  const changeReturned = Math.max(0, paidAmount - grandTotal);

  const paymentMethod = (txData?.paymentMethod || "cash").toLowerCase();

  const status = useMemo(() => {
    if (due <= 0) {
      return {
        label: "PAID",
        labelBn: "পরিশোধিত",
        color:
          "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
      };
    }
    if (paidAmount > 0) {
      return {
        label: "PARTIAL",
        labelBn: "আংশিক",
        color:
          "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20",
      };
    }
    return {
      label: "DUE",
      labelBn: "বাকি",
      color:
        "text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/20",
    };
  }, [due, paidAmount]);

  // Constructed Invoice Data Object based on real business & user's Invoice Settings
  const invoiceData: InvoiceData = useMemo(() => {
    const business = resolveRealBusinessInfo({
      sessionBusiness,
      sessionUser,
      branch: activeBranch,
      txBusiness: txData?.business,
      txBranch: txData?.branch,
      settings: invoiceSettings,
      isBangla,
    });

    const customer = {
      name: customerName,
      phone: customerPhone !== "—" ? customerPhone : undefined,
      address: party?.address || undefined,
    };

    const items: InvoiceItem[] = selectedItems.map((item: any) => ({
      id: item.id,
      name: item.itemName,
      qty: item.quantity,
      price: item.unitPrice,
      unit: item.unit || "",
    }));

    const statusStr: "PAID" | "DUE" | "PARTIAL" =
      due <= 0 ? "PAID" : paidAmount > 0 ? "PARTIAL" : "DUE";

    const paidBn = paidAmount > 0 ? amountToWords(paidAmount, true) : undefined;
    const paidEn =
      paidAmount > 0 ? amountToWords(paidAmount, false) : undefined;

    return {
      invoiceNumber: invoiceNo,
      date: format(invoiceDate, "dd MMM yyyy"),
      status: statusStr,
      business,
      customer,
      items,
      subtotal: rawSubtotal,
      discount: totalDiscount > 0 ? totalDiscount : undefined,
      tax: taxVal > 0 ? taxVal : undefined,
      additionalCharges:
        additionalChargeVal > 0 ? additionalChargeVal : undefined,
      paidAmount,
      dueAmount: due,
      changeAmount: changeReturned > 0 ? changeReturned : undefined,
      returnPolicy:
        invoiceSettings?.returnPolicy ||
        (isBangla
          ? "পণ্য বিক্রয়ের ৭ দিনের মধ্যে ক্যাশ মেমোসহ পরিবর্তনযোগ্য। ব্যবহৃত বা ক্ষতিগ্রস্ত পণ্য ফেরতযোগ্য নয়।"
          : "Exchangeable within 7 days of purchase with cash memo. Used or damaged goods are not returnable."),
      footerNote:
        invoiceSettings?.footerNote ||
        (isBangla
          ? "ধন্যবাদ আপনার কেনাকাটার জন্য!"
          : "Thank you for your business!"),
      paperSize: (invoiceSettings?.paperSize as "A4" | "A5") || "A4",
      printerType:
        (invoiceSettings?.printerType as "normal" | "thermal") || "normal",
      inWords: isBangla ? paidBn : paidEn,
      inWordsBn: paidBn,
      inWordsEn: paidEn,
    };
  }, [
    txData,
    selectedItems,
    customerName,
    customerPhone,
    party,
    invoiceNo,
    invoiceDate,
    rawSubtotal,
    totalDiscount,
    taxVal,
    paidAmount,
    due,
    changeReturned,
    sessionBusiness,
    sessionUser,
    activeBranch,
    invoiceSettings,
    isBangla,
  ]);

  // Reusable invoice actions hook from InvoiceActions
  const { invoiceRef, isDownloading, handleDownloadPdf, handlePrint } =
    useInvoiceActions(invoiceData, isBangla);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!txData) {
    return (
      <div className="bg-card border border-border rounded-xl p-12 text-center space-y-3">
        <div className="h-12 w-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto">
          <Receipt className="h-6 w-6" />
        </div>
        <h3 className="text-base font-semibold text-foreground">
          {isBangla ? "বিক্রয় তথ্য পাওয়া যায়নি" : "Sale Record Not Found"}
        </h3>
        <Button variant="outline" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          {isBangla ? "পেছনে ফিরে যান" : "Go Back"}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6 pb-24 lg:pb-0">
      {/* Top Header Section */}
      <PageHeader
        title={
          isBangla
            ? `বিক্রয় বিবরণ #${invoiceNo}`
            : `Sale Details #${invoiceNo}`
        }
        showBack
        fallbackHref="/sales"
      />

      {/* ========================================================= */}
      {/* 1. METADATA CARDS: DESKTOP & MOBILE VIEWS                 */}
      {/* ========================================================= */}

      {/* Desktop Metadata Card (md and up) */}
      <div className="hidden md:block bg-card dark:bg-zinc-900/20 border border-border rounded-xl p-5 space-y-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
          <span className="text-[13px] font-bold text-foreground">
            {isBangla
              ? "বিক্রয় সংক্রান্ত তথ্য এবং মেটাডেটা"
              : "Sale Information & Metadata"}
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
          {/* Sale Invoice No */}
          <div className="space-y-1.5">
            <Label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
              {isBangla ? "ইনভয়েস নম্বর" : "Sale Invoice No"}
            </Label>
            <div className="h-10 bg-muted/40 dark:bg-[#1a1d27] border border-border dark:border-white/5 rounded-lg flex items-center px-3.5">
              <span className="text-primary dark:text-indigo-400 font-bold text-xs font-mono">
                {invoiceNo}
              </span>
            </div>
          </div>

          {/* Sale Date */}
          <div className="space-y-1.5">
            <Label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
              {isBangla ? "বিক্রয়ের তারিখ" : "Sale Date"}
            </Label>
            <div className="h-10 bg-muted/40 dark:bg-[#1a1d27] border border-border dark:border-white/5 rounded-lg flex items-center justify-between px-3.5">
              <span className="text-foreground font-semibold text-xs">
                {formattedDate}
              </span>
              <CalendarIcon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            </div>
          </div>

          {/* Customer */}
          <div className="space-y-1.5">
            <Label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
              {isBangla ? "গ্রাহক" : "Customer"}
            </Label>
            <div className="h-10 bg-muted/40 dark:bg-[#1a1d27] border border-border dark:border-white/5 rounded-lg flex items-center px-3.5">
              <span className="text-foreground font-semibold text-xs truncate">
                {customerName}
              </span>
            </div>
          </div>

          {/* Branch / Responsible */}
          <div className="space-y-1.5">
            <Label className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
              {isBangla ? "শাখা / দায়িত্বশীল" : "Branch / Handled By"}
            </Label>
            <div className="h-10 bg-muted/40 dark:bg-[#1a1d27] border border-border dark:border-white/5 rounded-lg flex items-center px-3.5">
              <span className="text-foreground font-semibold text-xs truncate">
                {branchName} ({creatorName})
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
                {customerName}
              </h4>
            </div>
          </div>
          {customerPhone && customerPhone !== "—" && (
            <a
              href={`tel:${customerPhone}`}
              className="inline-flex items-center gap-1 text-[11px] font-mono text-primary bg-primary/10 hover:bg-primary/20 px-2 py-1 rounded-md shrink-0 transition-colors"
            >
              <Phone className="h-3 w-3" />
              <span>{customerPhone}</span>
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
                  {isBangla
                    ? "বিক্রয়কৃত পণ্য ও মূল্য বিবরণী"
                    : "Items & Pricing"}
                </span>
              </div>
              <span className="text-xs font-semibold text-muted-foreground bg-muted/50 px-2 py-0.5 rounded-full">
                {selectedItems.length} {isBangla ? "টি আইটেম" : "items"}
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
                    <th className="px-3 py-3 w-[28%]">
                      {isBangla ? "পণ্য বা ডেসক্রিপশন" : "Item"}
                    </th>
                    <th className="px-3 py-3 w-[12%] text-center">
                      {isBangla ? "ব্যাচ নং" : "Batch No"}
                    </th>
                    <th className="px-3 py-3 w-[10%] text-center">
                      {isBangla ? "পরিমাণ" : "Qty"}
                    </th>
                    <th className="px-3 py-3 w-[12%] text-center">
                      {isBangla ? "মূল্য / দর" : "Rate"}
                    </th>
                    <th className="px-3 py-3 w-[14%] text-center">
                      {isBangla ? "অফার / ছাড়" : "Offers / Disc"}
                    </th>
                    <th className="px-3 py-3 w-[12%] text-center">
                      {isBangla ? "মোট" : "Amount"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {selectedItems.map((rawItem: any, idx: number) => {
                    const itemId = rawItem.id || `item-${idx}`;
                    const itemName = rawItem.itemName || "—";
                    const quantity = rawItem.quantity || 0;
                    const unitPrice = rawItem.unitPrice || 0;
                    const total = rawItem.total || 0;
                    const sku = rawItem.sku || "";
                    const unit = rawItem.unit || "";
                    const batchNo = rawItem.batchNo || "—";

                    return (
                      <Fragment key={itemId}>
                        <tr className="hover:bg-muted/30 transition-colors">
                          <td className="px-3 py-3 font-semibold text-amber-600 dark:text-amber-500/80 align-middle text-center">
                            {idx + 1}
                          </td>

                          {/* Product Image, Name with Tooltip, SKU */}
                          <td className="px-3 py-3 align-middle">
                            <div className="flex items-center gap-3">
                              {rawItem.imageUrl ? (
                                <img
                                  src={rawItem.imageUrl}
                                  alt={itemName}
                                  className="h-8 w-8 rounded object-cover border border-border shrink-0"
                                />
                              ) : (
                                <div className="h-8 w-8 rounded bg-muted/60 flex items-center justify-center border border-border/60 shrink-0 text-muted-foreground">
                                  <Package className="h-4 w-4" />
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

                          {/* Quantity */}
                          <td className="px-3 py-3 align-middle text-center font-semibold text-foreground text-sm">
                            {quantity} ({unit})
                          </td>

                          {/* Rate */}
                          <td className="px-3 py-3 align-middle text-center font-semibold text-foreground font-mono">
                            {formatCurrency(unitPrice)}
                          </td>

                          {/* Offers / Discounts */}
                          <td className="px-3 py-3 align-middle text-center">
                            {rawItem.appliedOffer ? (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-600 dark:text-purple-400 text-[10px] font-semibold border border-purple-500/20">
                                <Sparkles className="h-2.5 w-2.5" />
                                {rawItem.appliedOffer.title ||
                                  rawItem.appliedOffer.name}
                              </span>
                            ) : rawItem.freeQuantity > 0 ? (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-semibold border border-emerald-500/20">
                                <Gift className="h-2.5 w-2.5" />+
                                {rawItem.freeQuantity} Free
                              </span>
                            ) : rawItem.discountFlat > 0 ? (
                              <span className="text-amber-600 dark:text-amber-400 font-mono text-[11px] font-semibold">
                                -{formatCurrency(rawItem.discountFlat)}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>

                          {/* Row Total */}
                          <td className="px-3 py-3 align-middle text-center font-bold text-primary font-mono text-sm">
                            {formatCurrency(total)}
                          </td>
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
              {selectedItems.map((rawItem: any, idx: number) => {
                const itemId = rawItem.id || `item-${idx}`;
                const itemName = rawItem.itemName || "—";
                const quantity = rawItem.quantity || 0;
                const unitPrice = rawItem.unitPrice || 0;
                const total = rawItem.total || 0;
                const sku = rawItem.sku || "";
                const unit = rawItem.unit || "";
                const batchNo = rawItem.batchNo || "";
                const itemImg = rawItem.imageUrl;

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
                      </div>
                    </div>

                    {/* Bottom Row: Qty x Rate and Badges */}
                    <div className="flex flex-wrap items-center justify-between gap-1.5 pt-2 border-t border-border/40 text-xs">
                      <div className="text-[11px] font-medium text-muted-foreground">
                        <span className="font-semibold text-foreground">
                          {quantity} {unit}
                        </span>
                        {" × "}
                        <span>{formatCurrency(unitPrice)}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {batchNo && batchNo !== "—" && (
                          <span className="text-[9px] bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 px-1.5 py-0.5 rounded font-mono font-medium">
                            {isBangla ? "ব্যাচ:" : "Batch:"} {batchNo}
                          </span>
                        )}
                        {rawItem.appliedOffer && (
                          <span className="text-[9px] bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 px-1.5 py-0.5 rounded font-medium flex items-center gap-0.5">
                            <Sparkles className="h-2.5 w-2.5" />
                            {rawItem.appliedOffer.title ||
                              rawItem.appliedOffer.name}
                          </span>
                        )}
                        {rawItem.freeQuantity > 0 && (
                          <span className="text-[9px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded font-medium flex items-center gap-0.5">
                            <Gift className="h-2.5 w-2.5" />+
                            {rawItem.freeQuantity} Free
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Notes Card */}
          {notes && (
            <div className="bg-card dark:bg-zinc-900/20 border border-border rounded-xl p-4 md:p-5 space-y-2 shadow-xs">
              <Label className="text-xs font-semibold text-foreground">
                {isBangla
                  ? "মন্তব্য বা বিশেষ নির্দেশনা"
                  : "Remarks or Special Notes"}
              </Label>
              <div className="bg-muted/30 dark:bg-background/50 border border-border rounded-lg p-3 text-xs text-muted-foreground">
                {notes}
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* MOBILE SALE SUMMARY (< md)                                */}
          {/* ========================================================= */}
          <div className="md:hidden bg-card dark:bg-zinc-900/20 border border-border rounded-xl p-4 space-y-3.5 shadow-xs">
            <h3 className="text-sm font-semibold text-foreground border-b border-border pb-2">
              {isBangla ? "বিক্রয় সারাংশ" : "Sale Summary"}
            </h3>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between items-center text-muted-foreground">
                <span>{isBangla ? "আইটেম উপমোট" : "Item Subtotal"}</span>
                <span className="font-semibold text-foreground font-mono">
                  {formatCurrency(rawSubtotal)}
                </span>
              </div>

              {totalDiscount > 0 && (
                <div className="flex justify-between items-center text-amber-600 dark:text-amber-400">
                  <span>{isBangla ? "ছাড়" : "Discount"}</span>
                  <span className="font-semibold font-mono">
                    -{formatCurrency(totalDiscount)}
                  </span>
                </div>
              )}

              {totalOfferSavings > 0 && (
                <div className="flex justify-between items-center text-purple-600 dark:text-purple-400">
                  <span className="flex items-center gap-1">
                    <Sparkles className="h-3 w-3" />
                    {isBangla ? "অফার সাশ্রয়" : "Offer Savings"}
                  </span>
                  <span className="font-semibold font-mono">
                    -{formatCurrency(totalOfferSavings)}
                  </span>
                </div>
              )}

              {taxVal > 0 && (
                <div className="flex justify-between items-center text-muted-foreground">
                  <span>{isBangla ? "ট্যাক্স (VAT)" : "Tax (VAT)"}</span>
                  <span className="font-semibold text-foreground font-mono">
                    +{formatCurrency(taxVal)}
                  </span>
                </div>
              )}

              {additionalChargeVal > 0 && (
                <div className="flex justify-between items-center text-muted-foreground">
                  <span>
                    {isBangla ? "অতিরিক্ত চার্জ" : "Additional Charges"}
                  </span>
                  <span className="font-semibold text-foreground font-mono">
                    +{formatCurrency(additionalChargeVal)}
                  </span>
                </div>
              )}

              {/* Grand Total */}
              <div className="flex justify-between items-center border-t border-border pt-2.5 text-sm font-bold">
                <span className="text-foreground">
                  {isBangla ? "সর্বমোট" : "Grand Total"}
                </span>
                <span className="text-primary text-base font-mono">
                  {formatCurrency(grandTotal)}
                </span>
              </div>

              {/* Payment Section */}
              <div className="flex justify-between items-center text-muted-foreground pt-2 border-t border-border/40">
                <span>{isBangla ? "পরিশোধিত" : "Paid Amount"}</span>
                <span className="font-bold text-foreground font-mono">
                  {formatCurrency(paidAmount)}
                </span>
              </div>

              {due > 0 && (
                <div className="flex justify-between items-center text-rose-500 font-bold">
                  <span>{isBangla ? "বাকি পরিমাণ" : "Due Amount"}</span>
                  <span className="font-mono">{formatCurrency(due)}</span>
                </div>
              )}

              {changeReturned > 0 && (
                <div className="flex justify-between items-center text-blue-500 font-bold">
                  <span>{isBangla ? "ফেরত (Change)" : "Change Return"}</span>
                  <span className="font-mono">
                    {formatCurrency(changeReturned)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* ========================================================= */}
          {/* MD SCREENS ONLY (768px - 1024px): PAYMENT METHODS & SUMMARY */}
          {/* ========================================================= */}
          <div className="hidden md:grid md:grid-cols-2 lg:hidden gap-4 md:gap-6 items-start">
            {/* Left Side: Payment Methods */}
            <div className="bg-card dark:bg-zinc-900/20 border border-border rounded-xl p-4 md:p-5 space-y-4 shadow-xs">
              <div className="flex items-center justify-between border-b border-border pb-2.5">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-primary shrink-0" />
                  <h3 className="text-sm font-semibold text-foreground">
                    {isBangla ? "পেমেন্ট পদ্ধতি" : "Payment Methods"}
                  </h3>
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-primary capitalize font-mono">
                  {paymentMethod}
                </span>
              </div>

              {/* Payment Method Badges */}
              <div className="space-y-1.5">
                <Label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  {isBangla ? "পেমেন্ট মাধ্যম" : "Payment Method"}
                </Label>
                <div className="grid grid-cols-3 gap-2">
                  {METHODS.map((m) => {
                    const Icon = m.icon;
                    const active = paymentMethod.includes(m.id);
                    return (
                      <div
                        key={m.id}
                        className={cn(
                          "flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl border text-xs font-semibold transition-all",
                          active
                            ? cn(
                                m.bgClass,
                                m.borderClass,
                                m.colorClass,
                                "ring-1 ring-primary/20 shadow-xs",
                              )
                            : "border-border/40 bg-muted/20 opacity-40 text-muted-foreground",
                        )}
                      >
                        <Icon size={14} className="shrink-0" />
                        <span className="truncate">
                          {isBangla ? m.labelBn : m.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Multiple Payment Breakdown if available */}
              {Array.isArray(txData?.payments) && txData.payments.length > 0 ? (
                <div className="pt-2 border-t border-border/40 space-y-2">
                  <Label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                    {isBangla ? "পেমেন্ট বিবরণী" : "Payment Breakdown"}
                  </Label>
                  <div className="space-y-1.5">
                    {txData.payments.map((p: any, idx: number) => (
                      <div
                        key={p.id || idx}
                        className="flex justify-between items-center text-xs bg-muted/20 px-2.5 py-1.5 rounded-lg border border-border/40"
                      >
                        <span className="capitalize text-muted-foreground font-medium flex items-center gap-1.5">
                          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                          {p.paymentType ||
                            p.method ||
                            (isBangla ? "পেমেন্ট" : "Payment")}
                        </span>
                        <span className="font-mono font-bold text-foreground">
                          {formatCurrency(p.amount || 0)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : Array.isArray(txData?.paymentMethods) &&
                txData.paymentMethods.length > 0 ? (
                <div className="pt-2 border-t border-border/40 space-y-2">
                  <Label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                    {isBangla ? "পেমেন্ট বিবরণী" : "Payment Breakdown"}
                  </Label>
                  <div className="space-y-1.5">
                    {txData.paymentMethods.map((p: any, idx: number) => (
                      <div
                        key={p.id || idx}
                        className="flex justify-between items-center text-xs bg-muted/20 px-2.5 py-1.5 rounded-lg border border-border/40"
                      >
                        <span className="capitalize text-muted-foreground font-medium flex items-center gap-1.5">
                          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                          {p.paymentType ||
                            p.method ||
                            (isBangla ? "পেমেন্ট" : "Payment")}
                        </span>
                        <span className="font-mono font-bold text-foreground">
                          {formatCurrency(p.amount || 0)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Payment Summary Box */}
              <div className="bg-muted/30 dark:bg-background/40 rounded-xl p-3 border border-border/40 space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground font-medium">
                    {isBangla ? "পরিশোধিত টাকা" : "Paid Amount"}
                  </span>
                  <span className="font-bold text-foreground font-mono">
                    {formatCurrency(paidAmount)}
                  </span>
                </div>

                {due > 0 ? (
                  <div className="flex justify-between items-center text-xs text-rose-500 font-bold border-t border-border/40 pt-2">
                    <span>{isBangla ? "বাকি পরিমাণ" : "Due Amount"}</span>
                    <span className="font-mono">{formatCurrency(due)}</span>
                  </div>
                ) : (
                  <div className="flex justify-between items-center text-xs text-emerald-600 dark:text-emerald-400 font-bold border-t border-border/40 pt-2">
                    <span>{isBangla ? "অবস্থা" : "Status"}</span>
                    <span>{isBangla ? "সম্পূর্ণ পরিশোধিত" : "Fully Paid"}</span>
                  </div>
                )}

                {changeReturned > 0 && (
                  <div className="flex justify-between items-center text-xs text-blue-500 font-bold border-t border-border/40 pt-2">
                    <span>{isBangla ? "ফেরত (Change)" : "Change Return"}</span>
                    <span className="font-mono">
                      {formatCurrency(changeReturned)}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Right Side: Order Summary */}
            <div className="bg-card dark:bg-zinc-900/20 border border-border rounded-xl p-4 md:p-5 space-y-3.5 shadow-xs">
              <div className="flex items-center justify-between border-b border-border pb-2.5">
                <div className="flex items-center gap-2">
                  <Receipt className="h-4 w-4 text-primary shrink-0" />
                  <h3 className="text-sm font-semibold text-foreground">
                    {isBangla ? "অর্ডার সারাংশ" : "Order Summary"}
                  </h3>
                </div>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between items-center text-muted-foreground">
                  <span>{isBangla ? "আইটেম উপমোট" : "Item Subtotal"}</span>
                  <span className="font-semibold text-foreground font-mono">
                    {formatCurrency(rawSubtotal)}
                  </span>
                </div>

                {totalDiscount > 0 && (
                  <div className="flex justify-between items-center text-amber-600 dark:text-amber-400">
                    <span>{isBangla ? "ছাড়" : "Discount"}</span>
                    <span className="font-semibold font-mono">
                      -{formatCurrency(totalDiscount)}
                    </span>
                  </div>
                )}

                {totalOfferSavings > 0 && (
                  <div className="flex justify-between items-center text-purple-600 dark:text-purple-400">
                    <span className="flex items-center gap-1">
                      <Sparkles className="h-3 w-3" />
                      {isBangla ? "অফার সাশ্রয়" : "Offer Savings"}
                    </span>
                    <span className="font-semibold font-mono">
                      -{formatCurrency(totalOfferSavings)}
                    </span>
                  </div>
                )}

                {taxVal > 0 && (
                  <div className="flex justify-between items-center text-muted-foreground">
                    <span>{isBangla ? "ট্যাক্স (VAT)" : "Tax (VAT)"}</span>
                    <span className="font-semibold text-foreground font-mono">
                      +{formatCurrency(taxVal)}
                    </span>
                  </div>
                )}

                {additionalChargeVal > 0 && (
                  <div className="flex justify-between items-center text-muted-foreground">
                    <span>
                      {isBangla ? "অতিরিক্ত চার্জ" : "Additional Charges"}
                    </span>
                    <span className="font-semibold text-foreground font-mono">
                      +{formatCurrency(additionalChargeVal)}
                    </span>
                  </div>
                )}

                {/* Grand Total */}
                <div className="flex justify-between items-center border-t border-border pt-2.5 text-sm font-bold">
                  <span className="text-foreground">
                    {isBangla ? "সর্বমোট" : "Grand Total"}
                  </span>
                  <span className="text-primary text-base font-mono">
                    {formatCurrency(grandTotal)}
                  </span>
                </div>

                {/* Payment Overview */}
                <div className="flex justify-between items-center text-muted-foreground pt-2 border-t border-border/40">
                  <span>{isBangla ? "পরিশোধিত" : "Paid Amount"}</span>
                  <span className="font-bold text-foreground font-mono">
                    {formatCurrency(paidAmount)}
                  </span>
                </div>

                {due > 0 && (
                  <div className="flex justify-between items-center text-rose-500 font-bold">
                    <span>{isBangla ? "বাকি পরিমাণ" : "Due Amount"}</span>
                    <span className="font-mono">{formatCurrency(due)}</span>
                  </div>
                )}

                {changeReturned > 0 && (
                  <div className="flex justify-between items-center text-blue-500 font-bold">
                    <span>{isBangla ? "ফেরত (Change)" : "Change Return"}</span>
                    <span className="font-mono">
                      {formatCurrency(changeReturned)}
                    </span>
                  </div>
                )}
              </div>

              {/* Action Buttons for md screens */}
              <div className="space-y-2 pt-2 border-t border-border flex flex-col">
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsPreviewOpen(true)}
                    className="flex-1 h-9 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>{isBangla ? "প্রিভিউ" : "Preview"}</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handlePrint}
                    className="flex-1 h-9 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>{isBangla ? "প্রিন্ট" : "Print"}</span>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* DESKTOP SALE SUMMARY (lg and up)                          */}
        {/* ========================================================= */}
        <div className="hidden lg:block lg:col-span-3 lg:sticky lg:top-6 space-y-6">
          <div className="bg-card dark:bg-zinc-900/20 border border-border rounded-xl p-5 space-y-4 shadow-xs">
            <h3 className="text-sm font-semibold text-foreground border-b border-border pb-2">
              {isBangla ? "বিক্রয় সারাংশ" : "Sale Summary"}
            </h3>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between items-center text-muted-foreground">
                <span>{isBangla ? "আইটেম উপমোট" : "Item Subtotal"}</span>
                <span className="font-semibold text-foreground font-mono">
                  {formatCurrency(rawSubtotal)}
                </span>
              </div>

              {totalDiscount > 0 && (
                <div className="flex justify-between items-center text-amber-600 dark:text-amber-400">
                  <span>{isBangla ? "ছাড়" : "Discount"}</span>
                  <span className="font-semibold font-mono">
                    -{formatCurrency(totalDiscount)}
                  </span>
                </div>
              )}

              {totalOfferSavings > 0 && (
                <div className="flex justify-between items-center text-purple-600 dark:text-purple-400">
                  <span className="flex items-center gap-1">
                    <Sparkles className="h-3 w-3" />
                    {isBangla ? "অফার সাশ্রয়" : "Offer Savings"}
                  </span>
                  <span className="font-semibold font-mono">
                    -{formatCurrency(totalOfferSavings)}
                  </span>
                </div>
              )}

              {taxVal > 0 && (
                <div className="flex justify-between items-center text-muted-foreground">
                  <span>{isBangla ? "ট্যাক্স (VAT)" : "Tax (VAT)"}</span>
                  <span className="font-semibold text-foreground font-mono">
                    +{formatCurrency(taxVal)}
                  </span>
                </div>
              )}

              {additionalChargeVal > 0 && (
                <div className="flex justify-between items-center text-muted-foreground">
                  <span>
                    {isBangla ? "অন্যান্য খরচ" : "Additional Charges"}
                  </span>
                  <span className="font-semibold text-foreground font-mono">
                    +{formatCurrency(additionalChargeVal)}
                  </span>
                </div>
              )}

              {/* Grand Total */}
              <div className="flex justify-between items-center border-t border-border pt-3 text-sm font-bold">
                <span className="text-foreground">
                  {isBangla ? "সর্বমোট" : "Grand Total"}
                </span>
                <span className="text-primary text-base font-mono">
                  {formatCurrency(grandTotal)}
                </span>
              </div>

              {/* Payment Info Section */}
              <div className="flex justify-between items-center text-muted-foreground pt-1.5 border-t border-border/40 mt-1.5">
                <span>{isBangla ? "পরিশোধিত" : "Paid Amount"}</span>
                <span className="font-bold text-foreground font-mono">
                  {formatCurrency(paidAmount)}
                </span>
              </div>

              {due > 0 && (
                <div className="flex justify-between items-center text-rose-500 font-bold">
                  <span>{isBangla ? "বাকি পরিমাণ" : "Due Amount"}</span>
                  <span className="font-mono">{formatCurrency(due)}</span>
                </div>
              )}

              {changeReturned > 0 && (
                <div className="flex justify-between items-center text-blue-500 font-bold">
                  <span>{isBangla ? "ফেরত (Change)" : "Change Return"}</span>
                  <span className="font-mono">
                    {formatCurrency(changeReturned)}
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-3 pt-3 border-t border-border flex flex-col pointer-events-auto">
              <div className="flex gap-2">
                <Button
                  type="button"
                  onClick={() => router.push(`/sales/returns/new?saleId=${id}`)}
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
                onClick={() => router.push("/sales")}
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
            onClick={() => router.push("/sales")}
            className="h-10 px-3 bg-secondary/60 hover:bg-secondary text-secondary-foreground border-border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">
              {isBangla ? "ফিরে যান" : "Back"}
            </span>
          </Button>
          <Button
            type="button"
            onClick={() => router.push(`/sales/returns/new?saleId=${id}`)}
            className="flex-1 h-10 bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-500 border border-amber-500/30 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Undo2 className="h-4 w-4" />
            <span>{isBangla ? "ফেরত দিন" : "Return"}</span>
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

      {/* Invoice Preview Dialog Modal from InvoiceActions */}
      <InvoicePreviewDialog
        open={isPreviewOpen}
        onOpenChange={setIsPreviewOpen}
        data={invoiceData}
        isBangla={isBangla}
      />

      {/* Offscreen Invoice Template for PDF generation & printing from InvoiceActions */}
      <InvoiceOffscreen
        invoiceRef={invoiceRef}
        data={invoiceData}
        isBangla={isBangla}
      />
    </div>
  );
}

export default function SaleDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      }
    >
      <SaleDetailsContent />
    </Suspense>
  );
}
