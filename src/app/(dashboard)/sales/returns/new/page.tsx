// Hello Khata OS - Sales Return Page
// হ্যালো খাতা - বিক্রয় ফেরত পেজ

"use client";

import React, { useState, useMemo, useEffect, Suspense, Fragment } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/common";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";
import {
  Calendar as CalendarIcon,
  X,
  Loader2,
  RotateCcw,
  FileText,
  CheckCircle2,
  Receipt,
  Search,
  Upload,
  ImageIcon,
  User,
  Phone,
  Package,
  ArrowLeft,
  Banknote,
  CreditCard,
  Smartphone,
} from "lucide-react";
import { useCurrency, useAppTranslation } from "@/hooks/useAppTranslation";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useParties, useParty } from "@/hooks/api/useParties";
import { useGetBatches } from "@/hooks/api/useBatches";
import { useReturnSale } from "@/hooks/api/useReturns";
import { useGetSales, useGetSaleById } from "@/hooks/api/useSales";
import { useGetBranches } from "@/hooks/api/useBranches";
import { useSessionStore } from "@/stores/sessionStore";
import { useBranchStore } from "@/stores/branchStore";
import { InvoicePreviewDialog } from "@/components/invoice/InvoiceActions";
import { InvoiceData } from "@/types/invoice";
import {
  buildInvoiceData,
  resolveRealBusinessInfo,
} from "@/utils/buildInvoiceData";

interface ReturnItemRow {
  id: string;
  itemId: string;
  itemName: string;
  sku?: string;
  batchNo?: string;
  quantity: number;
  maxQuantity?: number;
  unitPrice: number;
  returnType: string;
  reason: string;
  total: number;
  searchQuery: string;
  showSuggestions: boolean;
  imageUrl?: string;
  isSelected?: boolean;
}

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
    id: "card",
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

function SalesReturnContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const partyIdParam = searchParams.get("partyId") || "";
  const saleIdParam = searchParams.get("saleId") || "";

  const { isBangla } = useAppTranslation();
  const { formatCurrency } = useCurrency();
  const { mutate, isPending } = useReturnSale();
  const sessionBusiness = useSessionStore((state) => state.business);
  const sessionUser = useSessionStore((state) => state.user);
  const currentBranch = useBranchStore((state) => state.currentBranch);
  const { data: branchesData } = useGetBranches();
  const activeBranch = useMemo(() => {
    const list = Array.isArray(branchesData) ? branchesData : [];
    return (
      list.find((b: any) => b.id === (currentBranch?.id || sessionUser?.branchId)) ||
      list.find((b: any) => b.isMain) ||
      list[0] ||
      currentBranch
    );
  }, [branchesData, currentBranch, sessionUser?.branchId]);
  const [createdInvoiceData, setCreatedInvoiceData] = useState<InvoiceData | null>(null);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);

  // Selected Sale & Party state
  const [selectedPartyId, setSelectedPartyId] = useState<string>(partyIdParam);
  const [selectedSaleId, setSelectedSaleId] = useState<string>(saleIdParam);

  // Search queries for party & sale search
  const [invoiceSearchQuery, setInvoiceSearchQuery] = useState("");
  const [showInvoiceSuggestions, setShowInvoiceSuggestions] = useState(false);

  // API Data: Fetch Sales Invoices using useGetSales
  const { data: salesData, isLoading: isSalesLoading } = useGetSales({
    search: invoiceSearchQuery || undefined,
    partyId: selectedPartyId || undefined,
  });
  const salesList = salesData?.data || [];

  const { data: partiesData } = useParties();
  const parties = partiesData?.data || [];

  const { data: singlePartyData } = useParty(selectedPartyId, {
    enabled: !!selectedPartyId,
  });

  const { data: singleSaleData } = useGetSaleById(selectedSaleId);
  const salesInvoice = singleSaleData?.data;

  // Sync param changes
  useEffect(() => {
    if (saleIdParam && saleIdParam !== selectedSaleId) {
      setSelectedSaleId(saleIdParam);
    }
  }, [saleIdParam]);

  // Return Form Header Details
  const [returnDate, setReturnDate] = useState<Date>(new Date());

  // Return Reasons & Remarks
  const [overallReason, setOverallReason] = useState("");
  const [notes, setNotes] = useState("");
  const [returnImage, setReturnImage] = useState<string | null>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error(
          isBangla
            ? "ফাইল সাইজ সর্বোচ্চ ৫ মেগাবাইট হতে পারবে"
            : "File size must be under 5MB",
        );
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setReturnImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Refund Settlement
  const [refundMethod, setRefundMethod] = useState<
    "cash" | "card" | "mobile_banking" | "credit_note"
  >("cash");
  const [accountId, setAccountId] = useState("");

  // Return Items Table Rows
  const [selectedItems, setSelectedItems] = useState<ReturnItemRow[]>([]);

  // When a sale is selected, automatically populate return items
  useEffect(() => {
    if (singleSaleData?.data) {
      const sale = singleSaleData.data;
      if (sale.partyId) {
        setSelectedPartyId(sale.partyId);
      }
      if (sale.invoiceNo) {
        setInvoiceSearchQuery(sale.invoiceNo);
      }
      if (sale.items && sale.items.length > 0) {
        const prefilledRows: ReturnItemRow[] = sale.items.map((it: any) => ({
          id: it.id || Math.random().toString(),
          itemId: it.id || it.itemId || it.item?.id || "",
          itemName: it.itemName || it.item?.name || "",
          sku: it.item?.sku || it.sku || "—",
          batchNo: it.batchNo || "",
          quantity: 1,
          maxQuantity: it.quantity || 1,
          unitPrice: it.unitPrice || 0,
          returnType: "",
          reason: "",
          total: it.unitPrice || 0,
          searchQuery: "",
          showSuggestions: false,
          imageUrl: it.item?.imageUrl || it.imageUrl || "",
          isSelected: false,
        }));
        setSelectedItems(prefilledRows);
      }
    }
  }, [singleSaleData]);

  const selectedPartyName = useMemo(() => {
    const party = parties.find((p: any) => p.id === selectedPartyId);
    if (party) return party.name;
    if (singlePartyData?.data && singlePartyData.data.id === selectedPartyId) {
      return singlePartyData.data.name;
    }
    return salesInvoice?.party?.name || salesInvoice?.customerName || "";
  }, [parties, selectedPartyId, singlePartyData, salesInvoice]);

  const selectedPartyPhone = useMemo(() => {
    return (
      singleSaleData?.data?.party?.phone ||
      singleSaleData?.data?.phone ||
      singleSaleData?.data?.customerPhone ||
      "—"
    );
  }, [singleSaleData]);

  // Invoice filtering
  const filteredSalesList = useMemo(() => {
    if (!invoiceSearchQuery) return salesList;
    return salesList.filter(
      (s: any) =>
        s.invoiceNo?.toLowerCase().includes(invoiceSearchQuery.toLowerCase()) ||
        s.party?.name?.toLowerCase().includes(invoiceSearchQuery.toLowerCase()),
    );
  }, [salesList, invoiceSearchQuery]);

  const selectedInvoiceNo = useMemo(() => {
    const sale = salesList.find((s: any) => s.id === selectedSaleId);
    if (sale) return sale.invoiceNo;
    if (singleSaleData?.data && singleSaleData.data.id === selectedSaleId) {
      return singleSaleData.data.invoiceNo;
    }
    return "";
  }, [salesList, selectedSaleId, singleSaleData]);

  // Total Refund calculation based only on selected items
  const subtotalRefund = useMemo(() => {
    return selectedItems.reduce(
      (sum, item) =>
        sum + (item.isSelected ? item.quantity * item.unitPrice : 0),
      0,
    );
  }, [selectedItems]);

  const grandTotalRefund = useMemo(() => {
    return Math.max(0, subtotalRefund);
  }, [subtotalRefund]);

  const selectedItemsCount = useMemo(() => {
    return selectedItems.filter((i) => i.isSelected && i.quantity > 0).length;
  }, [selectedItems]);

  // Item Selection Toggles
  const toggleItemSelection = (id: string, isSelected?: boolean) => {
    setSelectedItems((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const nextVal =
            typeof isSelected === "boolean" ? isSelected : !item.isSelected;
          return { ...item, isSelected: nextVal };
        }
        return item;
      }),
    );
  };

  const toggleSelectAll = (checked: boolean) => {
    setSelectedItems((prev) =>
      prev.map((item) => ({ ...item, isSelected: checked })),
    );
  };

  const handleQuantityChange = (id: string, val: number | string) => {
    const parsed = typeof val === "string" ? parseInt(val) || 0 : val;
    setSelectedItems((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const max =
            item.maxQuantity !== undefined ? item.maxQuantity : 999999;
          const qty = Math.max(0, Math.min(max, parsed));
          return {
            ...item,
            quantity: qty,
            total: qty * item.unitPrice,
          };
        }
        return item;
      }),
    );
  };

  const handleItemReasonChange = (id: string, val: string) => {
    setSelectedItems((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          return { ...item, reason: val };
        }
        return item;
      }),
    );
  };

  const handleItemReturnTypeChange = (id: string, val: string) => {
    setSelectedItems((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          return { ...item, returnType: val };
        }
        return item;
      }),
    );
  };

  // Submit Sales Return Form
  const handleSubmit = async () => {
    const checkedItems = selectedItems.filter(
      (i) => i.isSelected && i.itemId !== "",
    );
    if (
      checkedItems.some(
        (i) => Number(i.quantity) <= 0 || Number(i.unitPrice) < 0,
      )
    ) {
      toast.error(
        isBangla
          ? "ফেরত পরিমাণ ০-এর বেশি এবং মূল্য ঋণাত্মক হতে পারবে না"
          : "Return quantity must be greater than 0 and price cannot be negative",
      );
      return;
    }

    const validItems = checkedItems.filter((i) => i.quantity > 0);
    if (validItems.length === 0) {
      toast.error(
        isBangla
          ? "অনুগ্রহ করে অন্তত একটি ফেরতযোগ্য পণ্য নির্বাচন করুন"
          : "Please select at least one return item",
      );
      return;
    }

    if (validItems.some((item) => !item.returnType)) {
      toast.error(
        isBangla
          ? "অনুগ্রহ করে প্রতিটি নির্বাচিত পণ্যের ফেরতের ধরন নির্বাচন করুন"
          : "Please select a return type for all selected items",
      );
      return;
    }

    if (validItems.some((item) => !item.reason)) {
      toast.error(
        isBangla
          ? "অনুগ্রহ করে প্রতিটি নির্বাচিত পণ্যের ফেরতের কারণ নির্বাচন করুন"
          : "Please select a return reason for all selected items",
      );
      return;
    }

    const payload = {
      saleId: selectedSaleId || undefined,
      items: validItems.map((item) => ({
        saleItemId: item.itemId,
        quantity: item.quantity,
        returnType: item.returnType,
        reason: item.reason,
      })),
      reason: overallReason || undefined,
      notes: notes || undefined,
      imageUrl: returnImage || undefined,
      refundMethod,
      accountId: accountId || undefined,
    };

    mutate(payload, {
      onSuccess: (res: any) => {
        toast.success(
          isBangla
            ? "বিক্রয় ফেরত সফলভাবে সম্পন্ন হয়েছে"
            : "Sale return completed successfully",
        );

        const created = res?.data || res;
        const retNo =
          created?.returnNo ||
          created?.returnNumber ||
          (created?.id
            ? `SRET-${String(created.id).slice(-6)}`
            : `SRET-${Date.now().toString().slice(-6)}`);

        const invData = buildInvoiceData({
          documentType: "sale_return",
          invoiceNumber: retNo,
          date: format(returnDate, "dd MMM yyyy"),
          party: {
            name:
              selectedPartyName ||
              (isBangla ? "সাধারণ গ্রাহক" : "Walk-in Customer"),
            phone: selectedPartyPhone !== "—" ? selectedPartyPhone : undefined,
            address:
              singlePartyData?.data?.address || salesInvoice?.party?.address,
          },
          items: validItems.map((item, idx) => ({
            id: item.itemId || item.id || idx,
            name: item.itemName,
            qty: item.quantity,
            price: item.unitPrice,
            unit: "",
          })),
          subtotal: subtotalRefund,
          paidAmount: grandTotalRefund,
          dueAmount: 0,
          notes: notes || overallReason || undefined,
          business: resolveRealBusinessInfo({
            sessionBusiness,
            sessionUser,
            branch: activeBranch,
            txBusiness: created?.business || salesInvoice?.business,
            txBranch: created?.branch || salesInvoice?.branch,
            isBangla,
          }),
        });

        setCreatedInvoiceData(invData);
        setIsInvoiceModalOpen(true);
      },
      onError: (err: any) => {
        toast.error(
          err?.response?.data?.message ||
            (isBangla ? "বিক্রয় ফেরত ব্যর্থ হয়েছে" : "Sale return failed"),
        );
      },
    });
  };

  const formattedSaleDate = singleSaleData?.data?.createdAt
    ? format(new Date(singleSaleData.data.createdAt), "dd MMM yyyy")
    : "—";

  return (
    <div className="space-y-4 md:space-y-6 pb-24 lg:pb-6">
      {/* Header Bar */}
      <PageHeader
        title={isBangla ? "বিক্রয় ফেরত" : "Sales Return"}
        showBack
        fallbackHref="/sales/returns"
        className="pb-3 border-b border-border/80"
      />

      {/* ========================================================= */}
      {/* DESKTOP SALE INVOICE SELECTION CARD (md and up)           */}
      {/* ========================================================= */}
      <div className="hidden md:block bg-card border border-border/50 rounded-xl p-4 md:p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-border/50 pb-3">
          <div className="flex items-center gap-2 text-primary font-bold text-sm">
            <Receipt className="h-4 w-4" />
            <span>{isBangla ? "বিক্রয় ইনভয়েস" : "Sales Invoice"}</span>
          </div>
          {selectedSaleId && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setSelectedSaleId("");
                setInvoiceSearchQuery("");
                setSelectedItems([]);
              }}
              className="h-8 text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
            >
              {isBangla ? "ইনভয়েস পরিবর্তন করুন" : "Change Invoice"}
            </Button>
          )}
        </div>

        {/* 4-Column Grid */}
        <div
          className={cn(
            "grid grid-cols-1 gap-4 items-end",
            selectedSaleId ? "md:grid-cols-2 lg:grid-cols-4" : "",
          )}
        >
          {/* Field 1: Search Invoice */}
          <div className="relative space-y-1.5">
            <Label className="text-xs font-medium text-foreground">
              {isBangla ? "বিক্রয় ইনভয়েস খুঁজুন" : "Search Sale Invoice"}
            </Label>
            <div className="relative">
              <Input
                value={selectedInvoiceNo || invoiceSearchQuery}
                onChange={(e) => {
                  setInvoiceSearchQuery(e.target.value);
                  if (selectedSaleId) setSelectedSaleId("");
                  setShowInvoiceSuggestions(true);
                }}
                onFocus={() => setShowInvoiceSuggestions(true)}
                onBlur={() => {
                  setTimeout(() => setShowInvoiceSuggestions(false), 200);
                }}
                placeholder={
                  isBangla
                    ? "ইনভয়েস নম্বর দিয়ে খুঁজুন..."
                    : "Search sales invoice number..."
                }
                className="pr-10 h-11 bg-background border-input focus-visible:ring-1 text-sm font-medium w-full"
              />
              {isSalesLoading ? (
                <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-primary animate-spin" />
              ) : (
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              )}

              {showInvoiceSuggestions && (
                <div className="absolute z-50 left-0 top-full mt-1 w-full bg-card border border-border rounded-lg shadow-xl max-h-60 overflow-y-auto divide-y divide-border">
                  {filteredSalesList.length === 0 ? (
                    <div className="p-3 text-center text-sm text-muted-foreground">
                      {isBangla
                        ? "কোনো ইনভয়েস পাওয়া যায়নি"
                        : "No invoices found"}
                    </div>
                  ) : (
                    filteredSalesList.map((sale: any) => (
                      <button
                        key={sale.id}
                        type="button"
                        className="w-full text-left p-3 hover:bg-muted/80 text-sm transition-colors flex justify-between items-center cursor-pointer"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setSelectedSaleId(sale.id);
                          setInvoiceSearchQuery(sale.invoiceNo || "");
                          setShowInvoiceSuggestions(false);
                        }}
                      >
                        <div>
                          <p className="font-semibold text-foreground">
                            {sale.invoiceNo}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {sale.party?.name ||
                              sale.customerName ||
                              (isBangla ? "খুচরা গ্রাহক" : "Retail Customer")}
                          </p>
                        </div>
                        <span className="font-bold text-xs text-primary font-mono">
                          {formatCurrency(sale.total)}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          {!!selectedSaleId && (
            <>
              {/* Field 2: Customer */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  {isBangla ? "গ্রাহক" : "Customer"}
                </Label>
                <Input
                  readOnly
                  disabled
                  value={
                    selectedPartyName ||
                    (isBangla ? "খুচরা গ্রাহক" : "Retail Customer")
                  }
                  className="h-11 bg-muted/40 border-input text-sm font-bold text-foreground cursor-not-allowed disabled:opacity-80"
                />
              </div>

              {/* Field 3: Phone */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  {isBangla ? "ফোন নম্বর" : "Phone"}
                </Label>
                <Input
                  readOnly
                  disabled
                  value={selectedPartyPhone}
                  className="h-11 bg-muted/40 border-input text-sm font-semibold text-foreground cursor-not-allowed disabled:opacity-80 font-mono"
                />
              </div>

              {/* Field 4: Return Date */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  {isBangla ? "ফেরতের তারিখ" : "Return Date"}
                </Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full h-11 justify-between text-left font-normal bg-background border-input text-foreground hover:bg-muted text-sm font-medium cursor-pointer"
                    >
                      <span>{format(returnDate, "dd MMM yyyy")}</span>
                      <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={returnDate}
                      onSelect={(date) => date && setReturnDate(date)}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ========================================================= */}
      {/* MOBILE INVOICE SELECTION & METADATA CARD (< md)           */}
      {/* ========================================================= */}
      <div className="md:hidden space-y-3">
        {/* Search Input Box */}
        <div className="bg-card dark:bg-[#151b27] border border-border/70 dark:border-[#1e2738] rounded-xl p-3.5 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Receipt className="h-3.5 w-3.5 text-primary" />
              <span>
                {isBangla ? "বিক্রয় ইনভয়েস নির্বাচন" : "Select Sale Invoice"}
              </span>
            </Label>
            {selectedSaleId && (
              <button
                type="button"
                onClick={() => {
                  setSelectedSaleId("");
                  setInvoiceSearchQuery("");
                  setSelectedItems([]);
                }}
                className="text-[11px] text-muted-foreground hover:text-foreground flex items-center gap-1 cursor-pointer"
              >
                <X className="h-3 w-3" />
                <span>{isBangla ? "পরিবর্তন" : "Change"}</span>
              </button>
            )}
          </div>

          <div className="relative">
            <Input
              value={selectedInvoiceNo || invoiceSearchQuery}
              onChange={(e) => {
                setInvoiceSearchQuery(e.target.value);
                if (selectedSaleId) setSelectedSaleId("");
                setShowInvoiceSuggestions(true);
              }}
              onFocus={() => setShowInvoiceSuggestions(true)}
              onBlur={() => {
                setTimeout(() => setShowInvoiceSuggestions(false), 200);
              }}
              placeholder={
                isBangla
                  ? "ইনভয়েস নম্বর লিখুন বা খুঁজুন..."
                  : "Search sales invoice no..."
              }
              className="pr-10 h-10 bg-background border-input text-xs"
            />
            {isSalesLoading ? (
              <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-primary animate-spin" />
            ) : (
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            )}

            {showInvoiceSuggestions && (
              <div className="absolute z-50 left-0 top-full mt-1 w-full bg-card border border-border rounded-lg shadow-xl max-h-56 overflow-y-auto divide-y divide-border">
                {filteredSalesList.length === 0 ? (
                  <div className="p-2.5 text-center text-xs text-muted-foreground">
                    {isBangla
                      ? "কোনো ইনভয়েস পাওয়া যায়নি"
                      : "No invoices found"}
                  </div>
                ) : (
                  filteredSalesList.map((sale: any) => (
                    <button
                      key={sale.id}
                      type="button"
                      className="w-full text-left p-2.5 hover:bg-muted/80 text-xs transition-colors flex justify-between items-center cursor-pointer"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setSelectedSaleId(sale.id);
                        setInvoiceSearchQuery(sale.invoiceNo || "");
                        setShowInvoiceSuggestions(false);
                      }}
                    >
                      <div>
                        <p className="font-semibold text-foreground font-mono">
                          {sale.invoiceNo}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {sale.party?.name ||
                            sale.customerName ||
                            (isBangla ? "খুচরা গ্রাহক" : "Retail Customer")}
                        </p>
                      </div>
                      <span className="font-bold font-mono text-primary">
                        {formatCurrency(sale.total)}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* Selected Sale Mobile Card */}
        {!!singleSaleData?.data && (
          <div className="bg-card dark:bg-[#151b27] border border-border/70 dark:border-[#1e2738] rounded-xl p-3.5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between border-b border-border/40 pb-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Receipt className="h-4 w-4 text-primary shrink-0" />
                <span className="font-mono text-xs font-bold text-foreground truncate">
                  {singleSaleData.data.invoiceNo}
                </span>
                <span className="text-muted-foreground/40 text-[10px]">•</span>
                <span className="text-[10px] text-muted-foreground shrink-0">
                  {formattedSaleDate}
                </span>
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
                    {selectedPartyName ||
                      (isBangla ? "খুচরা গ্রাহক" : "Retail Customer")}
                  </h4>
                </div>
              </div>
              {selectedPartyPhone && selectedPartyPhone !== "—" && (
                <a
                  href={`tel:${selectedPartyPhone}`}
                  className="inline-flex items-center gap-1 text-[11px] font-mono text-primary bg-primary/10 hover:bg-primary/20 px-2 py-1 rounded-md shrink-0 transition-colors"
                >
                  <Phone className="h-3 w-3" />
                  <span>{selectedPartyPhone}</span>
                </a>
              )}
            </div>

            {/* Return Date picker button */}
            <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-muted/20 border border-border/40">
              <span className="text-[11px] text-muted-foreground font-medium">
                {isBangla ? "ফেরতের তারিখ:" : "Return Date:"}
              </span>
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground hover:text-primary transition-colors cursor-pointer"
                  >
                    <CalendarIcon className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>{format(returnDate, "dd MMM yyyy")}</span>
                  </button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="end">
                  <Calendar
                    mode="single"
                    selected={returnDate}
                    onSelect={(date) => date && setReturnDate(date)}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            {/* Financials Strip */}
            <div className="grid grid-cols-3 gap-2 text-center pt-1 border-t border-border/40">
              <div className="bg-muted/40 p-2 rounded-lg">
                <span className="text-[10px] text-muted-foreground block">
                  {isBangla ? "মোট" : "Total"}
                </span>
                <span className="font-bold text-foreground text-xs font-mono">
                  {formatCurrency(singleSaleData.data.total || 0)}
                </span>
              </div>
              <div className="bg-emerald-500/10 p-2 rounded-lg">
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block">
                  {isBangla ? "পরিশোধিত" : "Paid"}
                </span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400 text-xs font-mono">
                  {formatCurrency(
                    singleSaleData.data.paidAmount ||
                      singleSaleData.data.paid ||
                      0,
                  )}
                </span>
              </div>
              <div className="bg-rose-500/10 p-2 rounded-lg">
                <span className="text-[10px] text-rose-600 dark:text-rose-400 block">
                  {isBangla ? "বাকি" : "Due"}
                </span>
                <span className="font-bold text-rose-600 dark:text-rose-400 text-xs font-mono">
                  {formatCurrency(
                    singleSaleData.data.dueAmount ??
                      singleSaleData.data.total -
                        (singleSaleData.data.paidAmount || 0),
                  )}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* IF NO INVOICE IS SELECTED: EMPTY STATE                    */}
      {/* ========================================================= */}
      {!selectedSaleId ? (
        <div className="bg-card/50 border border-dashed border-border rounded-xl p-10 md:p-12 text-center space-y-3">
          <div className="h-12 w-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto">
            <Receipt className="h-6 w-6" />
          </div>
          <h3 className="text-base font-semibold text-foreground">
            {isBangla
              ? "কোনো ইনভয়েস নির্বাচন করা হয়নি"
              : "No Sale Invoice Selected"}
          </h3>
          <p className="text-xs text-muted-foreground mx-auto">
            {isBangla
              ? "বিক্রয় ফেরত প্রক্রিয়া শুরু করতে উপরে যেকোনো মূল বিক্রয় ইনভয়েস সার্চ করে সিলেক্ট করুন।"
              : "Please search and select an original sale invoice above to view sales details, product info, and process return items."}
          </p>
        </div>
      ) : (
        /* ========================================================= */
        /* MAIN RESPONSIVE GRID LAYOUT                              */
        /* ========================================================= */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Side: Items & Notes (9 Cols on Desktop) */}
          <div className="col-span-1 lg:col-span-9 space-y-4 md:space-y-6">
            {/* Return Items Card */}
            <div className="bg-card dark:bg-zinc-900/20 border border-border rounded-xl p-4 md:p-5 space-y-4 shadow-xs">
              {/* Desktop Header bar with title and Select All */}
              <div className="hidden md:flex items-center justify-between border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-primary shrink-0" />
                  <span className="text-sm font-semibold text-foreground">
                    {isBangla
                      ? "ফেরতযোগ্য পণ্য তালিকা"
                      : "Returnable Items Details"}
                  </span>
                </div>
                <div className="flex items-center gap-4 text-xs">
                  <span className="text-muted-foreground">
                    {selectedItems.filter((i) => i.isSelected).length} /{" "}
                    {selectedItems.length} {isBangla ? "নির্বাচিত" : "selected"}
                  </span>
                  <label className="flex items-center gap-1.5 cursor-pointer select-none">
                    <span className="text-xs font-medium text-foreground">
                      {isBangla ? "সব নির্বাচন" : "Select All"}
                    </span>
                    <Checkbox
                      checked={
                        selectedItems.length > 0 &&
                        selectedItems.every((i) => i.isSelected)
                      }
                      onCheckedChange={(checked) => toggleSelectAll(!!checked)}
                      className="h-[18px] w-[18px] border-2 border-primary/40 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                    />
                  </label>
                </div>
              </div>

              {/* Mobile Header bar */}
              <div className="md:hidden flex items-center justify-between border-b border-border/50 pb-2.5">
                <div>
                  <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Package className="h-3.5 w-3.5 text-primary" />
                    <span>
                      {isBangla ? "ফেরতযোগ্য পণ্য" : "Returnable Items"}
                    </span>
                  </h4>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {selectedItems.filter((i) => i.isSelected).length} /{" "}
                    {selectedItems.length} {isBangla ? "নির্বাচিত" : "selected"}
                  </p>
                </div>
                <label className="flex items-center gap-1.5 cursor-pointer select-none">
                  <span className="text-[11px] font-medium text-muted-foreground">
                    {isBangla ? "সব নির্বাচন" : "Select All"}
                  </span>
                  <Checkbox
                    checked={
                      selectedItems.length > 0 &&
                      selectedItems.every((i) => i.isSelected)
                    }
                    onCheckedChange={(checked) => toggleSelectAll(!!checked)}
                    className="h-4 w-4 border-2 border-primary/40 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                  />
                </label>
              </div>

              {/* Large Screen Table (md and up) */}
              <div className="hidden md:block overflow-x-auto border border-border rounded-lg">
                <table className="w-full border-collapse text-left text-xs min-w-[760px]">
                  <thead>
                    <tr className="border-b border-border bg-muted/40 text-muted-foreground font-semibold">
                      <th className="px-3 py-3 w-[4%] text-center">
                        <Checkbox
                          checked={
                            selectedItems.length > 0 &&
                            selectedItems.every((i) => i.isSelected)
                          }
                          onCheckedChange={(checked) =>
                            toggleSelectAll(!!checked)
                          }
                          className="h-4 w-4 border-2 border-primary/40 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                        />
                      </th>
                      <th className="px-4 py-3 w-[25%]">
                        {isBangla ? "আইটেম বিবরণ" : "Item & SKU"}
                      </th>
                      <th className="px-3 py-3 text-right">
                        {isBangla ? "বিক্রয় মূল্য" : "Selling Price"}
                      </th>
                      <th className="px-3 py-3 text-center">
                        {isBangla ? "বিক্রয় পরিমাণ" : "Sold Qty"}
                      </th>
                      <th className="px-4 py-3 text-center w-28">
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
                    {selectedItems.map((item) => (
                      <tr
                        key={item.id}
                        className={cn(
                          "hover:bg-muted/30 transition-colors cursor-pointer",
                          item.isSelected
                            ? "bg-primary/5 dark:bg-primary/10"
                            : "",
                        )}
                        onClick={() => toggleItemSelection(item.id)}
                      >
                        <td
                          className="px-3 py-3.5 align-middle text-center"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Checkbox
                            checked={item.isSelected}
                            onCheckedChange={(checked) =>
                              toggleItemSelection(item.id, !!checked)
                            }
                            className="h-4 w-4 border-2 border-primary/40 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                          />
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
                              <p className="font-semibold text-foreground text-xs leading-tight truncate max-w-[180px]">
                                {item.itemName}
                              </p>
                              {item.sku && item.sku !== "—" && (
                                <p className="text-[10px] text-muted-foreground mt-0.5 font-mono">
                                  SKU: {item.sku}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="px-3 py-3.5 align-middle text-right font-medium text-foreground font-mono">
                          {formatCurrency(item.unitPrice)}
                        </td>

                        <td className="px-3 py-3.5 align-middle text-center text-muted-foreground font-medium">
                          {item.maxQuantity ?? item.quantity ?? 1}
                        </td>

                        {/* Quantity Stepper */}
                        <td
                          className="px-4 py-3.5 align-middle"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center border border-border rounded-lg bg-background/50 h-8 w-24 mx-auto">
                            <button
                              type="button"
                              disabled={(item.quantity || 0) <= 0}
                              onClick={() =>
                                handleQuantityChange(
                                  item.id,
                                  (item.quantity || 0) - 1,
                                )
                              }
                              className="h-full px-2 text-muted-foreground hover:text-foreground active:bg-muted/20 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                            >
                              -
                            </button>
                            <input
                              type="number"
                              min={0}
                              max={item.maxQuantity}
                              value={item.quantity || 0}
                              onChange={(e) =>
                                handleQuantityChange(item.id, e.target.value)
                              }
                              className="w-full text-center h-full bg-transparent outline-none border-none text-xs font-semibold text-foreground [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none font-mono"
                            />
                            <button
                              type="button"
                              disabled={
                                item.maxQuantity !== undefined &&
                                (item.quantity || 0) >= item.maxQuantity
                              }
                              onClick={() =>
                                handleQuantityChange(
                                  item.id,
                                  (item.quantity || 0) + 1,
                                )
                              }
                              className="h-full px-2 text-muted-foreground hover:text-foreground active:bg-muted/20 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </td>

                        {/* Return Type Select */}
                        <td
                          className="px-3 py-3.5 align-middle"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Select
                            value={item.returnType}
                            onValueChange={(val) =>
                              handleItemReturnTypeChange(item.id, val)
                            }
                          >
                            <SelectTrigger className="h-8 text-[11px] bg-background/50 w-28 border-input">
                              <SelectValue
                                placeholder={
                                  isBangla ? "ধরন নির্বাচন" : "Select Type"
                                }
                              />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="refund" className="text-xs">
                                {isBangla ? "রিফান্ড" : "Refund"}
                              </SelectItem>
                              <SelectItem value="exchange" className="text-xs">
                                {isBangla ? "বিনিময়" : "Exchange"}
                              </SelectItem>
                              <SelectItem value="restock" className="text-xs">
                                {isBangla ? "স্টকে ফেরত" : "Return to Stock"}
                              </SelectItem>
                              <SelectItem value="damage" className="text-xs">
                                {isBangla ? "ড্যামেজ" : "Damaged"}
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </td>

                        {/* Return Reason Select */}
                        <td
                          className="px-3 py-3.5 align-middle"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Select
                            value={item.reason}
                            onValueChange={(val) =>
                              handleItemReasonChange(item.id, val)
                            }
                          >
                            <SelectTrigger className="h-8 text-[11px] bg-background/50 w-28 border-input">
                              <SelectValue
                                placeholder={
                                  isBangla ? "কারণ নির্বাচন" : "Select Reason"
                                }
                              />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="defective" className="text-xs">
                                {isBangla
                                  ? "ত্রুটিপূর্ণ / ড্যামেজ"
                                  : "Defective / Damaged"}
                              </SelectItem>
                              <SelectItem value="expired" className="text-xs">
                                {isBangla ? "মেয়াদোত্তীর্ণ" : "Expired"}
                              </SelectItem>
                              <SelectItem
                                value="wrong_item"
                                className="text-xs"
                              >
                                {isBangla ? "ভুল পণ্য" : "Wrong Item"}
                              </SelectItem>
                              <SelectItem
                                value="not_satisfied"
                                className="text-xs"
                              >
                                {isBangla
                                  ? "গ্রাহক অসন্তুষ্ট"
                                  : "Not Satisfied"}
                              </SelectItem>
                              <SelectItem value="other" className="text-xs">
                                {isBangla ? "অন্যান্য" : "Other"}
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </td>

                        {/* Total Refund for line */}
                        <td className="px-3 py-3.5 align-middle text-right font-bold text-primary font-mono text-xs">
                          {formatCurrency(item.quantity * item.unitPrice)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Interactive Item Cards (< md) */}
              <div className="md:hidden space-y-2.5">
                {selectedItems.map((item) => (
                  <div
                    key={item.id}
                    className={cn(
                      "p-3 rounded-xl border transition-all duration-150 shadow-2xs space-y-2.5 cursor-pointer",
                      item.isSelected
                        ? "bg-primary/5 border-primary/40 dark:bg-primary/10 dark:border-primary/50"
                        : "bg-card dark:bg-[#151b27] border-border/70 dark:border-[#1e2738]",
                    )}
                    onClick={() => toggleItemSelection(item.id)}
                  >
                    {/* Top Row: Checkbox + Thumbnail + Name + Total */}
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="shrink-0"
                        >
                          <Checkbox
                            checked={item.isSelected}
                            onCheckedChange={(checked) =>
                              toggleItemSelection(item.id, !!checked)
                            }
                            className="h-5 w-5 border-2 border-primary/40 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                          />
                        </div>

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
                              ? `SKU: ${item.sku}`
                              : ""}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-xs font-bold font-mono text-primary">
                          {formatCurrency(item.quantity * item.unitPrice)}
                        </span>
                      </div>
                    </div>

                    {/* Middle Row: Rate, Sold Qty & Stepper */}
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/40 text-xs">
                      <div className="text-[11px] text-muted-foreground font-medium">
                        <span className="font-semibold text-foreground font-mono">
                          {formatCurrency(item.unitPrice)}
                        </span>
                        <span className="mx-1">•</span>
                        <span>
                          {isBangla ? "বিক্রয়:" : "Sold:"}{" "}
                          {item.maxQuantity ?? item.quantity ?? 1}
                        </span>
                      </div>

                      {/* Stepper */}
                      <div
                        className="flex items-center border border-border rounded-lg bg-muted/40 h-8 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          disabled={(item.quantity || 0) <= 0}
                          onClick={() =>
                            handleQuantityChange(
                              item.id,
                              (item.quantity || 0) - 1,
                            )
                          }
                          className="h-full px-2.5 text-muted-foreground hover:text-foreground active:bg-muted disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                        >
                          -
                        </button>
                        <input
                          type="number"
                          min={0}
                          max={item.maxQuantity}
                          value={item.quantity || 0}
                          onChange={(e) =>
                            handleQuantityChange(item.id, e.target.value)
                          }
                          className="w-10 text-center h-full bg-transparent outline-none border-none text-xs font-semibold text-foreground font-mono [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        />
                        <button
                          type="button"
                          disabled={
                            item.maxQuantity !== undefined &&
                            (item.quantity || 0) >= item.maxQuantity
                          }
                          onClick={() =>
                            handleQuantityChange(
                              item.id,
                              (item.quantity || 0) + 1,
                            )
                          }
                          className="h-full px-2.5 text-muted-foreground hover:text-foreground active:bg-muted disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    {/* Bottom Row: Return Type & Reason */}
                    <div
                      className="grid grid-cols-2 gap-2 pt-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Select
                        value={item.returnType}
                        onValueChange={(val) =>
                          handleItemReturnTypeChange(item.id, val)
                        }
                      >
                        <SelectTrigger className="h-8 text-[11px] bg-background/50 w-full border-input">
                          <SelectValue
                            placeholder={
                              isBangla ? "ধরন নির্বাচন" : "Select Type"
                            }
                          />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="refund" className="text-xs">
                            {isBangla ? "রিফান্ড" : "Refund"}
                          </SelectItem>
                          <SelectItem value="exchange" className="text-xs">
                            {isBangla ? "বিনিময়" : "Exchange"}
                          </SelectItem>
                          <SelectItem value="restock" className="text-xs">
                            {isBangla ? "স্টকে ফেরত" : "Return to Stock"}
                          </SelectItem>
                          <SelectItem value="damage" className="text-xs">
                            {isBangla ? "ড্যামেজ" : "Damaged"}
                          </SelectItem>
                        </SelectContent>
                      </Select>

                      <Select
                        value={item.reason}
                        onValueChange={(val) =>
                          handleItemReasonChange(item.id, val)
                        }
                      >
                        <SelectTrigger className="h-8 text-[11px] bg-background/50 w-full border-input">
                          <SelectValue
                            placeholder={
                              isBangla ? "কারণ নির্বাচন" : "Select Reason"
                            }
                          />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="defective" className="text-xs">
                            {isBangla ? "ত্রুটিপূর্ণ / ড্যামেজ" : "Defective"}
                          </SelectItem>
                          <SelectItem value="expired" className="text-xs">
                            {isBangla ? "মেয়াদোত্তীর্ণ" : "Expired"}
                          </SelectItem>
                          <SelectItem value="wrong_item" className="text-xs">
                            {isBangla ? "ভুল পণ্য" : "Wrong Item"}
                          </SelectItem>
                          <SelectItem value="not_satisfied" className="text-xs">
                            {isBangla ? "গ্রাহক অসন্তুষ্ট" : "Not Satisfied"}
                          </SelectItem>
                          <SelectItem value="other" className="text-xs">
                            {isBangla ? "অন্যান্য" : "Other"}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                ))}
              </div>

              {/* Subtotal bar */}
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

            {/* Notes & Document Upload Card */}
            <div className="bg-card dark:bg-zinc-900/20 border border-border rounded-xl p-4 md:p-5 shadow-xs space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Notes */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <FileText className="h-4 w-4 text-primary" />
                    <span>
                      {isBangla ? "মন্তব্য বা নির্দেশনা" : "Remarks / Notes"}
                    </span>
                  </Label>
                  <Textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={
                      isBangla
                        ? "অতিরিক্ত মন্তব্য লিখুন..."
                        : "Write additional remarks..."
                    }
                    className="bg-background/50 border-input text-xs resize-none min-h-[90px] md:min-h-[120px]"
                  />
                </div>

                {/* Return Image / Document Upload */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <ImageIcon className="h-4 w-4 text-primary" />
                    <span>
                      {isBangla
                        ? "প্রমাণ ডকুমেন্ট বা ছবি"
                        : "Return Image / Document"}
                    </span>
                  </Label>

                  {returnImage ? (
                    <div className="relative rounded-lg border border-border overflow-hidden group bg-background/50 min-h-[90px] md:min-h-[120px] flex items-center justify-center">
                      <img
                        src={returnImage}
                        alt="Return proof"
                        className="h-full w-full object-contain p-2 max-h-[120px]"
                      />
                      <button
                        type="button"
                        onClick={() => setReturnImage(null)}
                        className="absolute top-2 right-2 bg-rose-500 text-white p-1 rounded-full hover:bg-rose-600 transition-colors shadow-md cursor-pointer"
                        title={isBangla ? "ছবি মুছুন" : "Remove image"}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center min-h-[90px] md:min-h-[120px] border-2 border-dashed border-input rounded-lg cursor-pointer bg-background/30 hover:bg-muted/40 transition-colors p-4 text-center">
                      <Upload className="h-5 w-5 text-muted-foreground mb-1" />
                      <span className="text-xs font-medium text-foreground">
                        {isBangla ? "ছবি আপলোড করুন" : "Upload Image"}
                      </span>
                      <span className="text-[10px] text-muted-foreground mt-0.5">
                        PNG, JPG or WEBP (Max 5MB)
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                    </label>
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
                  <span>{isBangla ? "নির্বাচিত আইটেম" : "Selected Items"}</span>
                  <span className="font-semibold text-foreground">
                    {selectedItemsCount}
                  </span>
                </div>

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
                      const isActive = refundMethod === m.id;
                      return (
                        <div
                          key={m.id}
                          onClick={() => setRefundMethod(m.id as any)}
                          className={cn(
                            "flex flex-col items-center gap-1 py-2 rounded-lg border cursor-pointer transition-all",
                            isActive
                              ? cn(m.bgClass, m.borderClass)
                              : "border-border/40 bg-muted/20 opacity-60",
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
                            {isBangla ? m.labelBn : m.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {refundMethod !== "cash" && (
                    <div className="space-y-1 pt-1">
                      <Label className="text-[10px] text-muted-foreground">
                        {isBangla
                          ? "অ্যাকাউন্ট আইডি / মোবাইল নং"
                          : "Account ID / Mobile No"}
                      </Label>
                      <Input
                        value={accountId}
                        onChange={(e) => setAccountId(e.target.value)}
                        placeholder="017xxxxxxxx / Acc No"
                        className="h-8 text-xs bg-background/50 border-input font-mono"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right Side: Desktop Refund Summary (3 Cols on Desktop) */}
          <div className="hidden lg:block lg:col-span-3 lg:sticky lg:top-6 space-y-6">
            <div className="bg-card dark:bg-zinc-900/20 border border-border rounded-xl p-5 space-y-4 shadow-xs">
              <h3 className="text-sm font-semibold text-foreground border-b border-border pb-2">
                {isBangla ? "ফেরত বিবরণী" : "Refund Summary"}
              </h3>

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between items-center text-muted-foreground">
                  <span>{isBangla ? "নির্বাচিত আইটেম" : "Selected Items"}</span>
                  <span className="font-semibold text-foreground font-mono">
                    {selectedItemsCount}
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
                      const isActive = refundMethod === m.id;
                      return (
                        <div
                          key={m.id}
                          onClick={() => setRefundMethod(m.id as any)}
                          className={cn(
                            "flex flex-col items-center gap-1 py-2 rounded-lg border cursor-pointer transition-all",
                            isActive
                              ? cn(m.bgClass, m.borderClass)
                              : "border-border/40 bg-muted/20 opacity-60 hover:opacity-100",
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
                            {isBangla ? m.labelBn : m.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {refundMethod !== "cash" && (
                    <div className="space-y-1">
                      <Label className="text-[11px] text-muted-foreground">
                        {isBangla
                          ? "অ্যাকাউন্ট আইডি / মোবাইল নং"
                          : "Account ID / Mobile No"}
                      </Label>
                      <Input
                        value={accountId}
                        onChange={(e) => setAccountId(e.target.value)}
                        placeholder="017xxxxxxxx / Acc No"
                        className="h-8 text-xs bg-background/50 border-input font-mono"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-3 border-t border-border flex flex-col pointer-events-auto">
                <Button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isPending || selectedItemsCount === 0}
                  className="w-full h-10 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold flex items-center justify-center gap-1.5 cursor-pointer text-xs transition-colors shadow-xs disabled:opacity-50"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin text-white" />
                      <span>
                        {isBangla ? "প্রসেস হচ্ছে..." : "Processing..."}
                      </span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      <span>
                        {isBangla
                          ? "ফেরত নিশ্চিত করুন"
                          : "Confirm Sales Return"}
                      </span>
                    </>
                  )}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.push("/sales/returns")}
                  className="w-full h-10 bg-secondary hover:bg-secondary/80 text-secondary-foreground border border-border font-semibold flex items-center justify-center gap-1.5 cursor-pointer text-xs transition-colors"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>{isBangla ? "বাতিল" : "Cancel"}</span>
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* MOBILE STICKY BOTTOM ACTION BAR (< lg)                     */}
      {/* ========================================================= */}
      {!!selectedSaleId && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-card/95 backdrop-blur-md border-t border-border/80 p-3 pb-safe shadow-xl">
          <div className="flex items-center justify-between gap-3 w-full max-w-full">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/sales/returns")}
              className="h-10 px-4 bg-secondary/60 hover:bg-secondary text-secondary-foreground border-border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>
                {isBangla ? "বাতিল" : "Cancel"}
              </span>
            </Button>

            <Button
              type="button"
              onClick={handleSubmit}
              disabled={isPending || selectedItemsCount === 0}
              className="h-10 px-5 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50 shrink-0"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-white" />
                  <span>{isBangla ? "সংরক্ষণ..." : "Saving..."}</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{isBangla ? "ফেরত দিন" : "Complete"}</span>
                </>
              )}
            </Button>
          </div>
        </div>
      )}
      {/* Invoice Preview Modal shown after creating a sales return */}
      {createdInvoiceData && (
        <InvoicePreviewDialog
          open={isInvoiceModalOpen}
          onOpenChange={(open) => {
            setIsInvoiceModalOpen(open);
            if (!open) {
              router.push("/sales/returns");
            }
          }}
          data={createdInvoiceData}
          isBangla={isBangla}
          onDone={() => {
            setIsInvoiceModalOpen(false);
            router.push("/sales/returns");
          }}
          doneText={isBangla ? "বিক্রয় ফেরত তালিকায় যান" : "Go to Sales Returns"}
        />
      )}
    </div>
  );
}

export default function SalesReturnPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      }
    >
      <SalesReturnContent />
    </Suspense>
  );
}
