"use client";

import { useState, useMemo, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { FallbackImage } from "@/components/common";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import {
  Banknote,
  CreditCard,
  Smartphone,
  Trash2,
  Calendar as CalendarIcon,
  Check,
  X,
  ArrowLeft,
  Users,
  Loader2,
  Sparkles,
  Gift,
  Search,
  Phone,
  Package,
  AlertCircle,
  Lock,
  Plus,
  Minus,
  User,
  ChevronDown,
  ChevronRight,
  ScanBarcode,
  Info,
  Mic,
  ShoppingBag,
  Percent,
  Tag,
  StickyNote,
} from "lucide-react";
import { useCurrency, useAppTranslation } from "@/hooks/useAppTranslation";
import { formatNumber } from "@/utils/formatters";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useGetItems, useGetItemBatches } from "@/hooks/api/useItems";
import { useGetItemsCategories } from "@/hooks/api/useItemCategories";
import { getItems } from "@/services/item.services";
import { scanAudio } from "@/lib/audioFeedback";
import { useBarcodeScanner } from "@/hooks/useBarcodeScanner";
import { useParties } from "@/hooks/api/useParties";
import { useCreateSales } from "@/hooks/api/useSales";
import { useGetOffers } from "@/hooks/api/useOffers";
import { useGetPaymentMethods } from "@/hooks/api/usePaymentMethod";
import {
  Offer,
  POSAppliedOffer,
  calculateBogoOffer,
  calculatePercentageOffer,
  calculateFlatOffer,
  calculateBundleOffer,
} from "@/types/offer.types";
import Image from "next/image";
import { useSessionStore } from "@/stores/sessionStore";
import { useBranchStore } from "@/stores/branchStore";
import {
  useHoldSaleStore,
  type HeldSalePayload,
  type HeldSaleRecord,
} from "@/stores/holdSaleStore";
import { InvoicePreviewDialog } from "@/components/invoice/InvoiceActions";
import { InvoiceData, InvoiceItem } from "@/types/invoice";
import { amountToWords } from "@/utils/numberToWords";
import { useGetBranches } from "@/hooks/api/useBranches";
import { resolveRealBusinessInfo } from "@/utils/buildInvoiceData";

interface PaymentRow {
  id: string;
  method: "cash" | "bank" | "mobile_banking";
  accountId: string;
  reference: string;
  transactionId: string;
  amount: number;
  date: Date;
}

const METHODS = [
  {
    id: "cash",
    label: "Cash",
    icon: Banknote,
    accent: "var(--emerald-500)",
    colorClass: "text-emerald-500",
    bgClass: "bg-emerald-500/10",
    borderClass: "border-emerald-500/20",
  },
  {
    id: "bank",
    label: "Bank/Card",
    icon: CreditCard,
    accent: "var(--blue-500)",
    colorClass: "text-blue-500",
    bgClass: "bg-blue-500/10",
    borderClass: "border-blue-500/20",
  },
  {
    id: "mobile_banking",
    label: "Mobile Banking",
    icon: Smartphone,
    accent: "var(--orange-500)",
    colorClass: "text-orange-500",
    bgClass: "bg-orange-500/10",
    borderClass: "border-orange-500/20",
  },
];

const MONOGRAM_TINTS = [
  "bg-emerald-500/12 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  "bg-amber-500/12 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  "bg-teal-500/12 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300",
  "bg-sky-500/12 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
  "bg-violet-500/12 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
  "bg-rose-500/12 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
  "bg-indigo-500/12 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
];

function getProductMonogram(name?: string): string {
  const trimmed = (name || "").trim();
  if (!trimmed) return "P";
  return Array.from(trimmed)[0].toUpperCase();
}

function toLocalizedDigits(value: string | number, isBangla: boolean): string {
  const str = String(value ?? "");
  if (!isBangla) return str;
  const bnDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return str.replace(/\d/g, (d) => bnDigits[Number(d)]);
}

function getMonogramTint(seed?: string): string {
  const str = seed || "default";
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return MONOGRAM_TINTS[Math.abs(hash) % MONOGRAM_TINTS.length];
}

interface BillingItemRow {
  id: string;
  itemId: string;
  itemName: string;
  batchNo?: string;
  quantity: number;
  unitPrice: number;
  costPrice: number;
  taxRate: number;
  taxAmount: number;
  discountPercent: number;
  discountFlat: number;
  total: number;
  searchQuery: string;
  showSuggestions: boolean;
  imageUrl?: string;
  maxQuantity?: number;
  // Offer fields
  appliedOffer?: POSAppliedOffer | null;
  chargedQuantity: number;
  freeQuantity: number;
  offerSavings: number;
}

function NewSaleContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const partyIdParam = searchParams.get("partyId") || "";
  const { t, isBangla } = useAppTranslation();
  const { formatCurrency } = useCurrency();
  const { mutate, isPending } = useCreateSales();

  // Invoice Preview State after creating a sale
  const [createdInvoiceData, setCreatedInvoiceData] =
    useState<InvoiceData | null>(null);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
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

  // API Data
  const [phoneSearchQuery, setPhoneSearchQuery] = useState("");
  const [debouncedPartySearchQuery, setDebouncedPartySearchQuery] =
    useState("");

  const [showPartySuggestions, setShowPartySuggestions] = useState(false);
  const [productSearchQuery, setProductSearchQuery] = useState("");
  const [showProductSuggestions, setShowProductSuggestions] = useState(false);
  const [invoiceDate, setInvoiceDate] = useState<Date>(new Date());

  // Form State
  const [selectedParty, setSelectedParty] = useState<any>(null);
  const [selectedPartyId, setSelectedPartyId] = useState<string>(partyIdParam);

  // Debounce phone search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedPartySearchQuery(phoneSearchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [phoneSearchQuery]);

  // Batch selection in search suggestion dropdown
  const [selectedProductForBatch, setSelectedProductForBatch] =
    useState<any>(null);

  const [splitMode, setSplitMode] = useState(false);
  const [activeSplitMethod, setActiveSplitMethod] = useState<string>("cash");

  // New Fields (VAT, Additional Charge)
  const [vatConfig, setVatConfig] = useState<{
    type: "flat" | "percent";
    value: number;
  }>({
    type: "flat",
    value: 0,
  });
  const [additionalCharge, setAdditionalCharge] = useState<string>("0");

  // Modal Controls
  const [isEditVatOpen, setIsEditVatOpen] = useState(false);

  // Modal temporary values
  const [tempVatType, setTempVatType] = useState<"flat" | "percent">("flat");
  const [tempVatValue, setTempVatValue] = useState<string>("0");

  // Billing Items Table Rows
  const [selectedItems, setSelectedItems] = useState<BillingItemRow[]>([]);

  // POS Catalog & UI States
  const [activeBillTab, setActiveBillTab] = useState<"current" | "hold">(
    "current",
  );
  const heldBills = useHoldSaleStore((state) => state.heldBills);
  const addHeldBill = useHoldSaleStore((state) => state.addHeldBill);
  const removeHeldBill = useHoldSaleStore((state) => state.removeHeldBill);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("all");
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [showDiscountInput, setShowDiscountInput] = useState(false);
  const [showAdditionalChargeInput, setShowAdditionalChargeInput] =
    useState(false);
  const [showNotesInput, setShowNotesInput] = useState(false);
  const [isMobileBillSheetOpen, setIsMobileBillSheetOpen] = useState(false);
  const [isMobileCustomerModalOpen, setIsMobileCustomerModalOpen] =
    useState(false);
  const [mobileCustomerSearch, setMobileCustomerSearch] = useState("");
  const [editingItemForPrice, setEditingItemForPrice] =
    useState<BillingItemRow | null>(null);
  const [tempNewPrice, setTempNewPrice] = useState<string>("");
  const [tempNewItemDiscount, setTempNewItemDiscount] = useState<string>("");
  const [mobileDiscountType, setMobileDiscountType] = useState<
    "fixed" | "percent"
  >("fixed");
  const [mobileDiscountValue, setMobileDiscountValue] = useState<string>("");

  const { data: itemCategoriesData = [] } = useGetItemsCategories();
  const itemCategories = useMemo(() => {
    return Array.isArray(itemCategoriesData)
      ? itemCategoriesData
      : (itemCategoriesData as any)?.data || [];
  }, [itemCategoriesData]);

  const { data: items = [], isLoading: isLoadingItems } = useGetItems({
    search: productSearchQuery.trim() || undefined,
    categoryId: selectedCategoryId !== "all" ? selectedCategoryId : undefined,
    page: 1,
    limit: 100,
  });

  const { data: batchesData, isLoading: loadingBatches } = useGetItemBatches(
    selectedProductForBatch?.id || "",
    { enabled: !!selectedProductForBatch?.id },
  );
  const itemsBatches = batchesData?.batches;
  const { data: partiesData = [] } = useParties({
    type: "customer",
    search: debouncedPartySearchQuery,
    includeWalkIn: true,
    page: 1,
    limit: 100,
  });
  const { data: paymentMethods = [] } = useGetPaymentMethods();

  // Fetch active offers for auto-detection
  const { data: offersData } = useGetOffers({ status: "active" });
  const activeOffers: Offer[] = offersData?.data || [];

  const parties = useMemo(() => {
    return Array.isArray(partiesData)
      ? partiesData
      : (partiesData as any)?.data || [];
  }, [partiesData]);

  // Find active offer for a product+batch combination
  const findActiveOffer = (itemId: string, batchNo?: string): Offer | null => {
    if (!itemId) return null;
    const match = activeOffers.find(
      (o) =>
        o.productId === itemId &&
        o.status === "active" &&
        (!o.batchId || !batchNo || o.batchId === batchNo),
    );
    return match || null;
  };

  const activePaymentMethods = useMemo(() => {
    const list = Array.isArray(paymentMethods) ? paymentMethods : [];
    return list.filter((pm: any) => {
      if (pm?.isActive === false) return false;
      if (pm?.status && String(pm.status).toLowerCase() !== "active") {
        return false;
      }
      return true;
    });
  }, [paymentMethods]);

  const accounts = useMemo(() => {
    return activePaymentMethods.map((pm: any) => ({
      id: pm.id,
      name: pm.name || pm.bankName || pm.provider || "",
      balance: pm.currentBalance || pm.openingBalance || 0,
      type: pm.type === "wallet" ? "mobile_banking" : pm.type,
    }));
  }, [activePaymentMethods]);

  const [notes, setNotes] = useState("");

  // Payment states
  const [isDueMode, setIsDueMode] = useState(false);
  const [payments, setPayments] = useState<PaymentRow[]>([
    {
      id: "pay-initial",
      method: "cash",
      accountId: "",
      reference: "",
      transactionId: "",
      amount: 0,
      date: new Date(),
    },
  ]);

  // Default customer name fallback
  const defaultCustomerName = isBangla
    ? "ওয়াকিং কাস্টমার"
    : "Walking Customer";

  // Handle selecting party
  const handleSelectParty = (party: any) => {
    setSelectedParty(party);
    setSelectedPartyId(party.id);
    setPhoneSearchQuery(party.phone || "");
    setShowPartySuggestions(false);
  };

  // Handle Customer Phone change with auto-selection
  const handlePhoneChange = (inputVal: string) => {
    setPhoneSearchQuery(inputVal);
    const cleanInput = inputVal.trim().replace(/[\s\-\+\(\)]/g, "");

    if (!cleanInput) {
      if (selectedParty) {
        setSelectedParty(null);
        setSelectedPartyId("");
      }
      return;
    }

    // Match party by phone number in DB
    const matched = parties.find((p: any) => {
      if (!p.phone) return false;
      const cleanPhone = p.phone.trim().replace(/[\s\-\+\(\)]/g, "");
      return cleanPhone === cleanInput || p.phone.trim() === inputVal.trim();
    });

    if (matched) {
      setSelectedParty(matched);
      setSelectedPartyId(matched.id);
    } else {
      if (selectedParty) {
        setSelectedParty(null);
        setSelectedPartyId("");
      }
    }
  };

  // Calculations
  const rawSubtotal = useMemo(() => {
    return selectedItems.reduce(
      (sum, item) => sum + item.quantity * item.unitPrice,
      0,
    );
  }, [selectedItems]);

  const totalDiscount = useMemo(() => {
    return selectedItems.reduce((sum, item) => sum + item.discountFlat, 0);
  }, [selectedItems]);

  const totalOfferSavings = useMemo(() => {
    return selectedItems.reduce(
      (sum, item) => sum + (item.offerSavings || 0),
      0,
    );
  }, [selectedItems]);

  const subtotalAfterDiscount = useMemo(() => {
    return Math.max(0, rawSubtotal - totalDiscount);
  }, [rawSubtotal, totalDiscount]);

  const totalTax = useMemo(() => {
    return selectedItems.reduce((sum, item) => sum + (item.taxAmount || 0), 0);
  }, [selectedItems]);

  const vatVal = useMemo(() => {
    if (vatConfig.type === "flat") {
      return vatConfig.value;
    } else {
      return (
        parseFloat(
          (subtotalAfterDiscount * (vatConfig.value / 100)).toFixed(2),
        ) || 0
      );
    }
  }, [vatConfig, subtotalAfterDiscount]);

  const additionalChargeVal = useMemo(() => {
    return parseFloat(additionalCharge) || 0;
  }, [additionalCharge]);

  const grandTotal = useMemo(() => {
    return Math.max(
      0,
      subtotalAfterDiscount + totalTax + vatVal + additionalChargeVal,
    );
  }, [subtotalAfterDiscount, totalTax, vatVal, additionalChargeVal]);

  // Mobile specific discount, payable amount, and list filters
  const mobileDiscountAmount = useMemo(() => {
    const val = parseFloat(mobileDiscountValue) || 0;
    if (val <= 0) return 0;
    if (mobileDiscountType === "fixed") {
      return Math.min(subtotalAfterDiscount, val);
    } else {
      const pct = Math.min(100, Math.max(0, val));
      return parseFloat(((subtotalAfterDiscount * pct) / 100).toFixed(2));
    }
  }, [mobileDiscountType, mobileDiscountValue, subtotalAfterDiscount]);

  const mobilePayableTotal = useMemo(() => {
    return Math.max(
      0,
      rawSubtotal -
        mobileDiscountAmount +
        totalTax +
        vatVal +
        additionalChargeVal,
    );
  }, [
    rawSubtotal,
    mobileDiscountAmount,
    totalTax,
    vatVal,
    additionalChargeVal,
  ]);

  const mobileFilteredParties = useMemo(() => {
    if (!mobileCustomerSearch.trim()) return parties;
    const q = mobileCustomerSearch.toLowerCase().trim();
    return parties.filter(
      (p: any) =>
        (p.name && p.name.toLowerCase().includes(q)) ||
        (p.phone && p.phone.toLowerCase().includes(q)),
    );
  }, [parties, mobileCustomerSearch]);

  const totalPaid = useMemo(() => {
    return payments.reduce((sum, p) => sum + (p.amount || 0), 0);
  }, [payments]);

  const due = useMemo(() => {
    return Math.max(0, grandTotal - totalPaid);
  }, [grandTotal, totalPaid]);

  const effectiveGrandTotal = useMemo(() => {
    return Math.max(
      0,
      parseFloat(
        (
          subtotalAfterDiscount -
          mobileDiscountAmount +
          totalTax +
          vatVal +
          additionalChargeVal
        ).toFixed(2),
      ),
    );
  }, [
    subtotalAfterDiscount,
    mobileDiscountAmount,
    totalTax,
    vatVal,
    additionalChargeVal,
  ]);

  const effectiveDue = useMemo(() => {
    return Math.max(
      0,
      parseFloat((effectiveGrandTotal - totalPaid).toFixed(2)),
    );
  }, [effectiveGrandTotal, totalPaid]);

  const changeReturned = useMemo(() => {
    return Math.max(0, totalPaid - effectiveGrandTotal);
  }, [totalPaid, effectiveGrandTotal]);

  // Validation & Warnings
  const [paymentWarning, setPaymentWarning] = useState<string | null>(null);

  const isPaidAmountExceeded = useMemo(() => {
    return totalPaid > effectiveGrandTotal;
  }, [totalPaid, effectiveGrandTotal]);

  const currentWarning = useMemo(() => {
    if (paymentWarning) return paymentWarning;
    if (totalPaid > effectiveGrandTotal) {
      return isBangla
        ? `পরিশোধিত পরিমাণ মোট পরিমাণের চেয়ে বেশি হতে পারে না (সর্বোচ্চ: ${formatCurrency(effectiveGrandTotal)})`
        : `Paid amount cannot exceed grand total (Max allowed: ${formatCurrency(effectiveGrandTotal)})`;
    }
    return null;
  }, [
    paymentWarning,
    totalPaid,
    effectiveGrandTotal,
    isBangla,
    formatCurrency,
  ]);

  const toggleSplitMode = () => {
    setPaymentWarning(null);
    if (splitMode) {
      // Revert to single payment mode
      setPayments([
        {
          id: Math.random().toString(),
          method: "cash",
          accountId: "",
          reference: "",
          transactionId: "",
          amount: Math.min(totalPaid || grandTotal, grandTotal),
          date: new Date(),
        },
      ]);
    } else {
      setActiveSplitMethod("cash");
      // Enter split mode
      setPayments([
        {
          id: "cash-split",
          method: "cash",
          accountId: "",
          reference: "",
          transactionId: "",
          amount: Math.min(totalPaid || grandTotal, grandTotal),
          date: new Date(),
        },
        {
          id: "bank-split",
          method: "bank",
          accountId: "",
          reference: "",
          transactionId: "",
          amount: 0,
          date: new Date(),
        },
        {
          id: "mobile-split",
          method: "mobile_banking",
          accountId: "",
          reference: "",
          transactionId: "",
          amount: 0,
          date: new Date(),
        },
      ]);
    }
    setSplitMode(!splitMode);
  };

  const handlePaymentFieldChange = (
    id: string,
    field: keyof PaymentRow,
    value: any,
  ) => {
    if (field === "amount") {
      const numValue =
        typeof value === "number" ? value : parseFloat(value) || 0;

      if (numValue < 0) {
        setPaymentWarning(
          isBangla
            ? "পরিশোধের পরিমাণ ঋণাত্মক হতে পারে না"
            : "Paid amount cannot be negative",
        );
        return;
      }

      // Calculate total paid by other payments (in split mode)
      const otherPaymentsTotal = payments
        .filter((p) => p.id !== id)
        .reduce((sum, p) => sum + (p.amount || 0), 0);

      const maxLimit =
        effectiveGrandTotal > 0 ? effectiveGrandTotal : grandTotal;
      const maxAllowed = Math.max(
        0,
        parseFloat((maxLimit - otherPaymentsTotal).toFixed(2)),
      );

      if (numValue > maxAllowed) {
        setPaymentWarning(
          isBangla
            ? `পরিশোধের পরিমাণ সর্বমোট টাকার বেশি হতে পারবে না (সর্বোচ্চ: ${formatCurrency(maxAllowed)})`
            : `Paid amount cannot exceed grand total (Max allowed: ${formatCurrency(maxAllowed)})`,
        );
        return; // The input field cannot receive data when exceeded
      } else {
        setPaymentWarning(null);
      }
    }

    setPayments((prev) =>
      prev.map((p) => {
        if (p.id === id) {
          return {
            ...p,
            [field]: value,
            ...(field === "method" && p.method !== value
              ? { accountId: "" }
              : {}),
          };
        }
        return p;
      }),
    );
  };

  // Calculate Item Tax Amount helper
  const calculateItemTaxAmount = (
    qty: number,
    price: number,
    flatDiscount: number,
    taxRate: number,
  ) => {
    const taxableAmount = Math.max(0, qty * price - flatDiscount);
    return parseFloat((taxableAmount * (taxRate / 100)).toFixed(2)) || 0;
  };

  // Calculate Row Total helper
  const calculateRowTotal = (
    qty: number,
    price: number,
    flatDiscount: number,
  ) => {
    return Math.max(0, qty * price - flatDiscount);
  };

  // Add Product to Table with chosen batch
  const handleSelectBatchAndAdd = (product: any, batch?: any) => {
    if (!product) return;
    const batchNo = batch?.batchNumber || batch?.batchNo || batch?.name || "";
    const maxQuantity = Number(
      batch?.quantity ?? product.currentStock ?? product?.quantity ?? 0,
    );
    if (maxQuantity <= 0) return;

    const existingRow = selectedItems.find(
      (item) => item.itemId === product.id && (item.batchNo || "") === batchNo,
    );
    if (
      existingRow &&
      existingRow.quantity >= (existingRow.maxQuantity ?? maxQuantity)
    ) {
      return;
    }

    const price =
      batch?.sellingPrice || batch?.unitPrice || product.sellingPrice || 0;
    const costPrice = batch?.costPrice || product.costPrice || 0;
    const taxRate = Number(
      batch?.taxRate ??
        batch?.taxPercent ??
        product?.taxRate ??
        product?.taxPercent ??
        product?.taxCategory?.rate ??
        product?.tax ??
        0,
    );

    setSelectedItems((prev) => {
      const existingIndex = prev.findIndex(
        (item) =>
          item.itemId === product.id && (item.batchNo || "") === batchNo,
      );

      if (existingIndex > -1) {
        return prev.map((item, idx) => {
          if (idx === existingIndex) {
            const newQty = item.quantity + 1;
            const flatDiscount = item.discountFlat || 0;
            const total = calculateRowTotal(newQty, price, flatDiscount);
            const rowTaxRate = item.taxRate ?? taxRate;
            const taxAmount = calculateItemTaxAmount(
              newQty,
              price,
              flatDiscount,
              rowTaxRate,
            );

            const offer = findActiveOffer(product.id, batchNo);
            let appliedOffer: POSAppliedOffer | null = null;
            let chargedQty = newQty;
            let freeQty = 0;
            let offerSavings = 0;

            if (offer) {
              switch (offer.type) {
                case "bogo":
                  appliedOffer = calculateBogoOffer(
                    newQty,
                    offer.bogoConfig?.buyQuantity || 1,
                    offer.bogoConfig?.freeQuantity || 1,
                    price,
                  );
                  break;
                case "percentage":
                  appliedOffer = calculatePercentageOffer(
                    newQty,
                    offer.percentageConfig?.percentage || 0,
                    price,
                  );
                  break;
                case "flat":
                  appliedOffer = calculateFlatOffer(
                    newQty,
                    offer.flatConfig?.amount || 0,
                    offer.flatConfig?.scope || "per_unit",
                    price,
                  );
                  break;
                case "bundle":
                  appliedOffer = calculateBundleOffer(
                    newQty,
                    offer.bundleConfig?.bundleQuantity || 2,
                    offer.bundleConfig?.bundlePrice || 0,
                    price,
                  );
                  break;
              }
              if (appliedOffer) {
                appliedOffer.offerId = offer.id;
                chargedQty = appliedOffer.chargedQuantity;
                freeQty = appliedOffer.freeQuantity;
                offerSavings = appliedOffer.savings;
              }
            }

            return {
              ...item,
              quantity: newQty,
              unitPrice: price,
              maxQuantity: item.maxQuantity ?? maxQuantity,
              taxRate: rowTaxRate,
              taxAmount,
              total,
              appliedOffer,
              chargedQuantity: chargedQty,
              freeQuantity: freeQty,
              offerSavings,
            };
          }
          return item;
        });
      }

      const offer = findActiveOffer(product.id, batchNo);
      let appliedOffer: POSAppliedOffer | null = null;
      let chargedQty = 1;
      let freeQty = 0;
      let offerSavings = 0;

      if (offer) {
        switch (offer.type) {
          case "bogo":
            appliedOffer = calculateBogoOffer(
              1,
              offer.bogoConfig?.buyQuantity || 1,
              offer.bogoConfig?.freeQuantity || 1,
              price,
            );
            break;
          case "percentage":
            appliedOffer = calculatePercentageOffer(
              1,
              offer.percentageConfig?.percentage || 0,
              price,
            );
            break;
          case "flat":
            appliedOffer = calculateFlatOffer(
              1,
              offer.flatConfig?.amount || 0,
              offer.flatConfig?.scope || "per_unit",
              price,
            );
            break;
          case "bundle":
            appliedOffer = calculateBundleOffer(
              1,
              offer.bundleConfig?.bundleQuantity || 2,
              offer.bundleConfig?.bundlePrice || 0,
              price,
            );
            break;
        }
        if (appliedOffer) {
          appliedOffer.offerId = offer.id;
          chargedQty = appliedOffer.chargedQuantity;
          freeQty = appliedOffer.freeQuantity;
          offerSavings = appliedOffer.savings;
        }
      }

      const initialTaxAmount = calculateItemTaxAmount(1, price, 0, taxRate);

      const newItemRow: BillingItemRow = {
        id: Math.random().toString(),
        itemId: product.id,
        itemName: product.name,
        batchNo: batchNo,
        quantity: 1,
        unitPrice: price,
        costPrice: costPrice,
        taxRate: taxRate,
        taxAmount: initialTaxAmount,
        discountPercent: 0,
        discountFlat: 0,
        total: price,
        searchQuery: "",
        showSuggestions: false,
        imageUrl: product.imageUrl || "",
        maxQuantity,
        appliedOffer,
        chargedQuantity: chargedQty,
        freeQuantity: freeQty,
        offerSavings,
      };

      const emptyRowIndex = prev.findIndex((i) => i.itemId === "");
      if (emptyRowIndex > -1 && prev.length === 1) {
        return [newItemRow];
      }

      return [...prev.filter((i) => i.itemId !== ""), newItemRow];
    });

    setProductSearchQuery("");
    setShowProductSuggestions(false);
    setSelectedProductForBatch(null);
  };

  // Handle selecting a product from search suggestions
  const handleSelectProduct = (product: any) => {
    if (!product) return;
    setSelectedProductForBatch(product);
  };

  // Auto-add product if it has 1 or fewer batches
  useEffect(() => {
    if (
      selectedProductForBatch &&
      !loadingBatches &&
      itemsBatches !== undefined
    ) {
      if (itemsBatches.length <= 1) {
        handleSelectBatchAndAdd(
          selectedProductForBatch,
          itemsBatches[0] || null,
        );
      }
    }
  }, [selectedProductForBatch, itemsBatches, loadingBatches]);

  // Handle incoming physical barcode scan
  const handleBarcodeScan = async (code: string) => {
    const query = code.trim().toLowerCase();
    if (!query) return;

    // 1. Find product in loaded list
    let product = items.find(
      (p: any) =>
        p.barcode?.toLowerCase() === query || p.sku?.toLowerCase() === query,
    );

    // 2. If not found in current list, search via API
    if (!product) {
      try {
        const res = await getItems({ search: query, limit: 1 });
        const list = res?.data || res || [];
        product = Array.isArray(list) ? list[0] : null;
      } catch {
        // Fallback silently if query fails
      }
    }

    // 3. If not found, play error sound & alert
    if (!product) {
      scanAudio.playError();
      toast.error(
        isBangla ? `পণ্য পাওয়া যায়নি (${code})` : `Item not found: ${code}`,
      );
      return;
    }

    // 4. Product found: play chime & add to cart
    scanAudio.playSuccess();
    toast.success(
      isBangla
        ? `স্ক্যান সম্পন্ন: ${product.name}`
        : `Scanned: ${product.name}`,
    );

    if (product.trackBatch) {
      handleSelectProduct(product);
    } else {
      handleSelectBatchAndAdd(product, null);
    }
  };

  // Listen to physical barcode scanner
  useBarcodeScanner(handleBarcodeScan);

  // Remove Item Row
  const removeItemRow = (id: string) => {
    setSelectedItems((prev) => prev.filter((item) => item.id !== id));
  };

  // Handle Quantity Change
  const handleQuantityChange = (id: string, val: string) => {
    const rawQty = Math.max(0, parseFloat(val) || 0);
    const targetItem = selectedItems.find((i) => i.id === id);
    const maxQty = targetItem?.maxQuantity;
    const qty =
      maxQty !== undefined ? Math.min(rawQty, Math.max(0, maxQty)) : rawQty;

    setSelectedItems((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const price = item.unitPrice || 0;
          const flat =
            parseFloat(
              (price * qty * (item.discountPercent / 100)).toFixed(2),
            ) || 0;
          const total = calculateRowTotal(qty, price, flat);
          const taxAmount = calculateItemTaxAmount(
            qty,
            price,
            flat,
            item.taxRate || 0,
          );

          // Recalculate offer with new quantity
          let appliedOffer: POSAppliedOffer | null = null;
          let chargedQty = qty;
          let freeQty = 0;
          let offerSavings = 0;

          if (item.itemId && item.appliedOffer) {
            const offer = findActiveOffer(item.itemId, item.batchNo);
            if (offer) {
              switch (offer.type) {
                case "bogo":
                  appliedOffer = calculateBogoOffer(
                    qty,
                    offer.bogoConfig?.buyQuantity || 1,
                    offer.bogoConfig?.freeQuantity || 1,
                    price,
                  );
                  break;
                case "percentage":
                  appliedOffer = calculatePercentageOffer(
                    qty,
                    offer.percentageConfig?.percentage || 0,
                    price,
                  );
                  break;
                case "flat":
                  appliedOffer = calculateFlatOffer(
                    qty,
                    offer.flatConfig?.amount || 0,
                    offer.flatConfig?.scope || "per_unit",
                    price,
                  );
                  break;
                case "bundle":
                  appliedOffer = calculateBundleOffer(
                    qty,
                    offer.bundleConfig?.bundleQuantity || 2,
                    offer.bundleConfig?.bundlePrice || 0,
                    price,
                  );
                  break;
              }
              if (appliedOffer) {
                appliedOffer.offerId = offer.id;
                chargedQty = appliedOffer.chargedQuantity;
                freeQty = appliedOffer.freeQuantity;
                offerSavings = appliedOffer.savings;
              }
            }
          }

          return {
            ...item,
            quantity: qty,
            discountFlat: flat,
            taxAmount,
            total,
            appliedOffer,
            chargedQuantity: chargedQty,
            freeQuantity: freeQty,
            offerSavings,
          };
        }
        return item;
      }),
    );
  };

  // Handle Rate & Item Discount Change
  const handleRateAndDiscountChange = (
    id: string,
    rateVal: string,
    flatDiscountVal?: string,
  ) => {
    const rate = Math.max(0, parseFloat(rateVal) || 0);
    setSelectedItems((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const qty = item.quantity || 0;
          const flat =
            flatDiscountVal !== undefined
              ? Math.max(
                  0,
                  Math.min(rate * qty, parseFloat(flatDiscountVal) || 0),
                )
              : parseFloat(
                  (rate * qty * (item.discountPercent / 100)).toFixed(2),
                ) || 0;
          const total = calculateRowTotal(qty, rate, flat);
          const taxAmount = calculateItemTaxAmount(
            qty,
            rate,
            flat,
            item.taxRate || 0,
          );
          return {
            ...item,
            unitPrice: rate,
            discountFlat: flat,
            taxAmount,
            total,
          };
        }
        return item;
      }),
    );
  };

  // Catalog helpers for product grid & mobile list
  const getProductCartQty = (productId: string) => {
    return selectedItems
      .filter((i) => i.itemId === productId)
      .reduce((sum, i) => sum + (i.quantity || 0), 0);
  };

  const handleDecrementCatalogProduct = (productId: string) => {
    const matchingRows = selectedItems.filter((i) => i.itemId === productId);
    if (matchingRows.length === 0) return;
    const target = matchingRows[matchingRows.length - 1];
    if (target.quantity <= 1) {
      removeItemRow(target.id);
    } else {
      handleQuantityChange(target.id, String(target.quantity - 1));
    }
  };

  const totalCartQuantity = useMemo(() => {
    return selectedItems
      .filter((i) => i.itemId)
      .reduce((sum, i) => sum + (i.quantity || 0), 0);
  }, [selectedItems]);

  // Handle Rate Change
  const handleRateChange = (id: string, val: string) => {
    handleRateAndDiscountChange(id, val);
  };

  // Modal Actions
  const saveVat = () => {
    const val = parseFloat(tempVatValue) || 0;
    setVatConfig({ type: tempVatType, value: val });
    setIsEditVatOpen(false);
  };

  // Handle adding product from mobile modal with specified quantity
  const handleAddProductFromModal = (
    product: any,
    qtyToAdd: number = 1,
    batch?: any,
  ) => {
    if (!product) return;
    const batchNo = batch?.batchNumber || batch?.batchNo || batch?.name || "";
    const maxQuantity = Number(
      batch?.quantity ?? product.currentStock ?? product?.quantity ?? 0,
    );
    if (maxQuantity <= 0) return;

    const existingRow = selectedItems.find(
      (item) => item.itemId === product.id && (item.batchNo || "") === batchNo,
    );
    if (
      (existingRow &&
        existingRow.quantity + qtyToAdd >
          (existingRow.maxQuantity ?? maxQuantity)) ||
      (!existingRow && qtyToAdd > maxQuantity)
    ) {
      return;
    }

    const price =
      batch?.sellingPrice || batch?.unitPrice || product.sellingPrice || 0;
    const costPrice = batch?.costPrice || product.costPrice || 0;
    const taxRate = Number(
      batch?.taxRate ??
        batch?.taxPercent ??
        product?.taxRate ??
        product?.taxPercent ??
        product?.taxCategory?.rate ??
        product?.tax ??
        0,
    );

    setSelectedItems((prev) => {
      const existingIndex = prev.findIndex(
        (item) =>
          item.itemId === product.id && (item.batchNo || "") === batchNo,
      );

      if (existingIndex > -1) {
        return prev.map((item, idx) => {
          if (idx === existingIndex) {
            const newQty = item.quantity + qtyToAdd;
            const flatDiscount = item.discountFlat || 0;
            const total = calculateRowTotal(newQty, price, flatDiscount);
            const rowTaxRate = item.taxRate ?? taxRate;
            const taxAmount = calculateItemTaxAmount(
              newQty,
              price,
              flatDiscount,
              rowTaxRate,
            );

            return {
              ...item,
              quantity: newQty,
              unitPrice: price,
              maxQuantity: item.maxQuantity ?? maxQuantity,
              taxRate: rowTaxRate,
              taxAmount,
              total,
            };
          }
          return item;
        });
      }

      const flatDiscount = 0;
      const total = calculateRowTotal(qtyToAdd, price, flatDiscount);
      const initialTaxAmount = calculateItemTaxAmount(
        qtyToAdd,
        price,
        0,
        taxRate,
      );

      const newItemRow: BillingItemRow = {
        id: Math.random().toString(),
        itemId: product.id,
        itemName: product.name,
        batchNo: batchNo,
        quantity: qtyToAdd,
        unitPrice: price,
        costPrice: costPrice,
        taxRate: taxRate,
        taxAmount: initialTaxAmount,
        discountPercent: 0,
        discountFlat: 0,
        total: total,
        searchQuery: "",
        showSuggestions: false,
        imageUrl: product.imageUrl || "",
        maxQuantity,
        appliedOffer: null,
        chargedQuantity: qtyToAdd,
        freeQuantity: 0,
        offerSavings: 0,
      };

      const emptyRowIndex = prev.findIndex((i) => i.itemId === "");
      if (emptyRowIndex > -1 && prev.length === 1) {
        return [newItemRow];
      }

      return [...prev.filter((i) => i.itemId !== ""), newItemRow];
    });

    toast.success(
      isBangla ? `${product.name} যোগ করা হয়েছে` : `Added ${product.name}`,
    );
  };

  // Handle submit form
  const handleSubmit = async () => {
    // Filter empty items
    const validItems = selectedItems.filter((i) => i.itemId !== "");
    if (validItems.length === 0) {
      toast.error(
        isBangla ? "অন্তত একটি পণ্য যোগ করুন" : "Add at least one item",
      );
      return;
    }

    // Reject negative or zero quantities and negative prices
    const invalidQtyOrPrice = validItems.find(
      (item) => Number(item.quantity) <= 0 || Number(item.unitPrice) < 0,
    );
    if (invalidQtyOrPrice) {
      toast.error(
        isBangla
          ? `"${invalidQtyOrPrice.itemName}" এর পরিমাণ ০-এর বেশি এবং মূল্য ঋণাত্মক হতে পারবে না`
          : `Price cannot be negative and quantity must be greater than 0 for "${invalidQtyOrPrice.itemName}"`,
      );
      return;
    }

    // Validate that unit price is not less than cost price
    const itemWithInvalidPrice = validItems.find((item) => {
      const product = items.find((p: any) => p.id === item.itemId);
      const costPrice = Number(
        product?.costPrice !== undefined && product?.costPrice !== null
          ? product.costPrice
          : (item.costPrice ?? 0),
      );
      const unitPrice = Number(item.unitPrice ?? 0);
      return costPrice > 0 && costPrice > unitPrice;
    });

    if (itemWithInvalidPrice) {
      const product = items.find(
        (p: any) => p.id === itemWithInvalidPrice.itemId,
      );
      const costPrice = Number(
        product?.costPrice !== undefined && product?.costPrice !== null
          ? product.costPrice
          : (itemWithInvalidPrice.costPrice ?? 0),
      );
      toast.error(
        isBangla
          ? `"${itemWithInvalidPrice.itemName}" এর বিক্রয় মূল্য (${formatCurrency(itemWithInvalidPrice.unitPrice)}) ক্রয় মূল্য (${formatCurrency(costPrice)}) এর চেয়ে কম হতে পারে না`
          : `Selling price (${formatCurrency(itemWithInvalidPrice.unitPrice)}) cannot be less than cost price (${formatCurrency(costPrice)}) for "${itemWithInvalidPrice.itemName}"`,
      );
      return;
    }

    const effectiveDiscount = parseFloat(
      (totalDiscount + mobileDiscountAmount).toFixed(2),
    );
    const effectiveTotal = effectiveGrandTotal;

    if (rawSubtotal > 0 && (effectiveDiscount >= rawSubtotal || effectiveTotal <= 0)) {
      toast.error(
        isBangla
          ? "ছাড় মোট বিলের সমান বা বেশি হতে পারবে না (সর্বমোট ০ হতে পারবে না)"
          : "Discount cannot equal or exceed the bill subtotal (Grand total must be > 0)",
      );
      return;
    }

    if (payments.some((p) => Number(p.amount) < 0) || totalPaid < 0) {
      toast.error(
        isBangla
          ? "পরিশোধিত পরিমাণ ঋণাত্মক হতে পারে না"
          : "Paid amount cannot be negative",
      );
      return;
    }

    if (totalPaid > effectiveTotal && payments.some((p) => p.amount > 0)) {
      toast.error(
        isBangla
          ? "পরিশোধিত পরিমাণ মোট পরিমাণের চেয়ে বেশি হতে পারে না"
          : "Paid amount cannot exceed grand total",
      );
      return;
    }

    const paymentList = payments.filter((p) => p.amount > 0);
    if (paymentList.some((p) => p.method !== "cash" && !p.accountId)) {
      toast.error(
        isBangla
          ? "ব্যাংক বা মোবাইল ব্যাংকিং অ্যাকাউন্ট নির্বাচন করুন"
          : "Select an account for each bank or mobile banking payment",
      );
      return;
    }
    const effectivePayments =
      paymentList.length > 0
        ? paymentList.map((p) => ({
            paymentId:
              p.accountId ||
              accounts.find((a: any) => a.type === p.method)?.id ||
              p.id,
            paymentType: p.method,
            amount: p.amount || 0,
          }))
        : [];

    const payload = {
      customerPhone: selectedParty?.phone || phoneSearchQuery || undefined,
      customerName: selectedParty?.name || defaultCustomerName,
      discount: effectiveDiscount,
      tax: parseFloat(totalTax.toFixed(2)),
      additionalCharges: additionalChargeVal,
      notes: notes || undefined,
      items: validItems.map((item) => ({
        itemId: item.itemId,
        batchId: item.batchNo,
        itemName: item.itemName,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
      })),
      paymentMethods: effectivePayments,
    };

    mutate(payload, {
      onSuccess: (res: any) => {
        toast.success(
          isBangla
            ? "বিক্রি সফলভাবে সম্পন্ন হয়েছে"
            : "Sale completed successfully",
        );

        const createdSale = res?.data || res;
        const invNo =
          createdSale?.invoiceNo ||
          createdSale?.invoiceNumber ||
          (createdSale?.id
            ? `INV-${createdSale.id.slice(-6)}`
            : `INV-${Date.now().toString().slice(-6)}`);

        const business = resolveRealBusinessInfo({
          sessionBusiness,
          sessionUser,
          branch: activeBranch,
          txBusiness: createdSale?.business,
          txBranch: createdSale?.branch,
          settings: invoiceSettings,
          isBangla,
        });

        const customer = {
          name: selectedParty?.name || defaultCustomerName,
          phone:
            selectedParty?.phone ||
            (phoneSearchQuery.trim() ? phoneSearchQuery : undefined),
          address: selectedParty?.address || undefined,
        };

        const invoiceItems: InvoiceItem[] = validItems.map((item, idx) => {
          const matchedProd = items.find((p: any) => p.id === item.itemId);
          const unitStr =
            matchedProd?.unit?.symbol ||
            matchedProd?.unit?.name ||
            (typeof matchedProd?.unit === "string" ? matchedProd.unit : "");
          return {
            id: item.itemId || item.id || idx,
            name: item.itemName,
            qty: item.quantity,
            price: item.unitPrice,
            unit: unitStr,
          };
        });

        const finalPaid = Number(
          createdSale?.paidAmount ?? createdSale?.paid ?? totalPaid,
        );
        const finalDue = Number(
          createdSale?.dueAmount ??
            createdSale?.due ??
            Math.max(0, effectiveTotal - finalPaid),
        );
        const statusStr: "PAID" | "DUE" | "PARTIAL" =
          finalDue <= 0 ? "PAID" : finalPaid > 0 ? "PARTIAL" : "DUE";

        const paidBn =
          finalPaid > 0 ? amountToWords(finalPaid, true) : undefined;
        const paidEn =
          finalPaid > 0 ? amountToWords(finalPaid, false) : undefined;
        const calculatedTax = parseFloat(totalTax.toFixed(2)) + vatVal;

        const invData: InvoiceData = {
          invoiceNumber: invNo,
          date: format(invoiceDate, "dd MMM yyyy"),
          status: statusStr,
          business,
          customer,
          items: invoiceItems,
          subtotal: rawSubtotal,
          discount: effectiveDiscount > 0 ? effectiveDiscount : undefined,
          tax: calculatedTax > 0 ? calculatedTax : undefined,
          additionalCharges:
            additionalChargeVal > 0 ? additionalChargeVal : undefined,
          paidAmount: finalPaid,
          dueAmount: finalDue,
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

        setCreatedInvoiceData(invData);
        setIsInvoiceModalOpen(true);
      },
    });
  };

  // Render Product Search Box (Row 1 on desktop/mid, top of cards on small devices)
  const renderProductSearchField = () => (
    <div className="relative space-y-2">
      <div className="flex items-center justify-between">
        <Label className="text-sm font-medium text-foreground">
          {isBangla ? "পণ্য খুঁজুন" : "Search Product"}
        </Label>
        <div
          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-[11px] font-medium shadow-2xs select-none"
          title={
            isBangla
              ? "ফিজিক্যাল বারকোড স্ক্যানার সক্রিয় আছে"
              : "Physical barcode scanner is active"
          }
        >
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <ScanBarcode className="h-3.5 w-3.5" />
          <span>{isBangla ? "বারকোড স্ক্যানার সক্রিয়" : "Scanner Ready"}</span>
        </div>
      </div>
      <div className="relative">
        <Input
          data-barcode-input="true"
          value={productSearchQuery}
          onChange={(e) => {
            setProductSearchQuery(e.target.value);
            setSelectedProductForBatch(null);
            setShowProductSuggestions(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && productSearchQuery.trim()) {
              e.preventDefault();
              const query = productSearchQuery.trim();
              setProductSearchQuery("");
              setShowProductSuggestions(false);
              handleBarcodeScan(query);
            }
          }}
          onFocus={() => setShowProductSuggestions(true)}
          onBlur={() => {
            setShowProductSuggestions(false);
            setSelectedProductForBatch(null);
          }}
          placeholder={
            isBangla
              ? "পণ্য সার্চ বা বারকোড স্ক্যান করুন"
              : "Search Or Scan Bar Code"
          }
          className="pr-9 h-11 bg-background/50 border-input focus-visible:ring-1 text-xs font-medium"
        />
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />

        {showProductSuggestions && (
          <div className="absolute z-50 left-0 top-full mt-1 w-full bg-card border border-border rounded-lg shadow-xl max-h-72 overflow-y-auto divide-y divide-border text-foreground">
            {!selectedProductForBatch ? (
              /* STEP 1: PRODUCT LIST */
              items?.length === 0 ? (
                <div className="p-3 text-center text-xs text-muted-foreground">
                  {isBangla ? "কোনো পণ্য পাওয়া যায়নি" : "No items found"}
                </div>
              ) : (
                items?.map((product: any) => (
                  <button
                    key={product.id}
                    type="button"
                    className="w-full text-left p-2.5 hover:bg-muted/80 transition-colors flex items-center justify-between gap-3 text-foreground cursor-pointer"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelectProduct(product);
                    }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-8 w-8 rounded overflow-hidden bg-muted flex items-center justify-center border border-border/80 shrink-0">
                        <FallbackImage
                          src={product.imageUrl}
                          alt={product.name}
                          className="h-8 w-8 object-cover rounded-none"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground truncate text-xs">
                          {product.name}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5 text-[10px] text-muted-foreground">
                          <span>SKU: {product.sku || "-"}</span>
                          <span>•</span>
                          <span>
                            Stock: {product.currentStock}{" "}
                            {product?.unit?.symbol ||
                              product?.unit?.name ||
                              (typeof product?.unit === "string"
                                ? product.unit
                                : "")}
                          </span>
                          {Number(
                            product.taxRate ??
                              product.taxPercent ??
                              product.tax ??
                              0,
                          ) > 0 && (
                            <>
                              <span>•</span>
                              <span className="text-amber-600 dark:text-amber-400 font-medium">
                                Tax:{" "}
                                {Number(
                                  product.taxRate ??
                                    product.taxPercent ??
                                    product.tax ??
                                    0,
                                )}
                                %
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0 flex items-center gap-2">
                      <div>
                        <p className="font-bold text-primary text-xs">
                          {formatCurrency(product.sellingPrice || 0)}
                        </p>
                      </div>
                    </div>
                  </button>
                ))
              )
            ) : (
              /* STEP 2: BATCH LIST FOR SELECTED PRODUCT */
              <div className="divide-y divide-border">
                {/* Header with back button */}
                <div className="p-2.5 bg-muted/40 flex items-center justify-between gap-2 text-xs border-b border-border">
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setSelectedProductForBatch(null);
                    }}
                    className="flex items-center gap-1 font-medium text-primary hover:underline hover:text-primary-hover cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>
                      {isBangla ? "পণ্য তালিকায় ফিরুন" : "Back to products"}
                    </span>
                  </button>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <div className="h-6 w-6 rounded overflow-hidden bg-muted flex items-center justify-center border border-border/80 shrink-0">
                      <FallbackImage
                        src={selectedProductForBatch.imageUrl}
                        alt={selectedProductForBatch.name}
                        className="h-6 w-6 object-cover rounded-none"
                      />
                    </div>
                    <span className="font-semibold text-foreground truncate max-w-[150px]">
                      {selectedProductForBatch.name}
                    </span>
                  </div>
                  <span className="text-[10px] text-muted-foreground font-bold font-mono">
                    {formatCurrency(selectedProductForBatch.sellingPrice || 0)}
                  </span>
                </div>

                {/* Batches list */}
                <div className="divide-y divide-border/60 max-h-56 overflow-y-auto">
                  {loadingBatches ? (
                    <div className="p-4 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin text-primary" />
                      <span>
                        {isBangla ? "ব্যাচ লোড হচ্ছে..." : "Loading batches..."}
                      </span>
                    </div>
                  ) : itemsBatches && itemsBatches.length > 0 ? (
                    itemsBatches.map((batch: any) => {
                      const bNo = batch?.batchNumber;
                      const stock = batch.quantity;
                      const price =
                        batch.sellingPrice ||
                        batch.unitPrice ||
                        selectedProductForBatch.sellingPrice ||
                        0;
                      const expiry = batch.expiryDate
                        ? format(new Date(batch.expiryDate), "dd MMM yyyy")
                        : null;
                      const bTax = Number(
                        batch?.taxRate ??
                          batch?.taxPercent ??
                          selectedProductForBatch?.taxRate ??
                          selectedProductForBatch?.taxPercent ??
                          selectedProductForBatch?.tax ??
                          0,
                      );

                      return (
                        <button
                          key={batch.id || bNo}
                          type="button"
                          className="w-full text-left p-2.5 hover:bg-muted/80 transition-colors flex items-center justify-between text-xs group cursor-pointer"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            handleSelectBatchAndAdd(
                              selectedProductForBatch,
                              batch,
                            );
                          }}
                        >
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-foreground font-mono truncate group-hover:text-primary transition-colors">
                                {bNo}
                              </span>
                              {batch.status && (
                                <span className="px-1.5 py-0.2 rounded text-[9px] bg-emerald-500/10 text-emerald-500 font-medium">
                                  {batch.status}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                              {stock !== undefined && (
                                <span>
                                  {isBangla ? "স্টক" : "Stock"}:{" "}
                                  <strong className="text-foreground">
                                    {stock}
                                  </strong>
                                </span>
                              )}
                              {expiry && (
                                <span>
                                  {isBangla ? "মেয়াদ" : "Exp"}: {expiry}
                                </span>
                              )}
                              {bTax > 0 && (
                                <span className="text-amber-600 dark:text-amber-400 font-medium">
                                  Tax: {bTax}%
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="font-bold text-primary text-xs block">
                              {formatCurrency(price)}
                            </span>
                            <span className="text-[10px] text-muted-foreground group-hover:text-primary font-medium">
                              {isBangla ? "যোগ করুন +" : "Select +"}
                            </span>
                          </div>
                        </button>
                      );
                    })
                  ) : (
                    <div className="p-3 text-center text-xs text-muted-foreground">
                      {isBangla
                        ? "কোনো ব্যাচ পাওয়া যায়নি"
                        : "No batches found"}
                    </div>
                  )}

                  {/* Option to add without specific batch */}
                  <button
                    type="button"
                    className="w-full text-left p-2 bg-muted/20 hover:bg-muted/60 transition-colors text-[11px] text-muted-foreground text-center font-medium cursor-pointer"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelectBatchAndAdd(selectedProductForBatch, null);
                    }}
                  >
                    {isBangla
                      ? "+ ব্যাচ ছাড়া যোগ করুন"
                      : "+ Add without specific batch"}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );

  // =========================================================================
  // REUSABLE POS UI HELPERS
  // =========================================================================

  // Top Search & Customer Phone Card (Matches Products Container Width)
  const renderTopSearchCard = () => (
    <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 items-end bg-card border border-border rounded-2xl p-3.5 sm:p-4 shadow-sm">
      {/* 1. Search Product (Search Or Scan Bar Code) */}
      <div>{renderProductSearchField()}</div>

      {/* 2. Customer Phone Number (Searches customer by phone) */}
      <div className="relative space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-sm font-medium text-foreground">
            {isBangla ? "ফোন নম্বর" : "Customer Phone"}
          </Label>
          {selectedParty?.name && (
            <span className="text-[11px] font-semibold text-primary truncate max-w-[160px]">
              {selectedParty.name}
            </span>
          )}
        </div>
        <div className="relative">
          <Input
            value={selectedParty ? selectedParty.phone || "" : phoneSearchQuery}
            onChange={(e) => {
              handlePhoneChange(e.target.value);
              setShowPartySuggestions(true);
            }}
            onFocus={() => setShowPartySuggestions(true)}
            onBlur={() => {
              setShowPartySuggestions(false);
            }}
            placeholder={isBangla ? "ফোন নম্বর..." : "Search phone..."}
            className="pr-9 h-11 bg-background/50 border-input text-xs font-mono focus-visible:ring-1"
          />
          <Phone className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />

          {showPartySuggestions && (
            <div className="absolute z-50 left-0 top-full mt-1 w-full bg-card border border-border rounded-xl shadow-xl max-h-60 overflow-y-auto divide-y divide-border text-foreground">
              {parties.length === 0 ? (
                <div className="p-3 text-center text-xs text-muted-foreground">
                  {isBangla ? "কোনো পার্টি পাওয়া যায়নি" : "No parties found"}
                </div>
              ) : (
                parties.map((party: any) => (
                  <button
                    key={party.id}
                    type="button"
                    className="w-full text-left p-2.5 hover:bg-muted/80 text-xs transition-colors flex justify-between items-center cursor-pointer"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelectParty(party);
                    }}
                  >
                    <span className="font-semibold text-foreground truncate max-w-[140px]">
                      {party.name}
                    </span>
                    {party.phone && (
                      <span className="text-[10px] text-muted-foreground font-mono">
                        {party.phone}
                      </span>
                    )}
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  // Category Filter Pills Row (Shared by Desktop & Mobile — Wrapped with More/Less toggle, no horizontal scroll)
  const renderCategoryPills = () => {
    const INITIAL_VISIBLE_COUNT = 5;
    const hasMoreCategories = itemCategories.length > INITIAL_VISIBLE_COUNT;
    const visibleCategories = showAllCategories
      ? itemCategories
      : itemCategories.slice(0, INITIAL_VISIBLE_COUNT);
    const hiddenCount = itemCategories.length - INITIAL_VISIBLE_COUNT;

    return (
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSelectedCategoryId("all")}
          className={cn(
            "px-4 py-1.5 rounded-full text-xs font-semibold transition-all shrink-0 whitespace-nowrap cursor-pointer border",
            selectedCategoryId === "all"
              ? "bg-primary text-primary-foreground border-primary shadow-xs"
              : "bg-card text-muted-foreground border-border hover:text-foreground hover:border-primary/40",
          )}
        >
          {isBangla ? "সব" : "All"}
        </button>

        {visibleCategories.map((cat: any) => {
          const isActive = selectedCategoryId === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategoryId(cat.id)}
              className={cn(
                "px-4 py-1.5 rounded-full text-xs font-semibold transition-all shrink-0 whitespace-nowrap cursor-pointer border",
                isActive
                  ? "bg-primary text-primary-foreground border-primary shadow-xs"
                  : "bg-card text-muted-foreground border-border hover:text-foreground hover:border-primary/40",
              )}
            >
              {isBangla ? cat.nameBn || cat.name : cat.name || cat.nameBn}
            </button>
          );
        })}

        {hasMoreCategories && (
          <button
            type="button"
            onClick={() => setShowAllCategories((prev) => !prev)}
            className="px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all shrink-0 whitespace-nowrap cursor-pointer border border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 inline-flex items-center gap-1"
          >
            <span>
              {showAllCategories
                ? isBangla
                  ? "কম দেখুন"
                  : "Less"
                : isBangla
                  ? `আরও (+${formatNumber(hiddenCount, true)})`
                  : `More (+${hiddenCount})`}
            </span>
            <ChevronDown
              className={cn(
                "h-3.5 w-3.5 transition-transform",
                showAllCategories && "rotate-180",
              )}
            />
          </button>
        )}
      </div>
    );
  };

  // Right-side Bill & Payment Panel (Used on Desktop Sidebar & Mobile Checkout Sheet)
  const renderBillPanel = (isSheet = false) => {
    const validCartItems = selectedItems.filter((i) => i.itemId);
    const activePayment = splitMode
      ? payments.find((p) => p.method === activeSplitMethod) || payments[0]
      : payments[0];

    const otherPaymentsTotal = activePayment
      ? payments
          .filter((pay) => pay.id !== activePayment.id)
          .reduce((sum, pay) => sum + (pay.amount || 0), 0)
      : 0;

    const maxAllowedForActive = Math.max(
      0,
      parseFloat((effectiveGrandTotal - otherPaymentsTotal).toFixed(2)),
    );

    const isDueSelected = !splitMode && isDueMode;

    const combinedDiscount = parseFloat(
      (totalDiscount + mobileDiscountAmount).toFixed(2),
    );
    const combinedTax = parseFloat((totalTax + vatVal).toFixed(2));
    const quickCashPresets = [500, 1000, 2000];

    const getHeldBillTotal = (record: HeldSaleRecord) => {
      const itemsSub = record.payload.items.reduce(
        (sum, it) => sum + Number(it.quantity || 0) * Number(it.unitPrice || 0),
        0,
      );
      const savedDiscount = Math.max(
        0,
        Math.min(itemsSub, Number(record.payload.discount) || 0),
      );
      return Math.max(
        0,
        itemsSub -
          savedDiscount +
          (Number(record.payload.tax) || 0) +
          (Number(record.payload.additionalCharges) || 0),
      );
    };

    const getHeldBillItemQty = (record: HeldSaleRecord) =>
      record.payload.items.reduce((sum, it) => sum + Number(it.quantity || 0), 0);

    const handleHoldCurrentBill = () => {
      if (validCartItems.length === 0) {
        toast.error(
          isBangla
            ? "হোল্ড করার জন্য অন্তত একটি পণ্য যোগ করুন"
            : "Add at least one item to hold a bill",
        );
        return;
      }

      const paymentList = payments.filter((p) => p.amount > 0);
      const safeDiscount = Math.max(
        0,
        Math.min(rawSubtotal, combinedDiscount),
      );
      const holdPayload: HeldSalePayload = {
        customerPhone: selectedParty?.phone || phoneSearchQuery || undefined,
        customerName: selectedParty?.name || defaultCustomerName,
        discount: safeDiscount,
        discountType: mobileDiscountType,
        discountValue: mobileDiscountValue,
        tax: combinedTax,
        vatConfig,
        additionalCharges: additionalChargeVal,
        notes: notes.trim() || undefined,
        items: validCartItems.map((item) => ({
          itemId: item.itemId,
          batchId: item.batchNo || "",
          itemName: item.itemName,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        })),
        paymentMethods: paymentList.map((p) => ({
          paymentId:
            p.accountId ||
            accounts.find((a: any) => a.type === p.method)?.id ||
            p.id,
          paymentType: p.method,
          amount: p.amount || 0,
        })),
      };

      addHeldBill({
        cashierName: sessionUser?.name || (isBangla ? "ক্যাশিয়ার" : "Cashier"),
        counterName: currentBranch?.name || undefined,
        payload: holdPayload,
      });

      setSelectedItems([]);
      setSelectedParty(null);
      setSelectedPartyId("");
      setPhoneSearchQuery("");
      setNotes("");
      setAdditionalCharge("0");
      setShowAdditionalChargeInput(false);
      setMobileDiscountType("fixed");
      setMobileDiscountValue("");
      setShowDiscountInput(false);
      setIsDueMode(false);
      setVatConfig({ type: "flat", value: 0 });
      setPayments([
        {
          id: "pay-initial",
          method: "cash",
          accountId: "",
          reference: "",
          transactionId: "",
          amount: 0,
          date: new Date(),
        },
      ]);
      setActiveBillTab("hold");
      toast.success(
        isBangla
          ? "বিলটি হোল্ডে সংরক্ষণ করা হয়েছে"
          : "Current bill placed on hold",
      );
    };

    const handleResumeHeldBill = (record: HeldSaleRecord) => {
      const { payload } = record;
      const restoredItems: BillingItemRow[] = payload.items.map((it, idx) => {
        const catalogMatch = items.find((p: any) => p.id === it.itemId);
        const maxQty =
          catalogMatch !== undefined
            ? Number(
                catalogMatch.currentStock ??
                  catalogMatch.stock ??
                  catalogMatch.quantity ??
                  it.quantity,
              )
            : undefined;
        const lineTotal = calculateRowTotal(it.quantity, it.unitPrice, 0);
        return {
          id: `resumed-${record.id}-${idx}-${Date.now()}`,
          itemId: it.itemId,
          itemName: it.itemName,
          batchNo: it.batchId || "",
          quantity: it.quantity,
          unitPrice: it.unitPrice,
          costPrice: catalogMatch?.costPrice || 0,
          maxQuantity: maxQty,
          taxRate: 0,
          taxAmount: 0,
          discountPercent: 0,
          discountFlat: 0,
          total: lineTotal,
          searchQuery: "",
          showSuggestions: false,
          imageUrl: catalogMatch?.imageUrl || "",
          appliedOffer: null,
          chargedQuantity: it.quantity,
          freeQuantity: 0,
          offerSavings: 0,
        };
      });

      setSelectedItems(restoredItems);
      setPhoneSearchQuery(payload.customerPhone || "");
      const matchedParty = parties.find(
        (p: any) =>
          (payload.customerPhone && p.phone === payload.customerPhone) ||
          p.name === payload.customerName,
      );
      if (matchedParty) {
        setSelectedParty(matchedParty);
        setSelectedPartyId(matchedParty.id);
      } else {
        setSelectedParty(null);
        setSelectedPartyId("");
      }

      setNotes(payload.notes || "");
      const restoredAdditional = Number(payload.additionalCharges || 0);
      setAdditionalCharge(String(restoredAdditional));
      setShowAdditionalChargeInput(restoredAdditional > 0);

      const restoredSub = restoredItems.reduce(
        (sum, it) => sum + it.quantity * it.unitPrice,
        0,
      );
      const savedDiscountNum = Number(payload.discount) || 0;
      const validDiscount =
        savedDiscountNum > 0 && savedDiscountNum < restoredSub
          ? savedDiscountNum
          : 0;

      if (
        payload.discountType === "percent" &&
        payload.discountValue &&
        parseFloat(payload.discountValue) > 0 &&
        parseFloat(payload.discountValue) < 100
      ) {
        setMobileDiscountType("percent");
        setMobileDiscountValue(payload.discountValue);
        setShowDiscountInput(true);
      } else {
        setMobileDiscountType("fixed");
        setMobileDiscountValue(validDiscount > 0 ? String(validDiscount) : "");
        setShowDiscountInput(validDiscount > 0);
      }

      if (payload.vatConfig) {
        setVatConfig(payload.vatConfig);
      } else if (Number(payload.tax) > 0) {
        setVatConfig({ type: "flat", value: Number(payload.tax) });
      } else {
        setVatConfig({ type: "flat", value: 0 });
      }

      setIsDueMode(false);
      if (payload.paymentMethods && payload.paymentMethods.length > 0) {
        setPayments(
          payload.paymentMethods.map((pm, idx) => ({
            id: `resumed-pay-${idx}-${Date.now()}`,
            method: pm.paymentType,
            accountId: pm.paymentId,
            reference: "",
            transactionId: "",
            amount: pm.amount,
            date: new Date(),
          })),
        );
      } else {
        setPayments([
          {
            id: "pay-initial",
            method: "cash",
            accountId: "",
            reference: "",
            transactionId: "",
            amount: 0,
            date: new Date(),
          },
        ]);
      }

      removeHeldBill(record.id);
      setActiveBillTab("current");
      toast.success(
        isBangla
          ? `${payload.notes || payload.customerName} চলতি বিলে খোলা হয়েছে`
          : `Opened "${payload.notes || payload.customerName}" in Current Bill`,
      );
    };

    const handleDeleteHeldBill = (id: string) => {
      removeHeldBill(id);
      toast.success(
        isBangla
          ? "হোল্ড বাতিল — আটকে রাখা স্টক ছেড়ে দেওয়া হলো"
          : "Hold cancelled — reserved stock released",
      );
    };

    return (
      <div
        className={cn(
          "flex flex-col bg-card text-foreground",
          !isSheet &&
            "rounded-2xl border border-border shadow-sm overflow-hidden",
        )}
      >
        {/* Top Bill Tabs (Current Bill & On Hold — Exact match to reference image) */}
        <div className="grid grid-cols-2 border-b border-border bg-card">
          <button
            type="button"
            onClick={() => setActiveBillTab("current")}
            className={cn(
              "py-3.5 px-3 text-center text-sm transition-colors flex items-center justify-center gap-1.5 cursor-pointer -mb-px",
              activeBillTab === "current"
                ? "font-bold text-foreground border-b-2 border-primary"
                : "font-medium text-foreground/65 hover:text-foreground",
            )}
          >
            <span>{isBangla ? "চলতি বিল" : "Current Bill"}</span>
            {totalCartQuantity > 0 && (
              <span className="text-xs font-bold text-primary">
                ({formatNumber(totalCartQuantity, isBangla)})
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveBillTab("hold")}
            className={cn(
              "py-3.5 px-3 text-center text-sm transition-colors flex items-center justify-center gap-1 cursor-pointer -mb-px",
              activeBillTab === "hold"
                ? "font-bold text-foreground border-b-2 border-primary"
                : "font-medium text-foreground/65 hover:text-foreground",
            )}
          >
            <span>
              {isBangla
                ? `হোল্ডে আছে (${formatNumber(heldBills.length, true)})`
                : `On Hold (${heldBills.length})`}
            </span>
          </button>
        </div>

        {activeBillTab === "hold" ? (
          /* ================================================================ */
          /* 2ND TAB: HELD BILLS VIEW (Exact match to uploaded screenshot)     */
          /* ================================================================ */
          <div className="p-4 space-y-3.5 bg-card">
            {/* Info Notice Banner */}
            <div className="rounded-xl bg-muted/50 dark:bg-muted/25 border border-border/60 p-3.5 text-xs font-medium text-foreground/80 leading-relaxed">
              {isBangla
                ? "হোল্ড করা বিলে স্টক কাটা হয় না, শুধু আটকে রাখা হয়। বিক্রি সম্পন্ন হলে স্টক কাটবে। দিনের শেষে খোলা বিলগুলো মনে করিয়ে দেওয়া হবে।"
                : "Held bills reserve stock without deducting inventory. Stock is deducted once the sale is completed. Open bills are reminded at the end of the day."}
            </div>

            {heldBills.length === 0 ? (
              <div className="w-full py-12 flex flex-col items-center justify-center text-center">
                <div className="h-10 w-10 rounded-full bg-muted/60 flex items-center justify-center text-muted-foreground mb-2">
                  <ShoppingBag className="h-5 w-5" />
                </div>
                <p className="text-xs font-semibold text-foreground">
                  {isBangla
                    ? "কোনো বিল হোল্ডে নেই"
                    : "No bills currently on hold"}
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {isBangla
                    ? "চলতি বিল থেকে হোল্ড বাটনে চাপ দিলে এখানে দেখাবে"
                    : "Tap Hold from Current Bill to save it here"}
                </p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[520px] overflow-y-auto pr-0.5">
                {heldBills.map((record) => {
                  const billTotal = getHeldBillTotal(record);
                  const totalQty = getHeldBillItemQty(record);
                  const title =
                    record.payload.notes || record.payload.customerName;
                  const itemsSummary = record.payload.items
                    .map(
                      (it) =>
                        `${it.itemName} ×${formatNumber(it.quantity, isBangla)}`,
                    )
                    .join(", ");

                  return (
                    <div
                      key={record.id}
                      className="rounded-2xl border border-border bg-card p-3.5 space-y-2.5 shadow-2xs hover:border-primary/40 transition-colors"
                    >
                      {/* Title + Amount Row */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <h4 className="text-sm font-bold text-foreground truncate">
                            {title}
                          </h4>
                          <p className="text-xs text-foreground/65 mt-0.5 truncate">
                            {isBangla
                              ? `বিল ${toLocalizedDigits(record.billNumber, true)} · ${formatNumber(totalQty, true)}টি পণ্য · ${toLocalizedDigits(record.heldAt, true)} · ${record.cashierName}`
                              : `Bill ${record.billNumber} · ${totalQty} items · ${record.heldAt} · ${record.cashierName}`}
                          </p>
                        </div>
                        <span className="text-base font-extrabold text-foreground font-mono shrink-0">
                          {formatCurrency(billTotal)}
                        </span>
                      </div>

                      {/* Compact Items Preview Line */}
                      <p className="text-xs font-medium text-foreground/80 truncate">
                        {itemsSummary}
                      </p>

                      {/* Action Row: Open & Sell + Delete Trash Icon */}
                      <div className="flex items-center gap-2 pt-1">
                        <Button
                          type="button"
                          onClick={() => handleResumeHeldBill(record)}
                          className="flex-1 h-10 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground text-xs sm:text-sm font-bold shadow-xs cursor-pointer"
                        >
                          {isBangla ? "খুলুন ও বিক্রি করুন" : "Open & Sell"}
                        </Button>
                        <button
                          type="button"
                          onClick={() => handleDeleteHeldBill(record.id)}
                          className="h-10 w-11 rounded-xl border border-rose-500/30 bg-card hover:bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                          title={isBangla ? "হোল্ড বাতিল করুন" : "Cancel Hold"}
                          aria-label={
                            isBangla ? "হোল্ড বাতিল করুন" : "Cancel Hold"
                          }
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Customer Quick Strip */}
            <button
              type="button"
              onClick={() => setIsMobileCustomerModalOpen(true)}
              className="w-full flex items-center gap-3 px-4 py-3.5 border-b border-border bg-card hover:bg-muted/25 transition-colors text-left cursor-pointer"
            >
              <div className="h-10 w-10 rounded-full border border-dashed border-border bg-muted/20 flex items-center justify-center text-muted-foreground shrink-0">
                {selectedParty ? (
                  <User className="h-4 w-4 text-primary" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-foreground truncate">
                  {selectedParty?.name || defaultCustomerName}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {selectedParty?.phone
                    ? selectedParty.phone
                    : isBangla
                      ? "ক্রেতা যোগ করুন"
                      : "Add customer"}
                </p>
              </div>
            </button>

            {/* Cart Items List */}
            <div
              className={cn(
                "divide-y divide-border/70 overflow-y-auto px-4 bg-card",
                isSheet ? "max-h-[32vh]" : "max-h-[280px]",
              )}
            >
              {validCartItems.length === 0 ? (
                <div className="w-full py-10 flex flex-col items-center justify-center text-center">
                  <div className="h-10 w-10 rounded-full bg-muted/60 flex items-center justify-center text-muted-foreground mb-2">
                    <ShoppingBag className="h-5 w-5" />
                  </div>
                  <p className="text-xs font-semibold text-foreground">
                    {isBangla ? "বিলে কোনো পণ্য নেই" : "No items in bill"}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    {isBangla
                      ? "পণ্য কার্ডে ট্যাপ করুন বা বারকোড স্ক্যান করুন"
                      : "Tap a product card or scan a barcode to add"}
                  </p>
                </div>
              ) : (
                validCartItems.map((item) => (
                  <div
                    key={item.id}
                    className="py-3.5 flex items-center justify-between gap-3 group"
                  >
                    {/* Left: Clickable product info (opens edit price/discount) */}
                    <button
                      type="button"
                      onClick={() => {
                        setEditingItemForPrice(item);
                        setTempNewPrice(String(item.unitPrice || ""));
                        setTempNewItemDiscount(String(item.discountFlat || ""));
                      }}
                      className="min-w-0 flex-1 text-left hover:opacity-80 transition-opacity cursor-pointer"
                    >
                      <p className="text-sm font-bold text-foreground truncate">
                        {item.itemName}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-xs text-muted-foreground">
                        <span>
                          {formatCurrency(item.unitPrice)} ×{" "}
                          {formatNumber(item.quantity, isBangla)}
                        </span>
                        {item.discountFlat > 0 && (
                          <span className="text-amber-600 dark:text-amber-400 font-medium">
                            (-{formatCurrency(item.discountFlat)})
                          </span>
                        )}
                        {item.batchNo && (
                          <span className="px-1 py-0.2 rounded bg-muted text-[9px] font-mono">
                            {item.batchNo}
                          </span>
                        )}
                      </div>
                      {item.appliedOffer && (
                        <div className="flex items-center gap-1 mt-1">
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-600 dark:text-purple-400 text-[9px] font-semibold">
                            <Sparkles className="h-2.5 w-2.5" />
                            {item.appliedOffer.title}
                          </span>
                        </div>
                      )}
                    </button>

                    {/* Center: Pill Stepper */}
                    <div className="flex items-center h-9 rounded-xl border border-border bg-card shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          if (item.quantity <= 1) {
                            removeItemRow(item.id);
                          } else {
                            handleQuantityChange(
                              item.id,
                              String(item.quantity - 1),
                            );
                          }
                        }}
                        className="h-full px-2.5 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-[26px] text-center text-xs font-bold text-foreground select-none">
                        {formatNumber(item.quantity, isBangla)}
                      </span>
                      <button
                        type="button"
                        disabled={
                          item.maxQuantity !== undefined &&
                          item.quantity >= item.maxQuantity
                        }
                        onClick={() =>
                          handleQuantityChange(
                            item.id,
                            String(item.quantity + 1),
                          )
                        }
                        className="h-full px-2.5 text-muted-foreground hover:text-foreground disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {/* Right: Line Total */}
                    <div className="text-right shrink-0 min-w-[68px]">
                      <span className="text-sm font-bold text-foreground font-mono">
                        {formatCurrency(item.total)}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Helper Hint */}
            {validCartItems.length > 0 && (
              <div className="px-4 py-2.5 border-t border-border/60 bg-card text-xs font-medium text-foreground/65">
                {isBangla
                  ? "লাইনে ট্যাপ করে দাম বা পণ্যের ছাড় বদলান"
                  : "Tap a line item to edit price or discount"}
              </div>
            )}

            {/* Shaded Bill Summary Section (Only shown when cart has items) */}
            {validCartItems.length > 0 && (
              <div className="px-4 py-3.5 border-t border-b border-border space-y-2.5 text-sm bg-muted/45 dark:bg-muted/20">
                {/* Subtotal */}
                <div className="flex items-center justify-between">
                  <span className="font-medium text-foreground/80">
                    {isBangla
                      ? `মোট (${formatNumber(totalCartQuantity, true)}টি পণ্য)`
                      : `Subtotal (${totalCartQuantity} items)`}
                  </span>
                  <span className="font-semibold text-foreground font-mono">
                    {formatCurrency(rawSubtotal)}
                  </span>
                </div>

                {/* Discount Row */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-foreground/80">
                      {isBangla ? "ছাড়" : "Discount"}
                    </span>
                    <div className="flex items-center gap-2">
                      {combinedDiscount > 0 && (
                        <span className="font-semibold text-amber-600 dark:text-amber-400 font-mono">
                          -{formatCurrency(combinedDiscount)}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowDiscountInput((prev) => !prev)}
                        className="text-sm font-semibold text-primary hover:underline cursor-pointer"
                      >
                        {showDiscountInput
                          ? isBangla
                            ? "বন্ধ করুন"
                            : "Close"
                          : isBangla
                            ? "+ ছাড় দিন"
                            : "+ Add Discount"}
                      </button>
                    </div>
                  </div>

                  {showDiscountInput && (
                    <div className="grid grid-cols-2 gap-2 pt-0.5">
                      <Select
                        value={mobileDiscountType}
                        onValueChange={(val: "fixed" | "percent") =>
                          setMobileDiscountType(val)
                        }
                      >
                        <SelectTrigger className="h-8 text-xs bg-card border-input">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="fixed">
                            {isBangla ? "নির্দিষ্ট (৳)" : "Fixed (৳)"}
                          </SelectItem>
                          <SelectItem value="percent">
                            {isBangla ? "শতকরা (%)" : "Percent (%)"}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                      <Input
                        type="number"
                        min="0"
                        value={mobileDiscountValue}
                        onChange={(e) => {
                          if (parseFloat(e.target.value) < 0) return;
                          setMobileDiscountValue(e.target.value);
                        }}
                        placeholder={isBangla ? "পরিমাণ" : "Amount"}
                        className="h-8 text-xs bg-card border-input"
                      />
                    </div>
                  )}
                </div>

                {/* Offer Savings (if active) */}
                {totalOfferSavings > 0 && (
                  <div className="flex items-center justify-between text-purple-600 dark:text-purple-400 font-medium">
                    <span className="flex items-center gap-1">
                      <Sparkles className="h-3.5 w-3.5" />
                      {isBangla ? "অফার সাশ্রয়" : "Offer Savings"}
                    </span>
                    <span className="font-mono">
                      -{formatCurrency(totalOfferSavings)}
                    </span>
                  </div>
                )}

                {/* VAT / Tax Row */}
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setTempVatType(vatConfig.type);
                      setTempVatValue(String(vatConfig.value || 0));
                      setIsEditVatOpen(true);
                    }}
                    className="font-medium text-foreground/80 hover:text-primary transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <span>
                      {isBangla ? "ভ্যাট / ট্যাক্স" : "VAT / Tax"}
                      {vatConfig.type === "percent" && vatConfig.value > 0
                        ? ` ${formatNumber(vatConfig.value, isBangla)}%`
                        : ""}
                    </span>
                    <Percent className="h-3 w-3 text-primary/70" />
                  </button>
                  <span className="font-semibold text-foreground font-mono">
                    +{formatCurrency(combinedTax)}
                  </span>
                </div>

                {/* Additional Charge Row */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() =>
                        setShowAdditionalChargeInput((prev) => !prev)
                      }
                      className="text-sm font-semibold text-primary hover:underline cursor-pointer"
                    >
                      {isBangla ? "+ অতিরিক্ত চার্জ" : "+ Additional Charge"}
                    </button>
                    {additionalChargeVal > 0 && (
                      <span className="font-semibold text-foreground font-mono">
                        +{formatCurrency(additionalChargeVal)}
                      </span>
                    )}
                  </div>
                  {showAdditionalChargeInput && (
                    <div className="relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-semibold">
                        ৳
                      </span>
                      <Input
                        type="number"
                        min="0"
                        value={additionalCharge}
                        onChange={(e) => {
                          if (parseFloat(e.target.value) < 0) return;
                          setAdditionalCharge(e.target.value);
                        }}
                        placeholder={
                          isBangla
                            ? "ডেলিভারি / শিপিং চার্জ"
                            : "Delivery / Shipping charge"
                        }
                        className="pl-7 h-8 text-xs bg-card border-input"
                      />
                    </div>
                  )}
                </div>

                {/* Rounding (Disabled Text — feature not in our page) */}
                <div
                  className="flex items-center justify-between font-medium text-foreground/60 select-none cursor-not-allowed"
                  title={
                    isBangla
                      ? "রাউন্ডিং ফিচারটি বর্তমানে উপলব্ধ নয়"
                      : "Rounding is currently disabled"
                  }
                >
                  <span>{isBangla ? "রাউন্ডিং" : "Rounding"}</span>
                  <span className="font-mono">+{formatCurrency(0)}</span>
                </div>

                {/* Grand Total with Dashed Top Border (Exact match to reference image) */}
                <div className="flex items-center justify-between pt-3 mt-1 border-t border-dashed border-border">
                  <span className="text-base font-bold text-foreground">
                    {isBangla ? "সর্বমোট" : "Grand Total"}
                  </span>
                  <span className="text-2xl font-extrabold text-foreground font-mono">
                    {formatCurrency(effectiveGrandTotal)}
                  </span>
                </div>
              </div>
            )}

            {/* Payment Methods & Footer Section */}
            <div
              className={cn(
                "px-4 py-4 space-y-3.5 bg-card",
                validCartItems.length === 0 && "border-t border-border",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-foreground/80">
                  {isBangla ? "পেমেন্ট মাধ্যম" : "Payment Method"}
                </span>
                <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg border border-border bg-muted/60 dark:bg-muted/30">
                  <Label
                    htmlFor={isSheet ? "split-mode-sheet" : "split-mode-pos"}
                    className="text-xs font-semibold text-foreground cursor-pointer select-none"
                  >
                    {isBangla ? "একাধিক" : "Split"}
                  </Label>
                  <Switch
                    id={isSheet ? "split-mode-sheet" : "split-mode-pos"}
                    checked={splitMode}
                    onCheckedChange={toggleSplitMode}
                    className="cursor-pointer data-[state=unchecked]:bg-slate-300 dark:data-[state=unchecked]:bg-slate-700 data-[state=checked]:bg-primary border border-slate-400/50 dark:border-slate-600"
                  />
                </div>
              </div>

              {/* Payment Method Pills (Show all by default) */}
              <div className="grid grid-cols-4 gap-2">
                {METHODS.map((m) => {
                  const active = splitMode
                    ? activeSplitMethod === m.id
                    : !isDueSelected && activePayment?.method === m.id;
                  const shortLabel =
                    m.id === "cash"
                      ? isBangla
                        ? "ক্যাশ"
                        : "Cash"
                      : m.id === "bank"
                        ? isBangla
                          ? "কার্ড"
                          : "Card/Bank"
                        : isBangla
                          ? "মোবাইল"
                          : "Mobile";
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setPaymentWarning(null);
                        setIsDueMode(false);
                        const firstMatch = accounts.find(
                          (a: any) => a.type === m.id,
                        );
                        if (splitMode) {
                          setActiveSplitMethod(m.id);
                          const splitRow = payments.find(
                            (p) => p.method === m.id,
                          );
                          if (splitRow && !splitRow.accountId && firstMatch) {
                            handlePaymentFieldChange(
                              splitRow.id,
                              "accountId",
                              firstMatch.id,
                            );
                          }
                        } else if (activePayment) {
                          handlePaymentFieldChange(
                            activePayment.id,
                            "method",
                            m.id,
                          );
                          handlePaymentFieldChange(
                            activePayment.id,
                            "accountId",
                            firstMatch?.id || "",
                          );
                          if (
                            (activePayment.amount || 0) === 0 &&
                            effectiveGrandTotal > 0
                          ) {
                            handlePaymentFieldChange(
                              activePayment.id,
                              "amount",
                              effectiveGrandTotal,
                            );
                          }
                        }
                      }}
                      className={cn(
                        "py-2.5 px-2 rounded-xl border text-xs font-semibold transition-all text-center cursor-pointer truncate",
                        active
                          ? "border-primary bg-primary/10 text-primary font-bold"
                          : "border-border bg-card text-foreground/80 hover:text-foreground hover:border-primary/40",
                      )}
                    >
                      {shortLabel}
                    </button>
                  );
                })}

                {/* Due Quick Pill */}
                <button
                  type="button"
                  onClick={() => {
                    setPaymentWarning(null);
                    setIsDueMode(true);
                    if (splitMode) {
                      setSplitMode(false);
                    }
                    setPayments([
                      {
                        id: payments[0]?.id || "pay-initial",
                        method: "cash",
                        accountId: "",
                        reference: "",
                        transactionId: "",
                        amount: 0,
                        date: new Date(),
                      },
                    ]);
                  }}
                  className={cn(
                    "py-2.5 px-2 rounded-xl border text-xs font-semibold transition-all text-center cursor-pointer truncate",
                    isDueSelected
                      ? "border-rose-500 bg-rose-500/10 text-rose-600 dark:text-rose-400 font-bold"
                      : "border-border bg-card text-foreground/80 hover:text-foreground hover:border-rose-500/40",
                  )}
                >
                  {isBangla ? "বাকি" : "Due"}
                </button>
              </div>

              {/* Account & TXN Fields for Bank / Mobile Banking (or Add Payment Method CTA if none active) */}
              {activePayment &&
                activePayment.method !== "cash" &&
                (() => {
                  const matchingAccounts = accounts.filter(
                    (a: any) => a.type === activePayment.method,
                  );
                  if (matchingAccounts.length === 0) {
                    const isBank = activePayment.method === "bank";
                    return (
                      <div className="w-full rounded-xl border border-dashed border-border bg-muted/40 p-3 flex flex-col items-center justify-center text-center gap-2">
                        <p className="text-xs text-muted-foreground">
                          {isBank
                            ? isBangla
                              ? "কোনো ব্যাংক অ্যাকাউন্ট পাওয়া যায়নি"
                              : "No bank account found"
                            : isBangla
                              ? "কোনো মোবাইল ব্যাংকিং অ্যাকাউন্ট পাওয়া যায়নি"
                              : "No mobile banking account found"}
                        </p>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => router.push("/finance/banks")}
                          className="h-8 px-3 rounded-lg border-primary/50 bg-primary/5 hover:bg-primary/10 text-primary text-xs font-semibold cursor-pointer gap-1.5"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>
                            {isBank
                              ? isBangla
                                ? "ব্যাংক যোগ করুন"
                                : "Add Bank"
                              : isBangla
                                ? "মোবাইল ব্যাংকিং যোগ করুন"
                                : "Add Mobile Banking"}
                          </span>
                        </Button>
                      </div>
                    );
                  }

                  const selectedAccountId = matchingAccounts.some(
                    (a: any) => a.id === activePayment.accountId,
                  )
                    ? activePayment.accountId
                    : matchingAccounts[0]?.id || "";

                  return (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <Select
                        value={selectedAccountId}
                        onValueChange={(val) =>
                          handlePaymentFieldChange(
                            activePayment.id,
                            "accountId",
                            val,
                          )
                        }
                      >
                        <SelectTrigger className="h-9 text-xs bg-background border-input rounded-xl">
                          <SelectValue
                            placeholder={
                              isBangla ? "অ্যাকাউন্ট নির্বাচন" : "Select Account"
                            }
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {matchingAccounts.map((acc: any) => (
                            <SelectItem key={acc.id} value={acc.id}>
                              {acc.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      <Input
                        value={activePayment.transactionId || ""}
                        onChange={(e) =>
                          handlePaymentFieldChange(
                            activePayment.id,
                            "transactionId",
                            e.target.value,
                          )
                        }
                        placeholder={
                          isBangla ? "ট্রানজেকশন আইডি" : "TXN ID (optional)"
                        }
                        className="h-9 text-xs bg-background border-input rounded-xl"
                      />
                    </div>
                  );
                })()}

              {/* Received Row (Exact match: পেলাম | ঠিক টাকা | ৳১,০০০ | ৳২,০০০) */}
              {activePayment && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-foreground/80 mr-0.5">
                      {isBangla ? "পেলাম" : "Received"}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handlePaymentFieldChange(
                          activePayment.id,
                          "amount",
                          maxAllowedForActive,
                        )
                      }
                      disabled={maxAllowedForActive <= 0}
                      className={cn(
                        "px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed",
                        activePayment.amount === maxAllowedForActive &&
                          maxAllowedForActive > 0
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-card border-border text-foreground hover:border-primary/50",
                      )}
                    >
                      {isBangla ? "ঠিক টাকা" : "Exact"}
                    </button>
                    {quickCashPresets.map((preset) => {
                      const isDisabled = preset > maxAllowedForActive;
                      const isSelected = activePayment.amount === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          disabled={isDisabled}
                          onClick={() =>
                            handlePaymentFieldChange(
                              activePayment.id,
                              "amount",
                              preset,
                            )
                          }
                          className={cn(
                            "px-3 py-1.5 rounded-xl border text-xs font-semibold font-mono transition-all cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed",
                            isSelected
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-card border-border text-foreground hover:border-primary/50",
                          )}
                        >
                          {formatCurrency(preset)}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center bg-background/60 rounded-xl border border-input px-3 h-10 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/30">
                    <span className="text-muted-foreground text-xs font-bold mr-1.5">
                      ৳
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={maxAllowedForActive}
                      step="any"
                      value={activePayment.amount || ""}
                      onKeyDown={(e) => {
                        if (e.key === "-" || e.key === "e" || e.key === "E") {
                          e.preventDefault();
                        }
                      }}
                      onChange={(e) => {
                        const raw = e.target.value;
                        if (raw.includes("-")) {
                          setPaymentWarning(
                            isBangla
                              ? "পরিশোধের পরিমাণ ঋণাত্মক হতে পারে না"
                              : "Paid amount cannot be negative",
                          );
                          return;
                        }
                        handlePaymentFieldChange(
                          activePayment.id,
                          "amount",
                          Math.max(0, parseFloat(raw) || 0),
                        );
                      }}
                      placeholder={isBangla ? "পরিশোধিত পরিমাণ" : "Paid amount"}
                      className="bg-transparent text-foreground text-sm font-mono font-bold outline-none w-full"
                    />
                  </div>
                </div>
              )}

              {currentWarning && (
                <div className="flex items-center gap-1.5 text-[11px] text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1.5 rounded-lg">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{currentWarning}</span>
                </div>
              )}

              {/* Paid / Due / Change Row (Right-aligned emphasis like reference image) */}
              <div className="flex items-center justify-between text-xs pt-0.5">
                <span className="font-medium text-foreground/80">
                  {isBangla ? "পরিশোধিত" : "Paid"}:{" "}
                  <strong className="text-foreground font-mono">
                    {formatCurrency(totalPaid)}
                  </strong>
                </span>
                {effectiveDue > 0 ? (
                  <span className="text-rose-600 dark:text-rose-400 font-bold font-mono text-sm">
                    {isBangla ? "বাকি" : "Due"} {formatCurrency(effectiveDue)}
                  </span>
                ) : (
                  <span className="text-foreground font-bold font-mono text-sm">
                    {changeReturned > 0
                      ? `${isBangla ? "ফেরত" : "Change"} ${formatCurrency(changeReturned)}`
                      : isBangla
                        ? "পরিশোধিত"
                        : "Paid"}
                  </span>
                )}
              </div>

              {/* Disabled SMS Receipt Option (Exact match to reference image — disabled per requirement) */}
              <div className="flex items-center justify-between pt-0.5">
                <label className="flex items-center gap-2 text-xs text-muted-foreground/50 cursor-not-allowed select-none">
                  <input
                    type="checkbox"
                    disabled
                    className="h-4 w-4 rounded border-border accent-primary cursor-not-allowed"
                  />
                  <span>
                    {isBangla
                      ? "ক্রেতাকে SMS রসিদ পাঠান"
                      : "Send SMS receipt to customer"}
                  </span>
                </label>

                <button
                  type="button"
                  onClick={() => setShowNotesInput((prev) => !prev)}
                  className="text-[11px] font-medium text-muted-foreground hover:text-foreground flex items-center gap-1 cursor-pointer"
                >
                  <StickyNote className="h-3 w-3" />
                  <span>{isBangla ? "নোট" : "Note"}</span>
                </button>
              </div>

              {showNotesInput && (
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={
                    isBangla
                      ? "নোট বা মন্তব্য লিখুন..."
                      : "Enter note or remarks..."
                  }
                  rows={2}
                  className="text-xs bg-background border-input resize-none"
                />
              )}

              {/* Action Buttons (Exact proportion to reference: small Hold + wide Primary CTA with total) */}
              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleHoldCurrentBill}
                  disabled={validCartItems.length === 0}
                  className="h-12 px-5 rounded-xl border border-border bg-card hover:bg-muted/60 text-sm font-semibold text-foreground disabled:text-muted-foreground/45 disabled:cursor-not-allowed transition-colors shrink-0 whitespace-nowrap cursor-pointer"
                >
                  {isBangla ? "হোল্ড" : "Hold"}
                </button>
                <Button
                  type="button"
                  onClick={handleSubmit}
                  disabled={
                    isPending ||
                    isPaidAmountExceeded ||
                    validCartItems.length === 0
                  }
                  className="flex-1 h-12 text-sm rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground font-bold shadow-sm cursor-pointer"
                >
                  {isPending ? (
                    <span className="flex items-center justify-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {isBangla ? "সংরক্ষণ হচ্ছে..." : "Saving..."}
                    </span>
                  ) : (
                    <span>
                      {isBangla
                        ? `বিক্রি সম্পন্ন · ${formatCurrency(effectiveGrandTotal)}`
                        : `Complete Sale · ${formatCurrency(effectiveGrandTotal)}`}
                    </span>
                  )}
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4 sm:space-y-5 pb-28 md:pb-8">
      {/* <PageHeader
        title={isBangla ? "নতুন বিক্রি" : "New Sale"}
        subtitle={
          isBangla
            ? "দ্রুত পণ্য নির্বাচন করে বিল ও পেমেন্ট সম্পন্ন করুন"
            : "Quickly select products and complete billing & payment"
        }
        showBack
        fallbackHref="/sales"
        actions={
          <button
            type="button"
            onClick={() =>
              toast.success(
                isBangla
                  ? "বারকোড স্ক্যানার সক্রিয় আছে। যে কোনো সময় স্ক্যান করুন।"
                  : "Barcode scanner is active. Scan anytime.",
              )
            }
            className="md:hidden h-9 w-9 rounded-xl border border-border bg-card flex items-center justify-center text-primary shadow-2xs cursor-pointer"
            title={
              isBangla ? "বারকোড স্ক্যানার সক্রিয়" : "Barcode Scanner Ready"
            }
          >
            <ScanBarcode className="h-4 w-4" />
          </button>
        }
      /> */}

      {/* ===================================================================== */}
      {/* DESKTOP & TABLET POS LAYOUT (md and up) — EXACT IMAGE 1 DESIGN        */}
      {/* ===================================================================== */}
      <div className="hidden md:flex items-start gap-5 w-full">
        {/* Left: Top Search Card + Category Filter Pills + Product Cards Grid */}
        <div className="flex-1 min-w-0 space-y-4">
          {renderTopSearchCard()}
          {renderCategoryPills()}

          {isLoadingItems ? (
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3">
              {Array.from({ length: 10 }).map((_, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-border bg-card overflow-hidden animate-pulse"
                >
                  <div className="h-28 bg-muted/50 border-b border-border/50" />
                  <div className="p-3 space-y-2">
                    <div className="h-3.5 bg-muted/60 rounded w-3/4" />
                    <div className="h-3 bg-muted/40 rounded w-1/2" />
                    <div className="flex justify-between pt-1">
                      <div className="h-4 bg-muted/60 rounded w-14" />
                      <div className="h-4 bg-muted/40 rounded-full w-14" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="w-full rounded-2xl border border-border bg-card py-16 px-6 flex flex-col items-center justify-center text-center">
              <div className="h-12 w-12 rounded-full bg-muted/60 flex items-center justify-center text-muted-foreground mb-3">
                <Package className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-foreground">
                {isBangla ? "কোনো পণ্য পাওয়া যায়নি" : "No products found"}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {isBangla
                  ? "অন্য ক্যাটাগরি নির্বাচন করুন বা উপরের সার্চ বক্সে পণ্যের নাম লিখুন।"
                  : "Try selecting another category or searching by product name above."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3">
              {items.map((prod: any) => {
                const cartQty = getProductCartQty(prod.id);
                const price = prod.sellingPrice ?? prod.unitPrice ?? 0;
                const stock = Number(
                  prod.currentStock ?? prod.stock ?? prod.quantity ?? 0,
                );
                const isOutOfStock = stock <= 0;
                const isLowStock = stock > 0 && stock <= 10;
                const unitLabel =
                  prod?.unit?.symbol ||
                  prod?.unit?.name ||
                  (typeof prod?.unit === "string" ? prod.unit : "");
                const imgSrc =
                  prod?.imageUrl || prod.image || prod.thumbnail || null;

                return (
                  <div
                    key={prod.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleSelectProduct(prod)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleSelectProduct(prod);
                      }
                    }}
                    className={cn(
                      "group rounded-2xl border bg-card overflow-hidden transition-all cursor-pointer flex flex-col text-left select-none shadow-2xs",
                      cartQty > 0
                        ? "border-primary ring-1 ring-primary/30 shadow-sm"
                        : "border-border hover:border-primary/50 hover:shadow-sm",
                      isOutOfStock && "opacity-75",
                    )}
                  >
                    {/* Top Product Image Area */}
                    <div
                      className={cn(
                        "relative h-28 w-full flex items-center justify-center overflow-hidden border-b border-border/60",
                        getMonogramTint(prod.id || prod.name),
                      )}
                    >
                      <span className="text-3xl font-extrabold select-none">
                        {getProductMonogram(
                          isBangla ? prod.nameBn || prod.name : prod.name,
                        )}
                      </span>
                      {imgSrc && (
                        <img
                          src={imgSrc}
                          alt={prod.name}
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }}
                          className="absolute inset-0 h-full w-full object-cover rounded-none group-hover:scale-105 transition-transform duration-200"
                        />
                      )}

                      {/* Active Cart Quantity Badge */}
                      {cartQty > 0 && (
                        <span className="absolute top-2 right-2 h-6 min-w-6 px-1.5 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center shadow-md">
                          {formatNumber(cartQty, isBangla)}
                        </span>
                      )}
                    </div>

                    {/* Card Content */}
                    <div className="p-3 flex-1 flex flex-col justify-between gap-2 bg-card">
                      <div className="min-w-0">
                        <h3 className="font-bold text-[13px] text-foreground truncate">
                          {prod.name}
                        </h3>
                        <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                          {unitLabel}
                          {prod.sku ? ` · ${prod.sku}` : ""}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-1.5 pt-1">
                        <span className="font-extrabold text-sm text-foreground font-mono">
                          {formatCurrency(price)}
                        </span>
                        <span
                          className={cn(
                            "px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 whitespace-nowrap",
                            isOutOfStock
                              ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20"
                              : isLowStock
                                ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                                : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
                          )}
                        >
                          {isOutOfStock
                            ? isBangla
                              ? "স্টক নেই"
                              : "Out"
                            : isLowStock
                              ? isBangla
                                ? `বাকি ${formatNumber(stock, true)}`
                                : `Low ${stock}`
                              : isBangla
                                ? `স্টক ${formatNumber(stock, true)}`
                                : `Stock ${stock}`}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Sticky Bill & Payment Panel (Exact Reference Card Design) */}
        <div className="w-[360px] lg:w-[400px] xl:w-[430px] shrink-0 sticky top-6">
          {renderBillPanel(false)}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* MOBILE POS LAYOUT (< md) — IMAGE 2 DESIGN                             */}
      {/* ===================================================================== */}
      <div className="md:hidden space-y-3.5">
        {/* Top Search & Customer Phone Card */}
        {renderTopSearchCard()}

        {/* Category Pills */}
        {renderCategoryPills()}

        {/* Vertical Product Rows */}
        {isLoadingItems ? (
          <div className="space-y-2.5">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-border bg-card p-3 flex items-center gap-3 animate-pulse"
              >
                <div className="h-12 w-12 rounded-xl bg-muted/60 shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 bg-muted/60 rounded w-2/3" />
                  <div className="h-3 bg-muted/40 rounded w-1/3" />
                </div>
                <div className="h-9 w-12 rounded-xl bg-muted/50 shrink-0" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="w-full rounded-2xl border border-border bg-card py-12 px-4 flex flex-col items-center justify-center text-center">
            <Package className="h-8 w-8 text-muted-foreground/50 mb-2" />
            <p className="text-sm font-semibold text-foreground">
              {isBangla ? "কোনো পণ্য পাওয়া যায়নি" : "No products found"}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {isBangla
                ? "অন্য ক্যাটাগরি বা সার্চ চেষ্টা করুন"
                : "Try another category or search term"}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {items.map((prod: any) => {
              const cartQty = getProductCartQty(prod.id);
              const price = prod.sellingPrice ?? prod.unitPrice ?? 0;
              const stock = Number(
                prod.currentStock ?? prod.stock ?? prod.quantity ?? 0,
              );
              const unitLabel =
                prod?.unit?.symbol ||
                prod?.unit?.name ||
                (typeof prod?.unit === "string" ? prod.unit : "");

              return (
                <div
                  key={prod.id}
                  className={cn(
                    "rounded-2xl border bg-card p-3 flex items-center gap-3 transition-all shadow-2xs",
                    cartQty > 0
                      ? "border-primary/60 ring-1 ring-primary/20"
                      : "border-border",
                  )}
                >
                  {/* Square Product Image */}
                  <div
                    className={cn(
                      "relative h-12 w-12 rounded-xl flex items-center justify-center shrink-0 overflow-hidden border border-border/60",
                      getMonogramTint(prod.id || prod.name),
                    )}
                  >
                    <span className="text-lg font-extrabold select-none">
                      {getProductMonogram(
                        isBangla ? prod.nameBn || prod.name : prod.name,
                      )}
                    </span>
                    {(prod.imageUrl || prod.image || prod.thumbnail) && (
                      <img
                        src={prod.imageUrl || prod.image || prod.thumbnail}
                        alt={prod.name}
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                        className="absolute inset-0 h-12 w-12 object-cover rounded-xl"
                      />
                    )}
                  </div>

                  {/* Product Info */}
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-sm text-foreground truncate">
                      {prod.name}
                    </h4>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
                      <span>{unitLabel}</span>
                      <span>·</span>
                      <span className="font-bold text-foreground font-mono">
                        {formatCurrency(price)}
                      </span>
                      {stock <= 0 && (
                        <span className="text-[10px] font-semibold text-rose-500">
                          · {isBangla ? "স্টক নেই" : "Out"}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Right Control: Solid Primary Pill Stepper (in cart) OR Outline + Button */}
                  {cartQty > 0 ? (
                    <div className="h-9 px-1.5 rounded-xl bg-primary text-primary-foreground flex items-center gap-1.5 shrink-0 shadow-xs">
                      <button
                        type="button"
                        onClick={() => handleDecrementCatalogProduct(prod.id)}
                        className="h-7 w-7 rounded-lg hover:bg-white/15 flex items-center justify-center cursor-pointer"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-[20px] text-center text-xs font-bold select-none">
                        {formatNumber(cartQty, isBangla)}
                      </span>
                      <button
                        type="button"
                        disabled={cartQty >= stock}
                        onClick={() => handleSelectProduct(prod)}
                        className="h-7 w-7 rounded-lg hover:bg-white/15 disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSelectProduct(prod)}
                      className="h-9 w-11 rounded-xl border border-border bg-background hover:bg-muted hover:border-primary/50 text-foreground flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                      aria-label="Add product"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Disabled Voice Button (Not in our page — disabled per requirement) */}
        <div className="fixed bottom-20 right-4 z-30 flex flex-col items-center gap-0.5 opacity-45 pointer-events-none select-none">
          <button
            type="button"
            disabled
            className="h-11 w-11 rounded-full bg-muted border border-border text-muted-foreground flex items-center justify-center shadow-md cursor-not-allowed"
            aria-label={isBangla ? "ভয়েস (নিষ্ক্রিয়)" : "Voice (disabled)"}
          >
            <Mic className="h-5 w-5" />
          </button>
          <span className="text-[10px] font-medium text-muted-foreground bg-card/90 px-1.5 rounded">
            {isBangla ? "বলুন" : "Voice"}
          </span>
        </div>

        {/* Fixed Sticky Bottom Checkout Bar (Matching Image 2) */}
        <div className="fixed bottom-3 left-3 right-3 z-40">
          <button
            type="button"
            onClick={() => setIsMobileBillSheetOpen(true)}
            className="w-full rounded-2xl bg-primary hover:bg-primary-hover text-primary-foreground px-4 py-3 shadow-xl flex items-center justify-between gap-3 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="h-9 min-w-9 px-2 rounded-full bg-white/20 text-white font-extrabold text-sm flex items-center justify-center shrink-0">
                {formatNumber(totalCartQuantity, isBangla)}
              </span>
              <div className="text-left min-w-0">
                <p className="text-[11px] text-white/80 leading-tight">
                  {isBangla
                    ? `${formatNumber(totalCartQuantity, true)}টি পণ্য`
                    : `${totalCartQuantity} items`}
                </p>
                <p className="text-base font-extrabold text-white font-mono leading-tight">
                  {formatCurrency(effectiveGrandTotal)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 text-xs sm:text-sm font-bold text-white shrink-0 whitespace-nowrap">
              <span>{isBangla ? "বিল ও পেমেন্ট" : "Bill & Payment"}</span>
              <ChevronRight className="h-4 w-4" />
            </div>
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* MODALS & DIALOGS (Using bracketed max-w per Tailwind v4 rule)         */}
      {/* ===================================================================== */}

      {/* Batch Selection Dialog (when clicking a multi-batch product card) */}
      <Dialog
        open={
          !!selectedProductForBatch &&
          !showProductSuggestions &&
          !loadingBatches &&
          !!itemsBatches &&
          itemsBatches.length > 1
        }
        onOpenChange={(open) => {
          if (!open) setSelectedProductForBatch(null);
        }}
      >
        <DialogContent className="w-[95vw] max-w-[95vw] sm:max-w-[460px] rounded-2xl bg-card border-border p-5 space-y-3 text-foreground">
          <DialogHeader>
            <DialogTitle className="font-bold text-base">
              {isBangla ? "ব্যাচ নির্বাচন করুন" : "Select Batch"}
            </DialogTitle>
          </DialogHeader>
          <p className="text-xs text-muted-foreground">
            {selectedProductForBatch?.name}
          </p>
          <div className="divide-y divide-border/60 max-h-64 overflow-y-auto rounded-xl border border-border">
            {itemsBatches?.map((batch: any) => {
              const bNo = batch?.batchNumber || batch?.batchNo || batch?.name;
              const price =
                batch.sellingPrice ||
                batch.unitPrice ||
                selectedProductForBatch?.sellingPrice ||
                0;
              return (
                <button
                  key={batch.id || bNo}
                  type="button"
                  onClick={() =>
                    handleSelectBatchAndAdd(selectedProductForBatch, batch)
                  }
                  className="w-full text-left p-3 hover:bg-muted/60 transition-colors flex items-center justify-between text-xs cursor-pointer"
                >
                  <div>
                    <p className="font-semibold text-foreground font-mono">
                      {bNo}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {isBangla ? "স্টক" : "Stock"}: {batch.quantity ?? 0}
                    </p>
                  </div>
                  <span className="font-bold text-primary font-mono">
                    {formatCurrency(price)}
                  </span>
                </button>
              );
            })}
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              handleSelectBatchAndAdd(selectedProductForBatch, null)
            }
            className="w-full h-9 text-xs rounded-xl cursor-pointer"
          >
            {isBangla
              ? "+ ব্যাচ ছাড়া যোগ করুন"
              : "+ Add without specific batch"}
          </Button>
        </DialogContent>
      </Dialog>

      {/* Mobile Bill & Payment Sheet Dialog */}
      <Dialog
        open={isMobileBillSheetOpen}
        onOpenChange={setIsMobileBillSheetOpen}
      >
        <DialogContent className="w-[95vw] max-w-[95vw] sm:max-w-[520px] p-0 overflow-hidden rounded-2xl bg-card border-border max-h-[90vh] overflow-y-auto">
          <DialogHeader className="px-4 pt-4 pb-2 border-b border-border">
            <DialogTitle className="font-bold text-base text-foreground">
              {isBangla ? "বিল ও পেমেন্ট" : "Bill & Payment"}
            </DialogTitle>
          </DialogHeader>
          {renderBillPanel(true)}
        </DialogContent>
      </Dialog>

      {/* Customer Select Modal */}
      <Dialog
        open={isMobileCustomerModalOpen}
        onOpenChange={setIsMobileCustomerModalOpen}
      >
        <DialogContent className="w-[95vw] max-w-[95vw] sm:max-w-[460px] rounded-2xl bg-card border-border p-5 max-h-[85vh] overflow-y-auto space-y-3.5 text-foreground">
          <DialogHeader>
            <DialogTitle className="font-bold text-base">
              {isBangla ? "গ্রাহক নির্বাচন করুন" : "Select Customer"}
            </DialogTitle>
          </DialogHeader>

          {/* Customer Search Input */}
          <div className="relative">
            <Input
              value={mobileCustomerSearch}
              onChange={(e) => setMobileCustomerSearch(e.target.value)}
              placeholder={
                isBangla
                  ? "নাম বা ফোন নম্বর দিয়ে খুঁজুন..."
                  : "Search by name or phone..."
              }
              className="pl-9 h-10 text-xs bg-background/60"
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          </div>

          {/* Walk-in Customer Option */}
          <button
            type="button"
            onClick={() => {
              setSelectedParty(null);
              setSelectedPartyId("");
              setPhoneSearchQuery("");
              setIsMobileCustomerModalOpen(false);
            }}
            className={cn(
              "w-full text-left p-3 rounded-xl border transition-colors flex items-center justify-between text-xs cursor-pointer",
              !selectedParty
                ? "border-primary bg-primary/10 text-primary font-bold"
                : "border-border/60 hover:bg-muted/50",
            )}
          >
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center">
                <User className="h-4 w-4" />
              </div>
              <div>
                <p className="font-semibold">{defaultCustomerName}</p>
                <p className="text-[10px] text-muted-foreground">
                  {isBangla ? "ডিফল্ট গ্রাহক" : "Default Walk-in"}
                </p>
              </div>
            </div>
            {!selectedParty && <Check className="h-4 w-4 text-primary" />}
          </button>

          {/* Customer List */}
          <div className="divide-y divide-border/50 max-h-60 overflow-y-auto rounded-xl border border-border/60">
            {mobileFilteredParties.map((party: any) => (
              <button
                key={party.id}
                type="button"
                onClick={() => {
                  handleSelectParty(party);
                  setIsMobileCustomerModalOpen(false);
                }}
                className={cn(
                  "w-full text-left p-3 hover:bg-muted/50 transition-colors flex items-center justify-between text-xs cursor-pointer",
                  selectedParty?.id === party.id &&
                    "bg-primary/10 font-semibold text-primary",
                )}
              >
                <div>
                  <p className="font-semibold text-foreground">{party.name}</p>
                  {party.phone && (
                    <p className="text-[10px] text-muted-foreground font-mono">
                      {party.phone}
                    </p>
                  )}
                </div>
                {selectedParty?.id === party.id && (
                  <Check className="h-4 w-4 text-primary" />
                )}
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Update Selling Price & Item Discount Modal */}
      <Dialog
        open={!!editingItemForPrice}
        onOpenChange={(open) => !open && setEditingItemForPrice(null)}
      >
        <DialogContent className="w-[95vw] max-w-[95vw] sm:max-w-[440px] rounded-2xl bg-card border-border p-5 space-y-4 text-foreground">
          <DialogHeader>
            <DialogTitle className="font-bold text-base">
              {isBangla
                ? "দাম ও ছাড় পরিবর্তন করুন"
                : "Update Price & Discount"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-lg overflow-hidden bg-muted flex items-center justify-center border border-border/80 shrink-0">
                <FallbackImage
                  src={editingItemForPrice?.imageUrl}
                  alt={editingItemForPrice?.itemName || "Product"}
                  className="h-9 w-9 object-cover rounded-none"
                />
              </div>
              <p className="text-xs font-semibold text-foreground truncate">
                {editingItemForPrice?.itemName}
              </p>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground">
                {isBangla ? "একক বিক্রয় মূল্য (৳)" : "Unit Selling Price (৳)"}
              </Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground">
                  ৳
                </span>
                <Input
                  type="number"
                  value={tempNewPrice}
                  onChange={(e) => setTempNewPrice(e.target.value)}
                  className="pl-8 h-10 text-sm font-bold bg-background/60"
                  min="0"
                  autoFocus
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground">
                {isBangla ? "পণ্যের ছাড় (৳)" : "Item Discount (৳)"}
              </Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground">
                  ৳
                </span>
                <Input
                  type="number"
                  value={tempNewItemDiscount}
                  onChange={(e) => setTempNewItemDiscount(e.target.value)}
                  placeholder="0"
                  className="pl-8 h-10 text-sm font-semibold bg-background/60"
                  min="0"
                />
              </div>
            </div>
          </div>
          <div className="flex gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditingItemForPrice(null)}
              className="flex-1 h-10 text-xs font-semibold rounded-xl cursor-pointer"
            >
              {isBangla ? "বাতিল" : "Cancel"}
            </Button>
            <Button
              type="button"
              onClick={() => {
                if (editingItemForPrice) {
                  const product = items.find(
                    (p: any) => p.id === editingItemForPrice.itemId,
                  );
                  const costPrice = Number(
                    product?.costPrice !== undefined &&
                      product?.costPrice !== null
                      ? product.costPrice
                      : (editingItemForPrice.costPrice ?? 0),
                  );
                  const newPrice = parseFloat(tempNewPrice) || 0;
                  const newDiscount = parseFloat(tempNewItemDiscount) || 0;
                  if (newPrice < 0 || newDiscount < 0) {
                    toast.error(
                      isBangla
                        ? "মূল্য বা ছাড় ঋণাত্মক হতে পারবে না"
                        : "Price or discount cannot be negative",
                    );
                    return;
                  }
                  if (costPrice > 0 && costPrice > newPrice) {
                    toast.error(
                      isBangla
                        ? `বিক্রয় মূল্য (${formatCurrency(newPrice)}) ক্রয় মূল্য (${formatCurrency(costPrice)}) এর চেয়ে কম হতে পারে না`
                        : `Selling price (${formatCurrency(newPrice)}) cannot be less than cost price (${formatCurrency(costPrice)})`,
                    );
                    return;
                  }
                  handleRateAndDiscountChange(
                    editingItemForPrice.id,
                    tempNewPrice,
                    tempNewItemDiscount,
                  );
                  setEditingItemForPrice(null);
                  toast.success(
                    isBangla
                      ? "দাম ও ছাড় আপডেট হয়েছে"
                      : "Price & discount updated",
                  );
                }
              }}
              className="flex-1 h-10 text-xs font-semibold rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground cursor-pointer"
            >
              {isBangla ? "সংরক্ষণ" : "Update"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit VAT Modal */}
      <Dialog open={isEditVatOpen} onOpenChange={setIsEditVatOpen}>
        <DialogContent className="w-[95vw] max-w-[95vw] sm:max-w-[460px] rounded-2xl bg-card border-border p-6 space-y-4 text-foreground">
          <DialogHeader>
            <DialogTitle className="font-bold text-base">
              {isBangla ? "ভ্যাট পরিবর্তন করুন" : "Edit VAT"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                {isBangla ? "হিসাবের ধরন" : "Calculation Type"}
              </Label>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant={tempVatType === "flat" ? "default" : "outline"}
                  onClick={() => setTempVatType("flat")}
                  className="h-10 text-xs font-semibold cursor-pointer"
                >
                  {isBangla ? "ফ্ল্যাট পরিমাণ (৳)" : "Flat Amount"}
                </Button>
                <Button
                  type="button"
                  variant={tempVatType === "percent" ? "default" : "outline"}
                  onClick={() => setTempVatType("percent")}
                  className="h-10 text-xs font-semibold cursor-pointer"
                >
                  {isBangla ? "শতকরা (%)" : "Percentage (%)"}
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                {isBangla ? "ভ্যাট হার / পরিমাণ" : "VAT Rate / Amount"}
              </Label>
              <div className="relative flex items-center">
                <span className="absolute left-3 text-xs text-muted-foreground font-semibold">
                  {tempVatType === "flat" ? "৳" : "%"}
                </span>
                <Input
                  type="number"
                  value={tempVatValue}
                  onChange={(e) => setTempVatValue(e.target.value)}
                  className="pl-10 h-10 bg-background/50 border-input font-bold text-sm"
                  min="0"
                  placeholder="0"
                />
              </div>
            </div>
          </div>

          <div className="flex gap-3 border-t border-border/40 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsEditVatOpen(false)}
              className="flex-1 h-10 text-xs font-semibold border-input rounded-xl cursor-pointer"
            >
              {isBangla ? "বাতিল" : "Cancel"}
            </Button>
            <Button
              type="button"
              onClick={saveVat}
              className="flex-1 h-10 text-xs font-semibold rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground cursor-pointer"
            >
              {isBangla ? "সংরক্ষণ করুন" : "Save Changes"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Invoice Preview Modal shown after creating a sale */}
      {createdInvoiceData && (
        <InvoicePreviewDialog
          open={isInvoiceModalOpen}
          onOpenChange={(open) => {
            setIsInvoiceModalOpen(open);
            if (!open) {
              router.push("/sales");
            }
          }}
          data={createdInvoiceData}
          isBangla={isBangla}
          onDone={() => {
            setIsInvoiceModalOpen(false);
            router.push("/sales");
          }}
          doneText={isBangla ? "বিক্রয় তালিকায় যান" : "Go to Sales"}
        />
      )}
    </div>
  );
}

export default function NewSalePage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      }
    >
      <NewSaleContent />
    </Suspense>
  );
}
