"use client";

import { useState, useMemo, Suspense, useEffect, Fragment } from "react";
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

import { Switch } from "@/components/ui/switch";
import {
  Banknote,
  CreditCard,
  Smartphone,
  Trash2,
  Calendar as CalendarIcon,
  Check,
  ArrowLeft,
  Users,
  Loader2,
  Sparkles,
  Search,
  Package,
  Upload,
  Settings,
  Eye,
  AlertCircle,
  Plus,
  Minus,
  ChevronDown,
  MoreVertical,
  Pencil,
  ScanBarcode,
  User,
  X,
  Phone,
  Mail,
  Info,
  Store,
  Building2,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useCurrency } from "@/hooks/useAppTranslation";
import { useAppTranslation } from "@/hooks/useAppTranslation";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useGetItems } from "@/hooks/api/useItems";
import { AddPartyModal } from "@/components/parties/AddPartyModal";
import { InventoryItemForm } from "@/components/inventory/InventoryItemForm";
import { useParties } from "@/hooks/api/useParties";
import { useCreatePurchases } from "@/hooks/api/usePurchases";
import { useGetPaymentMethods } from "@/hooks/api/usePaymentMethod";
import { useGetWarehouses } from "@/hooks/api/useWarehouse";
import { getBatches } from "@/services/batches.services";
import { useUser, useSessionStore } from "@/stores/sessionStore";
import Image from "next/image";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useGetBranches } from "@/hooks/api/useBranches";
import { InvoicePreviewDialog } from "@/components/invoice/InvoiceActions";
import { InvoiceData } from "@/types/invoice";
import {
  buildInvoiceData,
  extractUnitLabel,
  resolveRealBusinessInfo,
} from "@/utils/buildInvoiceData";

interface PaymentRow {
  id: string;
  method: "cash" | "bank" | "mobile_banking";
  accountId: string;
  reference: string;
  transactionId: string;
  amount: number;
  date: Date;
}

interface BillingItemRow {
  itemId: string;
  itemName: string;
  quantity: number;
  unitCost: number;
  total: number;
  searchQuery: string;
  showSuggestions: boolean;
  imageUrl?: string;

  // ERP fields
  sku: string;
  currentStock: number;
  unit: string;
  taxPercent: number;
  taxAmount: number;
  trackBatch: boolean;
  batchNumber: string;
  trackExpiry: boolean;
  manufactureDate?: Date;
  expiryDate?: Date;
  rowNote: string;
  isExpanded: boolean;

  // Suggestions metadata
  lastPurchasePrice?: number;
  averageCost?: number;
  lowestPurchasePrice?: number;
  highestPurchasePrice?: number;
  previousSupplierName?: string;
  lastPurchaseDate?: string;
}

const METHODS = [
  { id: "cash", label: "Cash", icon: Banknote, accent: "var(--emerald-500)", colorClass: "text-emerald-500", bgClass: "bg-emerald-500/10", borderClass: "border-emerald-500/20" },
  { id: "bank", label: "Bank/Card", icon: CreditCard, accent: "var(--blue-500)", colorClass: "text-blue-500", bgClass: "bg-blue-500/10", borderClass: "border-blue-500/20" },
  { id: "mobile_banking", label: "Mobile Banking", icon: Smartphone, accent: "var(--orange-500)", colorClass: "text-orange-500", bgClass: "bg-orange-500/10", borderClass: "border-orange-500/20" },
];

const MOBILE_PROVIDERS = [
  { id: "bkash", label: "bKash", color: "#E2136E", logo: "/images/bkash.png" },
  { id: "nagad", label: "Nagad", color: "#EE7623", logo: "/images/nagad.png" },
  { id: "rocket", label: "Rocket", color: "#8C52E0", logo: "/images/rocket.png" },
];

function NewPurchaseContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supplierIdParam = searchParams.get("partyId") || "";
  const { isBangla } = useAppTranslation();
  const { formatCurrency } = useCurrency();
  const { mutate, isPending } = useCreatePurchases();
  const user = useUser();

    // Top Product Search & Selection State
  const [topProductSearchQuery, setTopProductSearchQuery] = useState("");
  const [showSupplierSuggestions, setShowSupplierSuggestions] = useState(false);
  const [showTopProductSuggestions, setShowTopProductSuggestions] = useState(false);
  // const [selectedSearchProduct, setSelectedSearchProduct] = useState<any | null>(null);

  const [invoiceDate, setInvoiceDate] = useState<Date>(new Date());
  const [purchaseType, setPurchaseType] = useState<string>("in_store");
  const [warehouseId, setWarehouseId] = useState<string>("");
  const [referenceNo, setReferenceNo] = useState<string>("");


  // API Data
  const [supplierSearchQuery, setSupplierSearchQuery] = useState("");
 
  const { data: searchItems = [] } = useGetItems({ page: 1, limit: 10,search: topProductSearchQuery });
  const { data: suppliers } = useParties({ type: "supplier",search: supplierSearchQuery });
  const { data: brnaches = [] } = useGetBranches();

  // Mobile UX States
  const [mobileStep, setMobileStep] = useState<1 | 2 | 3>(1);
  const [isMobileStoreModalOpen, setIsMobileStoreModalOpen] = useState(false);
  const [isMobileSupplierModalOpen, setIsMobileSupplierModalOpen] = useState(false);
  const [isMobileProductModalOpen, setIsMobileProductModalOpen] = useState(false);
  const [editingMobileItem, setEditingMobileItem] = useState<BillingItemRow | null>(null);

  const [mobileProductSearch, setMobileProductSearch] = useState("");
  const [mobileSupplierSearch, setMobileSupplierSearch] = useState("");
  const [modalQuantities, setModalQuantities] = useState<Record<string, number>>({});

  const { data: allProductsData } = useGetItems({
    page: 1,
    limit: 100,
    search: mobileProductSearch,
  });
  const mobileProducts = useMemo(() => {
    return Array.isArray(allProductsData)
      ? allProductsData
      : (allProductsData as any)?.data || [];
  }, [allProductsData]);

  const { data: mobileSuppliersData } = useParties({
    type: "supplier",
    search: mobileSupplierSearch,
  });
  const mobileSuppliers = useMemo(() => {
    return Array.isArray(mobileSuppliersData)
      ? mobileSuppliersData
      : (mobileSuppliersData as any)?.data || [];
  }, [mobileSuppliersData]);

  const supplierList = useMemo(() => {
    return Array.isArray(suppliers)
      ? suppliers
      : (suppliers as any)?.data || [];
  }, [suppliers]);

  const { data: paymentMethods = [] } = useGetPaymentMethods();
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

  // Form State
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>(supplierIdParam);
  const [selectedSupplierName,setSelectedSupplierName] = useState<string>('')
  const sessionBusiness = useSessionStore((state) => state.business);
  const [createdInvoiceData, setCreatedInvoiceData] = useState<InvoiceData | null>(null);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);

  const [selectedBranchId, setSelectedBranchId] = useState<string>("");
  const { data: warehousesList = [] } = useGetWarehouses();

  // Auto-derived active branch: user selection OR default main branch
  const activeBranch = useMemo(() => {
    if (!brnaches || brnaches.length === 0) return null;
    if (selectedBranchId) {
      return brnaches.find((b: any) => String(b.id) === String(selectedBranchId)) || null;
    }
    return (
      brnaches.find(
        (b: any) =>
          b.isMain ||
          b.type === "main" ||
          b.name?.toLowerCase().includes("main")
      ) || brnaches[0]
    );
  }, [brnaches, selectedBranchId]);

  const [notes, setNotes] = useState("");
  const [invoiceImage, setInvoiceImage] = useState<File | null>(null);
  const [invoiceImagePreview, setInvoiceImagePreview] = useState<string | null>(null);

  const handleInvoiceImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setInvoiceImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setInvoiceImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveInvoiceImage = () => {
    setInvoiceImage(null);
    setInvoiceImagePreview(null);
  };

  // Payment states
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
  const [splitMode, setSplitMode] = useState(false);
  const [activeSplitMethod, setActiveSplitMethod] = useState<string>("cash");

  // Order summary adjustments
  const [shippingCost, setShippingCost] = useState<number>(0);
  const [additionalCharges, setAdditionalCharges] = useState<number>(0);

  // Attachment states
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isAiPanelOpen, setIsAiPanelOpen] = useState<boolean>(false);

  // Billing Items Table Rows - initialized empty
  const [selectedItems, setSelectedItems] = useState<BillingItemRow[]>([]);

  // Track open Expiry Settings row ID
  const [openExpiryRowId, setOpenExpiryRowId] = useState<string | null>(null);

  // Modals for "+ Add New" Item and Supplier
  const [isAddItemModalOpen, setIsAddItemModalOpen] = useState(false);
  const [isAddSupplierModalOpen, setIsAddSupplierModalOpen] = useState(false);

  const activeSupplier = useMemo(() => {
    if (!selectedSupplierId) return null;
    const combined = [...supplierList, ...mobileSuppliers];
    return combined.find((s: any) => String(s.id) === String(selectedSupplierId)) || null;
  }, [supplierList, mobileSuppliers, selectedSupplierId]);

  const mobileFilteredProducts = useMemo(() => {
    if (!mobileProductSearch.trim()) return mobileProducts;
    const q = mobileProductSearch.toLowerCase();
    return mobileProducts.filter(
      (p: any) =>
        p.name?.toLowerCase().includes(q) ||
        p.sku?.toLowerCase().includes(q) ||
        p.barcode?.toLowerCase().includes(q)
    );
  }, [mobileProducts, mobileProductSearch]);

  const mobileFilteredSuppliers = useMemo(() => {
    if (!mobileSupplierSearch.trim()) return mobileSuppliers;
    const q = mobileSupplierSearch.toLowerCase();
    return mobileSuppliers.filter(
      (s: any) =>
        s.name?.toLowerCase().includes(q) ||
        s.phone?.includes(q) ||
        s.email?.toLowerCase().includes(q)
    );
  }, [mobileSuppliers, mobileSupplierSearch]);

  const activeEditingItem = useMemo(() => {
    if (!editingMobileItem) return null;
    return selectedItems.find((i) => i.itemId === editingMobileItem.itemId) || editingMobileItem;
  }, [editingMobileItem, selectedItems]);

  // Close expiry settings when clicking outside or empty spaces
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest("[data-expiry-container]")) {
        if (openExpiryRowId) {
          const activeItem = selectedItems.find((i) => i.itemId === openExpiryRowId);
          if (activeItem && activeItem.trackExpiry && !activeItem.expiryDate) {
            toast.error(
              isBangla
                ? `"${activeItem.itemName}"-এর মেয়াদের তারিখ নির্বাচন করা আবশ্যক`
                : `Expiry date is required for "${activeItem.itemName}"`
            );
            return;
          }
        }
        setOpenExpiryRowId(null);
      }
    };

    if (openExpiryRowId) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [openExpiryRowId, selectedItems, isBangla]);


  // Calculations
  const subtotal = useMemo(() => {
    return selectedItems.reduce((sum, item) => sum + (item.quantity || 0) * (item.unitCost || 0), 0);
  }, [selectedItems]);

  const itemTax = useMemo(() => {
    return selectedItems.reduce((sum, item) => sum + (item.taxAmount || 0), 0);
  }, [selectedItems]);

  const grandTotal = useMemo(() => {
    const finalTotal = subtotal + itemTax;
    return Math.max(0, finalTotal);
  }, [subtotal, itemTax]);

  const totalPaid = useMemo(() => {
    return payments.reduce((sum, p) => sum + (p.amount || 0), 0);
  }, [payments]);

  const due = useMemo(() => {
    return Math.max(0, grandTotal - totalPaid);
  }, [grandTotal, totalPaid]);

  const changeReturned = useMemo(() => {
    return Math.max(0, totalPaid - grandTotal);
  }, [totalPaid, grandTotal]);

  // Validation & Payment Warnings
  const [paymentWarning, setPaymentWarning] = useState<string | null>(null);

  const isPaidAmountExceeded = useMemo(() => {
    return totalPaid > grandTotal;
  }, [totalPaid, grandTotal]);

  const currentWarning = useMemo(() => {
    if (paymentWarning) return paymentWarning;
    if (totalPaid > grandTotal) {
      return isBangla
        ? `পরিশোধিত পরিমাণ মোট পরিমাণের চেয়ে বেশি হতে পারে না (সর্বোচ্চ: ${formatCurrency(grandTotal)})`
        : `Paid amount cannot exceed grand total (Max allowed: ${formatCurrency(grandTotal)})`;
    }
    return null;
  }, [paymentWarning, totalPaid, grandTotal, isBangla, formatCurrency]);


  const removeItemRow = (id: string) => {
    setSelectedItems((prev) => prev.filter((item) => item.itemId !== id));
  };

  const handleRowChange = (id: string, field: keyof BillingItemRow, value: any) => {
    setSelectedItems((prev) =>
      prev.map((item) => {
        if (item.itemId === id) {
          const updated = { ...item, [field]: value };

          let qty = item.quantity;
          let cost = item.unitCost;
          let taxPct = item.taxPercent;
          let taxAmt = item.taxAmount;
          let total = item.total;

          if (field === "quantity") {
            qty = Math.max(0, parseFloat(value) || 0);
            const baseTotal = qty * cost;
            taxAmt = Math.max(0, baseTotal) * (taxPct / 100);
            total = parseFloat((baseTotal + taxAmt).toFixed(2));
          } else if (field === "unitCost") {
            cost = Math.max(0, parseFloat(value) || 0);
            const baseTotal = qty * cost;
            taxAmt = Math.max(0, baseTotal) * (taxPct / 100);
            total = parseFloat((baseTotal + taxAmt).toFixed(2));
          } else if (field === "taxPercent") {
            taxPct = Math.max(0, parseFloat(value) || 0);
            const baseTotal = qty * cost;
            taxAmt = Math.max(0, baseTotal) * (taxPct / 100);
            total = parseFloat((baseTotal + taxAmt).toFixed(2));
          } else if (field === "total") {
            const newTotal = Math.max(0, parseFloat(value) || 0);
            total = newTotal;
            const baseTotal = taxPct > 0 ? newTotal / (1 + taxPct / 100) : newTotal;
            taxAmt = newTotal - baseTotal;
            cost = qty > 0 ? parseFloat((baseTotal / qty).toFixed(2)) : 0;
          }

          return {
            ...updated,
            quantity: qty,
            unitCost: cost,
            taxPercent: taxPct,
            taxAmount: taxAmt,
            total,
          };
        }
        return item;
      })
    );
  };


  const handleSelectProductFromTopSearch = async (product: any) => {
    // Check if any existing item has Track Expiry ON but no expiry date selected
    const invalidItem = selectedItems.find((i) => i.itemId && i.trackExpiry && !i.expiryDate);
    if (invalidItem) {
      setOpenExpiryRowId(invalidItem.itemId);
      toast.error(
        isBangla
          ? `নতুন পণ্য যোগ করার আগে "${invalidItem.itemName}"-এর মেয়াদের তারিখ সিলেক্ট করুন`
          : `Please select expiry date for "${invalidItem.itemName}" before adding a new item`
      );
      return;
    }

    setTopProductSearchQuery("");
    setShowTopProductSuggestions(false);

    const qty = 1;
    const unitCost = product.costPrice || product.purchasePrice || 0;
    const taxPct = product.taxPercent || 0;

    let availableBatches: any[] = [];
    try {
      const res = await getBatches({ itemId: product.id, status: 'active', limit: 50 });
      availableBatches = res?.data || [];
    } catch {
      // Fallback
    }

    const selectedBatchObj = availableBatches[0];
    const batchNo = selectedBatchObj?.batchNumber || "";
    const baseTotal = qty * unitCost;
    const taxAmt = Math.max(0, baseTotal) * (taxPct / 100);
    const total = Math.max(0, baseTotal + taxAmt);

    setSelectedItems((prev) => {
      const existingIndex = prev.findIndex(
        (item) => item.itemId === product.id && (batchNo ? item.batchNumber === batchNo : true)
      );

      if (existingIndex !== -1) {
        return prev.map((item, index) => {
          if (index === existingIndex) {
            const newQty = item.quantity + 1;
            const newBase = newQty * unitCost;
            const newTaxAmt = Math.max(0, newBase) * (item.taxPercent / 100);
            const newTotal = Math.max(0, newBase + newTaxAmt);
            return {
              ...item,
              quantity: newQty,
              unitCost: unitCost,
              taxAmount: newTaxAmt,
              total: newTotal,
            };
          }
          return item;
        });
      }

      const hasSingleEmptyRow = prev.length === 1 && !prev[0].itemId;

      const newRow: BillingItemRow = {
        itemId: product.id,
        itemName: product.name,
        imageUrl: product.imageUrl || "",
        sku: product.sku || "",
        unit: product.unit?.name || product.unit || "Pcs",
        currentStock: product.currentStock || 0,
        quantity: qty,
        unitCost: unitCost,
        taxPercent: taxPct,
        taxAmount: taxAmt,
        total: total,
        searchQuery: "",
        showSuggestions: false,
        trackBatch: false,
        batchNumber: batchNo,
        trackExpiry: false,
        manufactureDate: undefined,
        expiryDate: undefined,
        rowNote: "",
        isExpanded: false,
        lastPurchasePrice: product.lastPurchasePrice || unitCost,
        averageCost: product.averageCost || unitCost,
      };

      if (hasSingleEmptyRow) {
        return [newRow];
      }

      return [...prev, newRow];
    });

    toast.success(
      isBangla
        ? `${product.name} সফলভাবে টেবিলে যোগ করা হয়েছে`
        : `Added ${product.name} to items table`
    );
  };

  const handleAddProductMobile = async (product: any, qtyToAdd: number = 1) => {
    if (!product) return;
    const qty = qtyToAdd;
    const unitCost = product.costPrice || product.purchasePrice || 0;
    const taxPct = Number(product.taxPercent ?? product.taxRate ?? product.tax ?? 0);

    let availableBatches: any[] = [];
    try {
      const res = await getBatches({ itemId: product.id, status: "active", limit: 50 });
      availableBatches = res?.data || [];
    } catch {
      // Fallback
    }

    const selectedBatchObj = availableBatches[0];
    const batchNo = selectedBatchObj?.batchNumber || "";
    const baseTotal = qty * unitCost;
    const taxAmt = Math.max(0, baseTotal) * (taxPct / 100);
    const total = Math.max(0, baseTotal + taxAmt);

    setSelectedItems((prev) => {
      const existingIndex = prev.findIndex(
        (item) => item.itemId === product.id && (batchNo ? item.batchNumber === batchNo : true)
      );

      if (existingIndex !== -1) {
        return prev.map((item, index) => {
          if (index === existingIndex) {
            const newQty = item.quantity + qtyToAdd;
            const newBase = newQty * unitCost;
            const newTaxAmt = Math.max(0, newBase) * (item.taxPercent / 100);
            const newTotal = Math.max(0, newBase + newTaxAmt);
            return {
              ...item,
              quantity: newQty,
              unitCost: unitCost,
              taxAmount: newTaxAmt,
              total: newTotal,
            };
          }
          return item;
        });
      }

      const hasSingleEmptyRow = prev.length === 1 && !prev[0].itemId;

      const newRow: BillingItemRow = {
        itemId: product.id,
        itemName: product.name,
        imageUrl: product.imageUrl || "",
        sku: product.sku || "",
        unit: product.unit?.name || product.unit || "Pcs",
        currentStock: product.currentStock || 0,
        quantity: qty,
        unitCost: unitCost,
        taxPercent: taxPct,
        taxAmount: taxAmt,
        total: total,
        searchQuery: "",
        showSuggestions: false,
        trackBatch: false,
        batchNumber: batchNo,
        trackExpiry: false,
        manufactureDate: undefined,
        expiryDate: undefined,
        rowNote: "",
        isExpanded: false,
        lastPurchasePrice: product.lastPurchasePrice || unitCost,
        averageCost: product.averageCost || unitCost,
      };

      if (hasSingleEmptyRow) {
        return [newRow];
      }
      return [...prev, newRow];
    });

    toast.success(
      isBangla ? `"${product.name}" যোগ করা হয়েছে` : `"${product.name}" added`
    );
  };

  const handleProceedToStep2 = () => {
    const validItems = selectedItems.filter((i) => i.itemId);
    if (validItems.length === 0) {
      toast.error(
        isBangla ? "অনুগ্রহ করে অন্তত একটি পণ্য যোগ করুন" : "Please select at least one product"
      );
      setIsMobileProductModalOpen(true);
      return;
    }
    if (!selectedSupplierId) {
      toast.error(
        isBangla ? "অনুগ্রহ করে সরবরাহকারী নির্বাচন করুন" : "Please select a supplier"
      );
      setIsMobileSupplierModalOpen(true);
      return;
    }
    const missingExpiry = validItems.find((i) => i.trackExpiry && !i.expiryDate);
    if (missingExpiry) {
      setEditingMobileItem(missingExpiry);
      toast.error(
        isBangla
          ? `"${missingExpiry.itemName}"-এর মেয়াদের তারিখ নির্বাচন করুন`
          : `Please select expiry date for "${missingExpiry.itemName}"`
      );
      return;
    }
    setMobileStep(2);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleProceedToStep3 = () => {
    setMobileStep(3);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSubmitWithStatus = () => {
    const newErrors: Record<string, string> = {};

    if (!selectedSupplierId) {
      newErrors.supplier = isBangla ? "সরবরাহকারী নির্বাচন করা আবশ্যক" : "Supplier is required";
    }

    if (purchaseType === "in_store" && !activeBranch?.id) {
      newErrors.branch = isBangla ? "শাখা নির্বাচন করা আবশ্যক" : "Branch name is required";
    }

    if (purchaseType === "warehouse" && !warehouseId) {
      newErrors.warehouse = isBangla ? "ওয়্যারহাউস নির্বাচন করা আবশ্যক" : "Warehouse name is required";
    }

    const validItems = selectedItems.filter((i) => i.itemId !== "");
    if (validItems.length === 0) {
      newErrors.items = isBangla ? "অন্তত একটি পণ্য যোগ করুন" : "Add at least one item";
    }

    // Row-level validations
    selectedItems.forEach((item) => {
      if (item.itemId) {
        if (!item.quantity || item.quantity <= 0) { 
          newErrors[`qty-${item.itemId}`] = isBangla ? "পরিমাণ ০ এর বেশি হতে হবে" : "Qty must be > 0";
        }
        if (item.unitCost <= 0) {
          newErrors[`cost-${item.itemId}`] = isBangla ? "ক্রয় মূল্য ০ এর বেশি হতে হবে" : "Rate must be > 0";
        }
        if (item.trackExpiry && !item.expiryDate) {
          newErrors[`expiry-${item.itemId}`] = isBangla ? `"${item.itemName}"-এর মেয়াদের তারিখ নির্বাচন করা আবশ্যক` : `Expiry date is required for "${item.itemName}"`;
          setOpenExpiryRowId(item.itemId);
        }
      }
    });

    if (totalPaid > grandTotal) {
      newErrors.payments = isBangla ? "পরিশোধিত পরিমাণ মোট পরিমাণের চেয়ে বেশি হতে পারে না" : "Paid amount cannot exceed grand total";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      const firstError = Object.values(newErrors)[0];
      toast.error(firstError);
      return;
    }

    setErrors({});

    const payload = {
      branchId: activeBranch?.id || user?.branchId,
      // allocationMethod: "VALUE",
      // additionalCharges: additionalCharges || 0,
      // shippingCost: shippingCost || 0,
      purchaseDate: format(invoiceDate, "yyyy-MM-dd"),
      purchaseType: purchaseType === "warehouse" ? "WAREHOUSE" : "INSTORE",
      warehouseId: purchaseType === "warehouse" ? (warehouseId || undefined) : undefined,
      supplierId: selectedSupplierId || undefined,
      invoiceNo: referenceNo || undefined,
      grnNo: referenceNo || undefined,
      items: validItems.map((item) => ({
        itemId: item.itemId,
        itemName: item.itemName,
        quantity: item.quantity || 0,
        unitCost: item.unitCost || 0,
        tax: item.taxPercent || 0,
        batchId: undefined,
        trackBatch: item.trackBatch || false,
        batchNumber: item.batchNumber || undefined,
        expiryDate: item.expiryDate ? item.expiryDate.toISOString() : undefined,
        manufactureDate: item.manufactureDate ? item.manufactureDate.toISOString() : undefined,
        warrantyDays: 0,
        mrp: item.unitCost || 0,
        location: undefined,
        // weight: 0,
        // volume: 0,
        // manualAllocatedCost: 0,
      })),
      discount: 0,
      tax: itemTax || 0,
      status: "received",
      paidAmount: totalPaid || 0,
      paymentMethod: payments.filter((p) => p.amount > 0).map((p) => ({
        paymentId: p.id,
        paymentType: p.method,
        amount: p.amount || 0,
        referenceNumber: p.reference || undefined,
        txnId: p.transactionId || undefined,
      })),
      accountId:
        payments.length > 0
          ? payments[0].accountId ||
            (payments[0].method !== "cash"
              ? accounts.find((a: any) => a.type === payments[0].method)?.id
              : undefined) ||
            undefined
          : undefined,
      notes: notes || undefined,
    };

    mutate(payload, {
      onSuccess: (res: any) => {
        toast.success(
          isBangla
            ? "ক্রয় সফলভাবে সংরক্ষণ করা হয়েছে"
            : "Purchase saved successfully",
        );

        const created = res?.data || res;
        const invNo =
          created?.grnNo ||
          created?.invoiceNo ||
          referenceNo ||
          (created?.id
            ? `PUR-${String(created.id).slice(-6)}`
            : `PUR-${Date.now().toString().slice(-6)}`);

        const matchedSupplier = supplierList.find(
          (s: any) => String(s.id) === String(selectedSupplierId),
        );
        const finalPaid = Number(created?.paidAmount ?? totalPaid ?? 0);
        const finalDue = Number(
          created?.dueAmount ?? Math.max(0, grandTotal - finalPaid),
        );

        const invData = buildInvoiceData({
          documentType: "purchase",
          invoiceNumber: invNo,
          date: format(invoiceDate, "dd MMM yyyy"),
          party: {
            name:
              matchedSupplier?.name ||
              selectedSupplierName ||
              (isBangla ? "সাধারণ সরবরাহকারী" : "General Supplier"),
            phone: matchedSupplier?.phone,
            address: matchedSupplier?.address,
          },
          items: validItems.map((item, idx) => ({
            id: item.itemId || idx,
            name: item.itemName,
            qty: item.quantity,
            price: item.unitCost,
            unit: extractUnitLabel(item.unit),
          })),
          subtotal,
          tax: itemTax || 0,
          paidAmount: finalPaid,
          dueAmount: finalDue,
          notes: notes || undefined,
          business: resolveRealBusinessInfo({
            sessionBusiness,
            sessionUser: user,
            branch: activeBranch,
            txBusiness: created?.business,
            txBranch: created?.branch,
            isBangla,
          }),
        });

        setCreatedInvoiceData(invData);
        setIsInvoiceModalOpen(true);
      },
      onError: (err: any) => {
        toast.error(
          err?.response?.data?.message || (isBangla ? "ক্রয় সংরক্ষণ করতে সমস্যা হয়েছে" : "Failed to save purchase"),
        );
      },
    });
  };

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
        }
      ]);
    }
    setSplitMode(!splitMode);
  };

  const handlePaymentFieldChange = (id: string, field: keyof PaymentRow, value: any) => {
    let finalValue = value;

    if (field === "amount") {
      if (value === "" || value === null || value === undefined) {
        finalValue = 0;
        setPaymentWarning(null);
      } else {
        const numValue = typeof value === "number" ? value : parseFloat(value);

        if (isNaN(numValue) || numValue < 0) {
          setPaymentWarning(
            isBangla
              ? "পরিশোধের পরিমাণ ঋণাত্মক হতে পারে না"
              : "Paid amount cannot be negative"
          );
          finalValue = 0;
        } else {
          // In split mode, calculate other payments total
          const otherPaymentsTotal = payments
            .filter((p) => p.id !== id)
            .reduce((sum, p) => sum + (p.amount || 0), 0);
          const maxAllowed = Math.max(0, parseFloat((grandTotal - otherPaymentsTotal).toFixed(2)));

          if (numValue > maxAllowed) {
            setPaymentWarning(
              isBangla
                ? `পরিশোধিত পরিমাণ মোট বিলের চেয়ে বেশি হতে পারে না (সর্বোচ্চ: ${formatCurrency(maxAllowed)})`
                : `Paid amount cannot exceed grand total (Max: ${formatCurrency(maxAllowed)})`
            );
            finalValue = maxAllowed;
          } else {
            setPaymentWarning(null);
            finalValue = numValue;
          }
        }
      }
    }

    setPayments((prev) =>
      prev.map((p) => {
        if (p.id === id) {
          return {
            ...p,
            [field]: finalValue,
          };
        }
        return p;
      })
    );
  };

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === "s" || e.key === "Enter")) {
        e.preventDefault();
        handleSubmitWithStatus();
      }
      if (e.key === "Escape") {
        router.back();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedSupplierId, selectedItems, payments, grandTotal, totalPaid]);

  const renderItemSearchField = (wrapperClassName: string) => (
    <div className={wrapperClassName}>
      <div className="flex items-center justify-between h-5">
        <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5 truncate">
          <span className="truncate">{isBangla ? "পণ্য খুঁজুন *" : "Purchase Item *"}</span>
        </Label>
        <button
          type="button"
          onClick={() => setIsAddItemModalOpen(true)}
          className="text-[11px] font-semibold text-primary hover:underline cursor-pointer flex items-center gap-1 shrink-0"
        >
          + Add New
        </button>
      </div>
      <div className="relative">
        <Input
          value={topProductSearchQuery}
          onChange={(e) => {
            setTopProductSearchQuery(e.target.value);
            setShowTopProductSuggestions(true);
          }}
          onBlur={() => {
            setTimeout(() => setShowTopProductSuggestions(false), 200);
          }}
          placeholder={
            isBangla
              ? "পণ্য সার্চ / বারকোড স্ক্যান..."
              : "Search item / Scan Barcode..."
          }
          className="pr-8 h-10 bg-background/50 border-input text-xs font-medium focus-visible:ring-1"
        />
        <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />

        {showTopProductSuggestions && (
          <div className="absolute z-50 left-0 right-0 top-full mt-1 w-full min-w-[280px] bg-card border border-border rounded-lg shadow-xl max-h-60 overflow-y-auto divide-y divide-border text-foreground">
            {searchItems.length === 0 ? (
              <div className="p-3 text-center text-xs text-muted-foreground">
                {isBangla ? "কোনো পণ্য পাওয়া যায়নি" : "No items found"}
              </div>
            ) : (
              searchItems.map((product: any) => (
                <button
                  key={product.id}
                  type="button"
                  className="w-full text-left p-2.5 hover:bg-muted/80 transition-colors flex items-center justify-between gap-3 text-foreground cursor-pointer"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelectProductFromTopSearch(product);
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="h-8 w-8 rounded object-cover border border-border/80 shrink-0"
                      />
                    ) : (
                      <div className="h-8 w-8 rounded bg-muted flex items-center justify-center border border-border/60 shrink-0">
                        <Package className="h-4 w-4 text-muted-foreground" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground truncate text-xs">
                        {product.name}
                      </p>
                      <div className="flex items-center gap-2 mt-0.5 text-[10px] text-muted-foreground">
                        <span>SKU: {product.sku || "—"}</span>
                        <span>•</span>
                        <span>Stock: {product.currentStock || 0} {product.unit?.name || product.unit || "Pcs"}</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="font-bold text-primary text-xs">
                      {formatCurrency(product.costPrice || product.purchasePrice || 0)}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );

  const renderDatePicker = (buttonClassName: string) => (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" className={buttonClassName}>
          <span className="truncate">{format(invoiceDate, "dd MMM yyyy")}</span>
          <CalendarIcon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="end">
        <Calendar
          mode="single"
          selected={invoiceDate}
          onSelect={(date) => date && setInvoiceDate(date)}
          initialFocus
        />
      </PopoverContent>
    </Popover>
  );

  const renderBatchButton = (item: BillingItemRow) => (
    <button
      type="button"
      data-expiry-container
      onClick={() => {
        setOpenExpiryRowId((prev) => (prev === item.itemId ? null : item.itemId));
      }}
      className={cn(
        "flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-md border transition-all cursor-pointer shrink-0 shadow-2xs",
        openExpiryRowId === item.itemId
          ? "bg-primary text-primary-foreground border-primary"
          : !item.trackBatch
            ? "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20"
            : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20"
      )}
      title={
        !item.trackBatch
          ? isBangla ? "ব্যাচ ও মেয়াদ সেটিংস নির্বাচন করুন" : "Set batch & expiry settings"
          : isBangla ? "ব্যাচ ও মেয়াদ সেটিংস দেখুন" : "View batch & expiry settings"
      }
    >
      {!item.trackBatch ? (
        <>
          <Settings className="h-3 w-3" />
          <span>{isBangla ? "সেট" : "Set"}</span>
        </>
      ) : (
        <>
          <Eye className="h-3 w-3" />
          <span>{isBangla ? "ভিউ" : "View"}</span>
        </>
      )}
    </button>
  );

  const renderBatchExpiryPanel = (item: BillingItemRow, className?: string) => (
    <div className={cn("flex flex-wrap items-center gap-4", className)}>
      {/* 1. Track Batch Checkbox inside Settings */}
      <label className="flex items-center gap-1.5 cursor-pointer select-none text-[11px] text-foreground bg-background hover:bg-muted/60 px-2.5 py-1 rounded-md border border-border/60 shadow-xs transition-colors shrink-0">
        <input
          type="checkbox"
          checked={!!item.trackBatch}
          onChange={(e) => {
            const checked = e.target.checked;
            handleRowChange(item.itemId, "trackBatch", checked);
            if (!checked) {
              handleRowChange(item.itemId, "trackExpiry", false);
              handleRowChange(item.itemId, "expiryDate", undefined);
              if (openExpiryRowId === item.itemId) {
                setOpenExpiryRowId(null);
              }
            }
          }}
          className="h-3.5 w-3.5 rounded border-input accent-primary cursor-pointer"
        />
        <span className="font-medium whitespace-nowrap">
          {isBangla ? "ব্যাচ ট্র্যাকিং" : "Track Batch"}
        </span>
      </label>

      {/* 2. Track Expiry Checkbox inside Settings */}
      <label
        className={cn(
          "flex items-center gap-1.5 select-none text-[11px] px-2.5 py-1 rounded-md border border-border/60 shadow-xs transition-colors shrink-0",
          !item.trackBatch
            ? "opacity-50 cursor-not-allowed bg-muted/20 text-muted-foreground"
            : "cursor-pointer text-foreground bg-background hover:bg-muted/60"
        )}
      >
        <input
          type="checkbox"
          checked={!!item.trackExpiry}
          disabled={!item.trackBatch}
          onChange={(e) => {
            if (!item.trackBatch) return;
            const checked = e.target.checked;
            handleRowChange(item.itemId, "trackExpiry", checked);
            if (!checked) {
              handleRowChange(item.itemId, "manufactureDate", undefined);
              handleRowChange(item.itemId, "expiryDate", undefined);
            }
          }}
          className="h-3.5 w-3.5 rounded border-input accent-primary cursor-pointer disabled:cursor-not-allowed"
        />
        <span className="font-medium whitespace-nowrap">
          {isBangla ? "মেয়াদ ট্র্যাকিং" : "Track Expiry"}
        </span>
      </label>

      {/* 4. Expiry Date Calendar */}
      {item.trackExpiry && (
        <div className="flex items-center gap-2 animate-in fade-in duration-150 shrink-0">
          <span className="text-[11px] font-semibold text-foreground whitespace-nowrap">
            {isBangla ? "মেয়াদের তারিখ *" : "Expiry Date *"}
          </span>
          <Input
            type="date"
            value={
              item.expiryDate
                ? new Date(item.expiryDate).toISOString().split("T")[0]
                : ""
            }
            onChange={(e) => {
              const val = e.target.value;
              handleRowChange(
                item.itemId,
                "expiryDate",
                val ? new Date(val) : undefined
              );
            }}
            className={cn(
              "h-7 w-[135px] text-[11px] bg-background border-input px-2 py-0 cursor-pointer shadow-xs",
              !item.expiryDate && "border-amber-500/80 focus-visible:ring-amber-500"
            )}
          />
        </div>
      )}
      {/* 3. Manufacture Date Calendar */}
      {item.trackExpiry && (
        <div className="flex items-center gap-2 animate-in fade-in duration-150 shrink-0">
          <span className="text-[11px] font-medium text-muted-foreground whitespace-nowrap">
            {isBangla ? "উৎপাদনের তারিখ:" : "Mfg Date:"}
          </span>
          <Input
            type="date"
            value={
              item.manufactureDate
                ? new Date(item.manufactureDate).toISOString().split("T")[0]
                : ""
            }
            onChange={(e) => {
              const val = e.target.value;
              handleRowChange(
                item.itemId,
                "manufactureDate",
                val ? new Date(val) : undefined
              );
            }}
            className="h-7 w-[135px] text-[11px] bg-background border-input px-2 py-0 cursor-pointer shadow-xs"
          />
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* ========================================================= */}
      {/* DESKTOP & TABLET VIEW (md and up) - 100% UNCHANGED       */}
      {/* ========================================================= */}
      <div className="hidden md:block space-y-6">
        {/* Top Header Section */}
        <PageHeader
        title={isBangla ? "নতুন ক্রয়" : "New Purchase"}
        showBack
        className="pb-3 border-b border-border/80"
      >
        <Button
          type="button"
          variant="outline"
          onClick={() => setIsAiPanelOpen(!isAiPanelOpen)}
          className={cn(
            "gap-1.5 h-8 px-2.5 rounded-lg border text-xs font-semibold transition-all flex items-center cursor-pointer",
            isAiPanelOpen
              ? "bg-primary/20 text-primary border-primary/40 shadow-xs"
              : "bg-primary/10 text-primary border-primary/20 hover:bg-primary/15",
          )}
        >
          <Sparkles className="h-3.5 w-3.5 text-primary animate-pulse" />
          <span>{isBangla ? "এআই সহকারী" : "AI Assistant"}</span>
        </Button>
      </PageHeader>

      {/* Merged Purchase Information Card */}
      <div className="bg-card dark:bg-zinc-900/20 border border-border rounded-xl p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
          <span className="text-sm font-semibold text-foreground">
            {isBangla ? "ক্রয় সংক্রান্ত তথ্য" : "Purchase Information"}
          </span>
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            <Label className="text-xs font-semibold text-foreground shrink-0 whitespace-nowrap">
              {isBangla ? "তারিখ:" : "Date:"}
            </Label>
            {renderDatePicker("h-8 w-[130px] justify-between text-left font-normal bg-background/50 border-input text-foreground hover:bg-muted text-xs px-2.5 shrink-0")}
          </div>
        </div>

        {/* Single Row on Desktop, 2 Cols on Tablet, 2 Cols on Mobile (Type & Branch share a row) */}
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-10 gap-3 items-start">
          {/* 1. Purchase Item (40% width on desktop) - rendered inside Items card on mobile */}
          <div className="hidden lg:block lg:col-span-4">
            {renderItemSearchField("space-y-1.5 relative")}
          </div>

          {/* 2. Party Name / Phone (30% width on desktop) */}
          <div className="relative space-y-1.5 col-span-2 sm:col-span-2 lg:col-span-3 order-1 lg:order-none">
            <div className="flex items-center justify-between h-5">
              <Label className="text-xs font-semibold text-foreground truncate">
                {isBangla ? "সরবরাহকারী *" : "Supplier Name *"}
              </Label>
              <button
                type="button"
                onClick={() => setIsAddSupplierModalOpen(true)}
                className="text-[11px] font-semibold text-primary hover:underline cursor-pointer flex items-center gap-1 shrink-0"
              >
                + Add New
              </button>
            </div>
            <div className="relative">
              <Input
                value={selectedSupplierName}
                onChange={(e) => {
                  setSupplierSearchQuery(e.target.value);
                  setSelectedSupplierName(e.target.value);
                  if (selectedSupplierId) setSelectedSupplierId("");
                  setShowSupplierSuggestions(true);
                  if (errors.supplier) {
                    setErrors((prev) => {
                      const { supplier, ...rest } = prev;
                      return rest;
                    });
                  }
                }}
                onFocus={() => {
                  if (suppliers && suppliers.length > 0) setShowSupplierSuggestions(true);
                }}
                onBlur={() => {
                  setTimeout(() => setShowSupplierSuggestions(false), 200);
                }}
                placeholder={isBangla ? "নাম / ফোন দিয়ে খুঁজুন..." : "Search supplier / phone"}
                className={cn(
                  "pr-8 h-10 bg-background/50 border-input text-xs w-full",
                  errors.supplier && "border-destructive focus-visible:ring-destructive"
                )}
              />
              <Users className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />

              {showSupplierSuggestions && (
                <div className="absolute z-50 left-0 right-0 top-full mt-1 w-full bg-card border border-border rounded-lg shadow-xl max-h-60 overflow-y-auto divide-y divide-border">
                  {suppliers.length === 0 ? (
                    <div className="p-3 text-center text-xs text-muted-foreground">
                      {isBangla ? "কোনো সরবরাহকারী নেই" : "No suppliers found"}
                    </div>
                  ) : (
                    suppliers.map((supplier: any) => (
                      <button
                        key={supplier.id}
                        type="button"
                        className="w-full text-left p-2.5 hover:bg-muted/80 text-xs transition-colors flex justify-between cursor-pointer"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setSelectedSupplierId(supplier.id);
                          setSelectedSupplierName(supplier.name);
                          setSupplierSearchQuery("");
                          setShowSupplierSuggestions(false);
                          if (errors.supplier) {
                            setErrors((prev) => {
                              const { supplier, ...rest } = prev;
                              return rest;
                            });
                          }
                        }}
                      >
                        <span className="font-semibold text-foreground truncate max-w-[180px]">
                          {supplier.name}
                        </span>
                        {supplier.phone && (
                          <span className="text-[10px] text-muted-foreground">
                            {supplier.phone}
                          </span>
                        )}
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
            {errors.supplier && (
              <p className="text-[10px] text-destructive font-medium flex items-center gap-1 mt-1">
                <AlertCircle className="h-3 w-3 shrink-0" />
                <span>{errors.supplier}</span>
              </p>
            )}
          </div>

          {/* Date (small devices only) */}
          <div className="space-y-1.5 col-span-2 sm:col-span-2 lg:hidden order-2 lg:order-none">
            <div className="flex items-center h-5">
              <Label className="text-xs font-semibold text-foreground truncate">
                {isBangla ? "তারিখ" : "Date"}
              </Label>
            </div>
            {renderDatePicker("h-10 w-full justify-between text-left font-normal bg-background/50 border-input text-foreground hover:bg-muted text-xs px-2.5")}
          </div>

          {/* 3. Purchase Type */}
          <div className="space-y-1.5 col-span-1 sm:col-span-1 lg:col-span-1 order-3 lg:order-none">
            <div className="flex items-center h-5">
              <Label className="text-xs font-semibold text-foreground truncate">
                {isBangla ? "প্রকার" : "Type"}
              </Label>
            </div>
            <Select
              value={purchaseType}
              onValueChange={(val) => {
                setPurchaseType(val);
                setErrors((prev) => {
                  const { branch, warehouse, ...rest } = prev;
                  return rest;
                });
                if (val === "warehouse" && !warehouseId && warehousesList.length > 0) {
                  setWarehouseId(String(warehousesList[0].id));
                }
              }}
            >
              <SelectTrigger className="h-10 bg-background/50 border-input text-xs w-full px-2">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="in_store">{isBangla ? "ইন স্টোর" : "In Store"}</SelectItem>
                <SelectItem value="warehouse">{isBangla ? "ওয়্যারহাউস" : "Warehouse"}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* 4. Branch / Warehouse (20% width on desktop) */}
          <div className="space-y-1.5 col-span-1 sm:col-span-1 lg:col-span-2 order-4 lg:order-none">
            {purchaseType === "warehouse" ? (
              <>
                <div className="flex items-center h-5">
                  <Label className="text-xs font-semibold text-foreground truncate">
                    {isBangla ? "ওয়্যারহাউস *" : "Warehouse *"}
                  </Label>
                </div>
                <Select
                  value={warehouseId}
                  onValueChange={(val) => {
                    setWarehouseId(val);
                    if (errors.warehouse) {
                      setErrors((prev) => {
                        const { warehouse, ...rest } = prev;
                        return rest;
                      });
                    }
                  }}
                >
                  <SelectTrigger className={cn("h-10 bg-background/50 border-input text-xs w-full", errors.warehouse && "border-destructive focus:ring-destructive")}>
                    <SelectValue placeholder={isBangla ? "ওয়্যারহাউস নির্বাচন করুন" : "Select Warehouse"} />
                  </SelectTrigger>
                  <SelectContent>
                    {warehousesList.map((w: any) => (
                      <SelectItem key={w.id} value={String(w.id)}>
                        {w.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.warehouse && (
                  <p className="text-[10px] text-destructive font-medium flex items-center gap-1 mt-1">
                    <AlertCircle className="h-3 w-3 shrink-0" />
                    <span>{errors.warehouse}</span>
                  </p>
                )}
              </>
            ) : (
              <>
                <div className="flex items-center h-5">
                  <Label className="text-xs font-semibold text-foreground truncate">
                    {isBangla ? "শাখা *" : "Branch *"}
                  </Label>
                </div>
                <Select
                  value={activeBranch?.id ? String(activeBranch.id) : undefined}
                  onValueChange={(selectedId) => {
                    setSelectedBranchId(selectedId);
                    if (errors.branch) {
                      setErrors((prev) => {
                        const { branch, ...rest } = prev;
                        return rest;
                      });
                    }
                  }}
                >
                  <SelectTrigger className={cn("h-10 bg-background/50 border-input text-xs w-full", errors.branch && "border-destructive focus:ring-destructive")}>
                    <SelectValue placeholder={isBangla ? "শাখা নির্বাচন করুন" : "Select Branch"} />
                  </SelectTrigger>
                  <SelectContent>
                    {brnaches.map((b: any) => (
                      <SelectItem key={b.id} value={String(b.id)}>
                        {b.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.branch && (
                  <p className="text-[10px] text-destructive font-medium flex items-center gap-1 mt-1">
                    <AlertCircle className="h-3 w-3 shrink-0" />
                    <span>{errors.branch}</span>
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Main Responsive Grid layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Form Content (9 Columns wide on Desktop) */}
        <div className="col-span-1 lg:col-span-9 space-y-6">
          {/* Billing Items Table */}
          <div className="bg-card dark:bg-zinc-900/20 border border-border rounded-xl p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between border-b border-border pb-2.5">
              <span className="text-sm font-semibold text-foreground">
                {isBangla ? "পণ্য ও মূল্য নির্ধারণ" : "Items & Pricing"}
              </span>
            </div>

            {/* Purchase Item search (small devices only) */}
            <div className="lg:hidden">
              {renderItemSearchField("space-y-1.5 relative")}
            </div>

            <div className="hidden lg:block overflow-x-auto border border-border/60 rounded-lg">
              <table className="w-full text-left text-xs border-collapse min-w-[760px]">
                <thead>
                  <tr className="bg-muted/40 dark:bg-muted/20 text-muted-foreground border-b border-border/80 font-semibold">
                    <th className="px-3 py-3 w-[4%] text-center">#</th>
                    <th className="px-3 py-3 w-[30%]">{isBangla ? "পণ্য বা ডেসক্রিপশন *" : "Item *"}</th>
                    <th className="px-3 py-3 w-[12%] text-center">{isBangla ? "ব্যাচ ট্র্যাকিং" : "Track Batch"}</th>
                    <th className="px-3 py-3 w-[8%] text-center">{isBangla ? "স্টক" : "Stock"}</th>
                    <th className="px-3 py-3 w-[10%] text-center">{isBangla ? "পরিমাণ *" : "Qty *"}</th>
                    <th className="px-3 py-3 w-[11%] text-center">{isBangla ? "ক্রয় মূল্য / দর *" : "Rate *"}</th>
                    <th className="px-3 py-3 w-[8%] text-center">{isBangla ? "ট্যাক্স (%)" : "Tax (%)"}</th>
                    <th className="px-3 py-3 w-[12%] text-center">{isBangla ? "মোট" : "Amount"}</th>
                    <th className="px-3 py-3 w-[5%] text-center"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {selectedItems.filter((i) => i.itemId).length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-12 text-center text-muted-foreground text-xs">
                        <div className="h-10 w-10 rounded-full bg-muted/60 flex items-center justify-center mx-auto text-muted-foreground mb-2">
                          <Package className="h-5 w-5" />
                        </div>
                        <p className="font-semibold text-foreground text-xs mb-1">
                          {isBangla ? "কোনো পণ্য যোগ করা হয়নি" : "No items added yet"}
                        </p>
                        <p className="text-[11px] text-muted-foreground mx-auto">
                          {isBangla
                            ? "উপরের সার্চ বক্স থেকে পণ্য সার্চ বা বারকোড স্ক্যান করে এই ক্রয়ে যুক্ত করুন।"
                            : "Search or scan products from the search box above to add them to this purchase."}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    selectedItems
                      .filter((i) => i.itemId)
                      .map((item, idx) => (
                      <Fragment key={item.itemId}>
                        <tr className="hover:bg-muted/30 dark:hover:bg-muted/10 transition-colors">
                          <td className="px-3 py-3 font-semibold text-amber-500/80 align-middle text-center">
                            {idx + 1}
                          </td>

                          {/* Product Image, Fixed Width Name with Truncate & Tooltip, SKU */}
                          <td className="px-3 py-3 align-middle">
                            <div className="flex items-center gap-3">
                              {item.imageUrl ? (
                                <img
                                  src={item.imageUrl}
                                  alt={item.itemName}
                                  className="h-8 w-8 rounded object-cover border border-border/80 shrink-0"
                                />
                              ) : (
                                <div className="h-8 w-8 rounded bg-muted flex items-center justify-center border border-border/60 shrink-0">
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
                                      {item.itemName || "—"}
                                    </p>
                                  </TooltipTrigger>
                                  {item.itemName && (
                                    <TooltipContent side="top" className="max-w-[250px]">
                                      <p className="text-xs">{item.itemName}</p>
                                    </TooltipContent>
                                  )}
                                </Tooltip>
                                {item.sku && (
                                  <p className="text-[10px] text-muted-foreground mt-0.5 font-mono truncate">
                                    SKU: {item.sku}
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Track Batch Set / View Column */}
                          <td className="px-3 py-3 align-middle text-center">
                            <div className="flex items-center justify-center">
                              {renderBatchButton(item)}
                            </div>
                          </td>

                          {/* Stock */}
                          <td className="px-3 py-3 align-middle text-center text-muted-foreground font-medium">
                            {item.currentStock} {item.unit}
                          </td>

                          {/* Quantity */}
                          <td className="px-3 py-3 align-middle">
                            <Input
                              type="number"
                              value={item.quantity || ""}
                              onChange={(e) => handleRowChange(item.itemId, "quantity", e.target.value)}
                              className="h-8 text-center bg-background/50 border-input text-xs font-semibold"
                              min="1"
                            />
                          </td>

                          {/* Rate */}
                          <td className="px-3 py-3 align-middle">
                            <Input
                              type="number"
                              value={item.unitCost || ""}
                              onChange={(e) => handleRowChange(item.itemId, "unitCost", e.target.value)}
                              className="h-8 text-right bg-background/50 border-input text-xs font-semibold"
                              min="0"
                            />
                          </td>

                          {/* Tax % */}
                          <td className="px-3 py-3 align-middle">
                            <Input
                              type="number"
                              value={item.taxPercent || ""}
                              onChange={(e) => handleRowChange(item.itemId, "taxPercent", e.target.value)}
                              placeholder="0%"
                              className="h-8 text-right bg-background/50 border-input text-xs"
                              min="0"
                            />
                          </td>

                          {/* Row Total */}
                          <td className="px-3 py-3 align-middle">
                            <Input
                              type="number"
                              value={item.total || ""}
                              onChange={(e) => handleRowChange(item.itemId, "total", e.target.value)}
                              className="h-8 text-right bg-background/50 border-input text-xs font-bold text-primary font-mono"
                              min="0"
                            />
                          </td>

                          {/* Delete Action */}
                          <td className="px-3 py-3 align-middle text-right">
                            <button
                              type="button"
                              onClick={() => removeItemRow(item.itemId)}
                              className="text-muted-foreground hover:text-rose-500 transition-colors p-1 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>

                        {/* Conditional Expiry & Batch Settings Sub-Row */}
                        {openExpiryRowId === item.itemId && (
                          <tr
                            data-expiry-container
                            className="bg-muted/25 dark:bg-muted/15 border-b border-border/50 animate-in fade-in duration-150"
                          >
                            <td colSpan={9} className="px-4 py-2 text-xs">
                              {renderBatchExpiryPanel(item, "pl-7")}
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile Items Cards */}
            <div className="lg:hidden space-y-3">
              {selectedItems.filter((i) => i.itemId).length === 0 ? (
                <div className="border border-border/60 rounded-lg px-4 py-12 text-center text-muted-foreground text-xs">
                  <div className="h-10 w-10 rounded-full bg-muted/60 flex items-center justify-center mx-auto text-muted-foreground mb-2">
                    <Package className="h-5 w-5" />
                  </div>
                  <p className="font-semibold text-foreground text-xs mb-1">
                    {isBangla ? "কোনো পণ্য যোগ করা হয়নি" : "No items added yet"}
                  </p>
                  <p className="text-[11px] text-muted-foreground mx-auto">
                    {isBangla
                      ? "উপরের সার্চ বক্স থেকে পণ্য সার্চ বা বারকোড স্ক্যান করে এই ক্রয়ে যুক্ত করুন।"
                      : "Search or scan products from the search box above to add them to this purchase."}
                  </p>
                </div>
              ) : (
                selectedItems
                  .filter((i) => i.itemId)
                  .map((item, idx) => (
                    <div
                      key={item.itemId}
                      className="border border-border/60 rounded-lg p-3 space-y-3 bg-muted/20 dark:bg-background/30"
                    >
                      {/* Header: image, name, sku, stock, delete */}
                      <div className="flex items-start gap-3">
                        <span className="text-xs font-semibold text-amber-500/80 mt-0.5 shrink-0">
                          {idx + 1}
                        </span>
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.itemName}
                            className="h-10 w-10 rounded object-cover border border-border/80 shrink-0"
                          />
                        ) : (
                          <div className="h-10 w-10 rounded bg-muted flex items-center justify-center border border-border/60 shrink-0">
                            <Image
                              src="/images/image.png"
                              width={40}
                              height={40}
                              alt="Image"
                              className="h-6 w-6 text-muted-foreground/60"
                            />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-foreground text-xs leading-tight break-words">
                            {item.itemName || "—"}
                          </p>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-[10px] text-muted-foreground">
                            {item.sku && (
                              <span className="font-mono">SKU: {item.sku}</span>
                            )}
                            <span>
                              {isBangla ? "স্টক" : "Stock"}: {item.currentStock} {item.unit}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItemRow(item.itemId)}
                          className="text-muted-foreground hover:text-rose-500 transition-colors p-1 cursor-pointer shrink-0"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      {/* Editable fields */}
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="space-y-1">
                          <Label className="text-[10px] font-semibold text-muted-foreground">
                            {isBangla ? "পরিমাণ *" : "Qty *"}
                          </Label>
                          <Input
                            type="number"
                            value={item.quantity || ""}
                            onChange={(e) => handleRowChange(item.itemId, "quantity", e.target.value)}
                            className="h-9 text-center bg-background/50 border-input text-xs font-semibold"
                            min="1"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[10px] font-semibold text-muted-foreground">
                            {isBangla ? "ক্রয় মূল্য / দর *" : "Rate *"}
                          </Label>
                          <Input
                            type="number"
                            value={item.unitCost || ""}
                            onChange={(e) => handleRowChange(item.itemId, "unitCost", e.target.value)}
                            className="h-9 text-right bg-background/50 border-input text-xs font-semibold"
                            min="0"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[10px] font-semibold text-muted-foreground">
                            {isBangla ? "ট্যাক্স (%)" : "Tax (%)"}
                          </Label>
                          <Input
                            type="number"
                            value={item.taxPercent || ""}
                            onChange={(e) => handleRowChange(item.itemId, "taxPercent", e.target.value)}
                            placeholder="0%"
                            className="h-9 text-right bg-background/50 border-input text-xs"
                            min="0"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[10px] font-semibold text-muted-foreground">
                            {isBangla ? "মোট" : "Amount"}
                          </Label>
                          <Input
                            type="number"
                            value={item.total || ""}
                            onChange={(e) => handleRowChange(item.itemId, "total", e.target.value)}
                            className="h-9 text-right bg-background/50 border-input text-xs font-bold text-primary font-mono"
                            min="0"
                          />
                        </div>
                      </div>

                      {/* Batch & expiry */}
                      <div className="flex items-center justify-between border-t border-border/60 pt-2.5">
                        <span className="text-[11px] font-semibold text-foreground">
                          {isBangla ? "ব্যাচ / মেয়াদ" : "Batch / Expiry"}
                        </span>
                        {renderBatchButton(item)}
                      </div>

                      {openExpiryRowId === item.itemId && (
                        <div
                          data-expiry-container
                          className="bg-muted/25 dark:bg-muted/15 border border-border/50 rounded-lg p-2.5 animate-in fade-in duration-150"
                        >
                          {renderBatchExpiryPanel(item)}
                        </div>
                      )}
                    </div>
                  ))
              )}
            </div>

            {errors.items && <p className="text-[10px] text-destructive font-medium">{errors.items}</p>}
          </div>

          {/* Notes & Invoice Image Upload */}
          <div className="bg-card dark:bg-zinc-900/20 border border-border rounded-xl p-5 space-y-4 shadow-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Remarks/Notes */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-foreground">
                  {isBangla ? "মন্তব্য বা বিশেষ নির্দেশনা" : "Remarks or Special Notes"}
                </Label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={isBangla ? "অতিরিক্ত বিবরণ লিখুন..." : "Enter additional purchase remarks..."}
                  className="h-32 bg-background/50 border-input resize-none text-xs"
                />
              </div>

              {/* Invoice Image Upload */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-foreground">
                  {isBangla ? "ইনভয়েস বা রসিদের ছবি" : "Invoice / Receipt Image"}
                </Label>
                {invoiceImagePreview ? (
                  <div className="relative h-32 w-full rounded-lg border border-border bg-background/50 overflow-hidden flex items-center justify-center group">
                    <img
                      src={invoiceImagePreview}
                      alt="Invoice preview"
                      className="h-full w-full object-contain p-1"
                    />
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={handleRemoveInvoiceImage}
                        className="p-2 bg-rose-500 hover:bg-rose-600 text-white rounded-full transition-colors cursor-pointer shadow-xs"
                        title={isBangla ? "মুছে ফেলুন" : "Remove Image"}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <label className="h-32 w-full rounded-lg border-2 border-dashed border-input hover:border-primary/60 bg-muted/20 hover:bg-muted/40 dark:bg-background/30 dark:hover:bg-background/50 flex flex-col items-center justify-center cursor-pointer transition-colors p-4 text-center">
                    <Upload className="h-6 w-6 text-muted-foreground mb-1.5" />
                    <span className="text-xs font-semibold text-foreground">
                      {isBangla ? "ইনভয়েস ছবি আপলোড করুন" : "Upload Invoice Image"}
                    </span>
                    <span className="text-[10px] text-muted-foreground mt-0.5">
                      PNG, JPG, WEBP ({isBangla ? "সর্বোচ্চ ৫ মেগাবাইট" : "Max 5MB"})
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleInvoiceImageUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Section: Purchase Summary Sticky Panel */}
        <div className="col-span-1 lg:col-span-3 lg:sticky lg:top-6 space-y-6">
          <div className="bg-card dark:bg-zinc-900/20 border border-border rounded-xl p-5 space-y-4 shadow-xs">
            <h3 className="text-sm font-semibold text-foreground border-b border-border pb-2">
              {isBangla ? "ক্রয় সারাংশ" : "Purchase Summary"}
            </h3>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between items-center text-muted-foreground">
                <span>{isBangla ? "আইটেম উপমোট" : "Item Subtotal"}</span>
                <span className="font-semibold text-foreground">{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between items-center text-muted-foreground">
                <span>{isBangla ? "আইটেম ট্যাক্স" : "Item Tax"}</span>
                <span className="font-semibold text-foreground">+{formatCurrency(itemTax)}</span>
              </div>

              {/* Shipping Cost Input */}
              {/* <div className="flex justify-between items-center text-muted-foreground">
                <span>{isBangla ? "পরিবহন খরচ" : "Shipping Cost"}</span>
                <div className="relative w-28 flex items-center">
                  <span className="absolute left-2 text-[10px] font-medium text-muted-foreground">Tk.</span>
                  <Input
                    type="number"
                    value={shippingCost || ""}
                    onChange={(e) => setShippingCost(parseFloat(e.target.value) || 0)}
                    placeholder="0"
                    className="h-8 text-right pl-6 bg-background/50 border-input text-xs text-foreground font-semibold"
                    min="0"
                  />
                </div>
              </div> */}

              {/* Additional Charges Input */}
              {/* <div className="flex justify-between items-center text-muted-foreground">
                <span>{isBangla ? "অন্যান্য খরচ" : "Additional Charges"}</span>
                <div className="relative w-28 flex items-center">
                  <span className="absolute left-2 text-[10px] font-medium text-muted-foreground">Tk.</span>
                  <Input
                    type="number"
                    value={additionalCharges || ""}
                    onChange={(e) => setAdditionalCharges(parseFloat(e.target.value) || 0)}
                    placeholder="0"
                    className="h-8 text-right pl-6 bg-background/50 border-input text-xs text-foreground font-semibold"
                    min="0"
                  />
                </div>
              </div> */}

              {/* Grand Total output */}
              <div className="flex justify-between items-center border-t border-border pt-3 text-sm font-bold">
                <span className="text-foreground">{isBangla ? "সর্বমোট" : "Grand Total"}</span>
                <span className="text-primary text-base">{formatCurrency(grandTotal)}</span>
              </div>
                 {/* Payment Info Section */}
          <div className="">
            <div className="flex items-center justify-end gap-2 border-b border-border pb-2.5">
              {/* <span className="text-sm font-semibold text-foreground">
                {isBangla ? "পেমেন্ট তথ্য" : "Payment Information"}
              </span> */}
              
              <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg border border-border bg-muted/60 dark:bg-muted/30">
                <Label htmlFor="split-mode" className="text-xs font-semibold text-foreground cursor-pointer select-none">
                  {isBangla ? "একাধিক পদ্ধতি ব্যবহার করুন" : "Split across multiple methods"}
                </Label>
                <Switch
                  id="split-mode"
                  checked={splitMode}
                  onCheckedChange={toggleSplitMode}
                  className="cursor-pointer data-[state=unchecked]:bg-slate-300 dark:data-[state=unchecked]:bg-slate-700 data-[state=checked]:bg-primary border border-slate-400/50 dark:border-slate-600"
                />
              </div>
            </div>

            <div className="space-y-4">
              {(() => {
                const activePayment = splitMode
                  ? payments.find(p => p.method === activeSplitMethod) || payments[0]
                  : payments[0];
                
                if (!activePayment) return null;
                const p = activePayment;
                const otherPaymentsTotal = payments
                  .filter((pay) => pay.id !== p.id)
                  .reduce((sum, pay) => sum + (pay.amount || 0), 0);
                const maxAllowedForActive = Math.max(0, parseFloat((grandTotal - otherPaymentsTotal).toFixed(2)));

                return (
                  <div key={p.id} className="bg-muted/20 dark:bg-background/30 p-4 border border-border/60 rounded-xl transition-colors">
                    {/* Method chips */}
                    <div className="grid grid-cols-3 gap-2 mb-3">
                      {METHODS.map((m) => {
                        const Icon = m.icon;
                        const active = splitMode ? activeSplitMethod === m.id : p.method === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              setPaymentWarning(null);
                              const firstMatch = accounts.find(
                                (a: any) => a.type === m.id,
                              );
                              if (splitMode) {
                                setActiveSplitMethod(m.id);
                                const splitRow = payments.find(
                                  (pay) => pay.method === m.id,
                                );
                                if (splitRow && !splitRow.accountId && firstMatch) {
                                  handlePaymentFieldChange(
                                    splitRow.id,
                                    "accountId",
                                    firstMatch.id,
                                  );
                                }
                              } else {
                                handlePaymentFieldChange(p.id, "method", m.id);
                                handlePaymentFieldChange(
                                  p.id,
                                  "accountId",
                                  firstMatch?.id || "",
                                );
                              }
                            }}
                            className={cn(
                              "flex flex-col items-center gap-1.5 py-3 rounded-xl border transition-all cursor-pointer",
                              active ? cn(m.bgClass, m.borderClass) : "border-border/60 bg-transparent hover:bg-muted/30"
                            )}
                          >
                            <Icon size={18} className={active ? m.colorClass : "text-muted-foreground"} strokeWidth={2} />
                            <span
                              className={cn(
                                "text-[10px] font-medium leading-tight text-center",
                                active ? m.colorClass : "text-muted-foreground"
                              )}
                            >
                              {m.label}
                              {splitMode && (() => {
                                const splitP = payments.find(pay => pay.method === m.id);
                                return splitP && splitP.amount > 0 ? (
                                  <span className="block mt-0.5 font-bold text-foreground text-[11px]">
                                    Tk.{splitP.amount}
                                  </span>
                                ) : null;
                              })()}
                            </span>
                          </button>
                        );
                      })}
                    </div>



                    {/* Common Amount Input (Rendered alone if method is somehow missing, though should be covered below) */}
                    {!["cash", "bank", "mobile_banking"].includes(p.method) && (
                      <div className="mb-3">
                        <div className="flex items-center bg-background/50 rounded-xl border border-border/60 px-3.5 py-2 focus-within:border-primary">
                          <span className="text-muted-foreground text-sm mr-1.5">{"\u09F3"}</span>
                          <input
                            type="number"
                            min={0}
                            max={maxAllowedForActive}
                            step="any"
                            value={p.amount || ""}
                            onChange={(e) => handlePaymentFieldChange(p.id, "amount", parseFloat(e.target.value) || 0)}
                            className="bg-transparent text-foreground text-sm font-mono outline-none w-full"
                            placeholder={isBangla ? "পরিমাণ" : "Amount"}
                          />
                        </div>
                      </div>
                    )}

                    {/* Fields for Cash */}
                    {p.method === "cash" && (
                      <div className="mb-3">
                        <div className="flex items-center bg-background/50 rounded-xl border border-border/60 px-3.5 py-2 focus-within:border-primary">
                          <span className="text-muted-foreground text-sm mr-1.5">{"\u09F3"}</span>
                          <input
                            type="number"
                            min={0}
                            max={maxAllowedForActive}
                            step="any"
                            value={p.amount || ""}
                            onKeyDown={(e) => {
                              if (e.key === "-" || e.key === "e" || e.key === "E") {
                                e.preventDefault();
                              }
                            }}
                            onChange={(e) => handlePaymentFieldChange(p.id, "amount", parseFloat(e.target.value) || 0)}
                            className="bg-transparent text-foreground text-sm font-mono outline-none w-full"
                            placeholder={isBangla ? "পরিমাণ" : "Amount"}
                          />
                        </div>
                      </div>
                    )}

                    {/* Fields for Bank */}
                    {p.method === "bank" && (() => {
                      const bankAccounts = accounts.filter((a: any) => a.type === "bank");
                      if (bankAccounts.length === 0) {
                        return (
                          <div className="w-full rounded-xl border border-dashed border-border bg-muted/40 p-3 mb-3 flex flex-col items-center justify-center text-center gap-2">
                            <p className="text-xs text-muted-foreground">
                              {isBangla
                                ? "কোনো ব্যাংক অ্যাকাউন্ট পাওয়া যায়নি"
                                : "No bank account found"}
                            </p>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => router.push("/finance/banks")}
                              className="h-8 px-3 rounded-lg border-primary/50 bg-primary/5 hover:bg-primary/10 text-primary text-xs font-semibold cursor-pointer gap-1.5"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              <span>{isBangla ? "ব্যাংক যোগ করুন" : "Add Bank"}</span>
                            </Button>
                          </div>
                        );
                      }
                      const selectedBankId = bankAccounts.some((a: any) => a.id === p.accountId)
                        ? p.accountId
                        : bankAccounts[0]?.id || "";
                      return (
                        <div className="grid grid-cols-2 gap-3 mb-3">
                          <div className="flex items-center bg-background/50 rounded-xl border border-border/60 px-3.5 py-2 focus-within:border-primary">
                            <span className="text-muted-foreground text-sm mr-1.5">{"\u09F3"}</span>
                            <input
                              type="number"
                              min={0}
                              max={maxAllowedForActive}
                              step="any"
                              value={p.amount || ""}
                              onKeyDown={(e) => {
                                if (e.key === "-" || e.key === "e" || e.key === "E") {
                                  e.preventDefault();
                                }
                              }}
                              onChange={(e) => handlePaymentFieldChange(p.id, "amount", parseFloat(e.target.value) || 0)}
                              className="bg-transparent text-foreground text-sm font-mono outline-none w-full"
                              placeholder={isBangla ? "পরিমাণ" : "Amount"}
                            />
                          </div>
                          <Select
                            value={selectedBankId}
                            onValueChange={(val) => handlePaymentFieldChange(p.id, "accountId", val)}
                          >
                            <SelectTrigger className="h-10 text-xs bg-background/50 border-input w-full rounded-xl">
                              <SelectValue placeholder={isBangla ? "অ্যাকাউন্ট নির্বাচন করুন" : "Select Account"} />
                            </SelectTrigger>
                            <SelectContent>
                              {bankAccounts.map((acc: any) => (
                                <SelectItem key={acc.id} value={acc.id}>
                                  {acc.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      );
                    })()}

                    {/* Fields for Mobile Banking */}
                    {p.method === "mobile_banking" && (() => {
                      const mobileAccounts = accounts.filter((a: any) => a.type === "mobile_banking");
                      if (mobileAccounts.length === 0) {
                        return (
                          <div className="w-full rounded-xl border border-dashed border-border bg-muted/40 p-3 mb-3 flex flex-col items-center justify-center text-center gap-2">
                            <p className="text-xs text-muted-foreground">
                              {isBangla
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
                              <span>{isBangla ? "মোবাইল ব্যাংকিং যোগ করুন" : "Add Mobile Banking"}</span>
                            </Button>
                          </div>
                        );
                      }
                      const selectedMobileId = mobileAccounts.some((a: any) => a.id === p.accountId)
                        ? p.accountId
                        : mobileAccounts[0]?.id || "";
                      return (
                        <div className="grid grid-cols-2 gap-3 mb-3">
                          <Select
                            value={selectedMobileId}
                            onValueChange={(val) => handlePaymentFieldChange(p.id, "accountId", val)}
                          >
                            <SelectTrigger className="h-10 text-xs bg-background/50 border-input w-full rounded-xl">
                              <SelectValue placeholder={isBangla ? "অ্যাকাউন্ট নির্বাচন করুন" : "Select Account"} />
                            </SelectTrigger>
                            <SelectContent>
                              {mobileAccounts.map((acc: any) => (
                                <SelectItem key={acc.id} value={acc.id}>
                                  {acc.name} (Tk.{acc.balance})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <div className="flex items-center bg-background/50 rounded-xl border border-border/60 px-3.5 py-2 focus-within:border-primary h-10">
                            <span className="text-muted-foreground text-sm mr-1.5">{"\u09F3"}</span>
                            <input
                              type="number"
                              min={0}
                              max={maxAllowedForActive}
                              step="any"
                              value={p.amount || ""}
                              onKeyDown={(e) => {
                                if (e.key === "-" || e.key === "e" || e.key === "E") {
                                  e.preventDefault();
                                }
                              }}
                              onChange={(e) => handlePaymentFieldChange(p.id, "amount", parseFloat(e.target.value) || 0)}
                              className="bg-transparent text-foreground text-sm font-mono outline-none w-full"
                              placeholder={isBangla ? "পরিমাণ" : "Amount"}
                            />
                          </div>
                          <input
                            type="text"
                            value={p.transactionId}
                            onChange={(e) => handlePaymentFieldChange(p.id, "transactionId", e.target.value)}
                            placeholder={isBangla ? "লেনদেন আইডি" : "TXN ID (optional)"}
                            className="w-full h-10 bg-background/50 rounded-xl border border-border/60 px-3.5 py-2.5 text-foreground text-xs outline-none placeholder:text-muted-foreground focus:border-primary"
                          />
                          <input
                            type="text"
                            value={p.reference}
                            onChange={(e) => handlePaymentFieldChange(p.id, "reference", e.target.value)}
                            placeholder={isBangla ? "রেফারেন্স" : "Ref no (optional)"}
                            className="w-full h-10 bg-background/50 rounded-xl border border-border/60 px-3.5 py-2.5 text-foreground text-xs outline-none placeholder:text-muted-foreground focus:border-primary"
                          />
                        </div>
                      );
                    })()}

                    {/* Warning below payment method */}
                    {currentWarning && (
                      <div className="flex items-center gap-1.5 text-[11px] text-amber-500 dark:text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1.5 rounded-lg mt-1 animate-in fade-in duration-150">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{currentWarning}</span>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
            
            {errors.payments && <p className="text-[10px] text-destructive font-medium">{errors.payments}</p>}
          </div>
              {splitMode && payments.some(p => p.amount > 0) && (
                <div className="pt-2 pb-1 space-y-1.5">
                  {payments.filter(p => p.amount > 0).map((p) => {
                    const methodLabel = METHODS.find(m => m.id === p.method)?.label || p.method;
                    const accountName = accounts.find((a: any) => String(a.id) === String(p.accountId))?.name;
                    return (
                      <div key={p.id} className="flex justify-between items-center text-xs text-muted-foreground">
                        <span>{methodLabel} {accountName ? `(${accountName})` : ''}</span>
                        <span>{formatCurrency(p.amount)}</span>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex justify-between items-center text-muted-foreground pt-1.5 border-t border-border/40 mt-1.5">
                <span>{isBangla ? "পরিশোধিত" : "Paid Amount"}</span>
                <span className="font-bold text-foreground">{formatCurrency(totalPaid)}</span>
              </div>

              {due > 0 && (
                <div className="flex justify-between items-center text-rose-500 font-bold">
                  <span>{isBangla ? "বাকি পরিমাণ" : "Due Amount"}</span>
                  <span>{formatCurrency(due)}</span>
                </div>
              )}

              {changeReturned > 0 && (
                <div className="flex justify-between items-center text-blue-500 font-bold">
                  <span>{isBangla ? "ফেরত (Change)" : "Change Return"}</span>
                  <span>{formatCurrency(changeReturned)}</span>
                </div>
              )}
            </div>

            {/* ONLY Complete Purchase & Cancel Buttons */}
            <div className="space-y-2 pt-3 border-t border-border">
              <Button
                type="button"
                onClick={handleSubmitWithStatus}
                disabled={isPending}
                className="w-full h-10 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold flex items-center justify-center gap-1.5 cursor-pointer text-xs"
              >
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-white" />
                    <span>{isBangla ? "সংরক্ষণ হচ্ছে..." : "Saving..."}</span>
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" />
                    <span>{isBangla ? "ক্রয় সম্পন্ন করুন" : "Complete Purchase"}</span>
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant="ghost"
                onClick={() => router.back()}
                className="w-full h-9 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
              >
                {isBangla ? "বাতিল করুন" : "Cancel"}
              </Button>
            </div>
          </div>

        </div>
      </div>
      </div>
      {/* ========================================================= */}
      {/* END DESKTOP & TABLET VIEW                                */}
      {/* ========================================================= */}

      {/* ========================================================= */}
      {/* MOBILE VIEW (< md) - MULTI-STEP FLOW                      */}
      {/* ========================================================= */}
      <div className="md:hidden pb-36 space-y-3.5">
        {mobileStep === 1 && (
          <>
            {/* Mobile Header: BackButton + Title */}
            <PageHeader
              title={isBangla ? "নতুন ক্রয়" : "New Purchase"}
              showBack
              fallbackHref="/purchases"
            />

            {/* Quick Top Bar: Supplier, Date & Store/Warehouse Chips */}
            <div className="grid grid-cols-1 gap-2 pt-1">
              <div className="flex items-center justify-between gap-2 border-b border-border/40 pb-2 text-xs">
                {/* Supplier Chip */}
                <button
                  type="button"
                  onClick={() => setIsMobileSupplierModalOpen(true)}
                  className="flex-1 flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-card border border-border/70 hover:bg-muted/60 transition-colors text-foreground font-medium text-left shadow-2xs min-w-0"
                >
                  <User className="h-4 w-4 text-primary shrink-0" />
                  <span className="truncate flex-1">
                    {activeSupplier?.name || (isBangla ? "সরবরাহকারী নির্বাচন" : "Select Supplier")}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                </button>

                {/* Date Picker Chip */}
                <Popover>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-card border border-border/70 hover:bg-muted/60 transition-colors text-foreground text-xs font-medium shadow-2xs shrink-0"
                    >
                      <CalendarIcon className="h-3.5 w-3.5 text-primary shrink-0" />
                      <span>{format(invoiceDate, "dd MMM yyyy")}</span>
                    </button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="end">
                    <Calendar
                      mode="single"
                      selected={invoiceDate}
                      onSelect={(date) => date && setInvoiceDate(date)}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              {/* Destination Chip (Store or Warehouse) */}
              <div className="flex items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setIsMobileStoreModalOpen(true)}
                  className="flex-1 flex items-center justify-between px-3 py-2 rounded-xl bg-card border border-border/60 hover:bg-muted/50 transition-colors text-muted-foreground text-left"
                >
                  <div className="flex items-center gap-2 truncate">
                    <Building2 className="h-3.5 w-3.5 text-primary shrink-0" />
                    <span className="text-[11px] font-medium text-foreground truncate">
                      {purchaseType === "warehouse"
                        ? (warehousesList.find((w: any) => String(w.id) === String(warehouseId))?.name || (isBangla ? "ওয়্যারহাউস নির্বাচন করুন" : "Warehouse"))
                        : (activeBranch?.name || (isBangla ? "ইন-স্টোর শাখা" : "In-Store Branch"))}
                    </span>
                  </div>
                  <span className="text-[10px] text-primary font-semibold shrink-0">
                    {isBangla ? "পরিবর্তন" : "Change"}
                  </span>
                </button>
              </div>
            </div>

            {/* Selected Products Section */}
            <div className="bg-card border border-border/70 rounded-2xl p-4 shadow-xs space-y-3.5">
              <div className="flex items-center justify-between pb-2.5 border-b border-border/50">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-sm text-foreground">
                    {isBangla ? "নির্বাচিত পণ্য" : "Selected Products"}
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary">
                    {selectedItems.filter((i) => i.itemId).length}
                  </span>
                </div>
                {selectedItems.filter((i) => i.itemId).length > 0 && (
                  <button
                    type="button"
                    onClick={() => setIsMobileProductModalOpen(true)}
                    className="text-xs font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{isBangla ? "পণ্য যোগ করুন" : "Add Product"}</span>
                  </button>
                )}
              </div>

              {selectedItems.filter((i) => i.itemId).length === 0 ? (
                /* Empty State Screen */
                <div className="py-10 flex flex-col items-center justify-center text-center">
                  <div className="relative mb-4">
                    <svg
                      width="100"
                      height="90"
                      viewBox="0 0 100 90"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      className="drop-shadow-xs"
                    >
                      <rect
                        x="22"
                        y="18"
                        width="56"
                        height="45"
                        rx="5"
                        fill="#E2E8F0"
                        className="dark:fill-muted"
                      />
                      <rect
                        x="28"
                        y="24"
                        width="44"
                        height="4"
                        rx="2"
                        fill="#CBD5E1"
                        className="dark:fill-muted-foreground/30"
                      />
                      <rect
                        x="28"
                        y="32"
                        width="44"
                        height="4"
                        rx="2"
                        fill="#CBD5E1"
                        className="dark:fill-muted-foreground/30"
                      />
                      <rect
                        x="28"
                        y="40"
                        width="28"
                        height="4"
                        rx="2"
                        fill="#CBD5E1"
                        className="dark:fill-muted-foreground/30"
                      />
                      <path
                        d="M15 35H32L38 47H62L68 35H85V64C85 67.3137 82.3137 70 79 70H21C17.6863 70 15 67.3137 15 64V35Z"
                        fill="#CBD5E1"
                        className="dark:fill-muted/80"
                      />
                      <path
                        d="M15 42H30L36 53H64L70 42H85V64C85 67.3137 82.3137 70 79 70H21C17.6863 70 15 67.3137 15 64V42Z"
                        fill="#94A3B8"
                        className="dark:fill-muted"
                      />
                      <circle
                        cx="75"
                        cy="18"
                        r="11"
                        fill="#CBD5E1"
                        className="dark:fill-muted"
                      />
                      <circle
                        cx="70"
                        cy="18"
                        r="1.5"
                        fill="#64748B"
                        className="dark:fill-muted-foreground"
                      />
                      <circle
                        cx="75"
                        cy="18"
                        r="1.5"
                        fill="#64748B"
                        className="dark:fill-muted-foreground"
                      />
                      <circle
                        cx="80"
                        cy="18"
                        r="1.5"
                        fill="#64748B"
                        className="dark:fill-muted-foreground"
                      />
                    </svg>
                  </div>
                  <h4 className="text-sm font-semibold text-muted-foreground mb-6">
                    {isBangla ? "কোনো পণ্য যুক্ত করা হয়নি" : "No Product Added"}
                  </h4>
                  <button
                    type="button"
                    onClick={() => setIsMobileProductModalOpen(true)}
                    className="w-full py-2.5 px-4 rounded-xl border border-primary text-primary hover:bg-primary/10 active:bg-primary/20 text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>
                      {isBangla ? "পণ্য নির্বাচন করুন" : "Select Product"}
                    </span>
                  </button>
                </div>
              ) : (
                /* Selected Product List */
                <div className="space-y-3">
                  {selectedItems
                    .filter((i) => i.itemId)
                    .map((item) => (
                      <div
                        key={item.itemId}
                        className="bg-card border border-border/70 rounded-xl p-3 shadow-xs space-y-2.5"
                      >
                        {/* Top row: Thumbnail, Name & breakdown, Line Total & Delete */}
                        <div className="flex items-start gap-3">
                          <div className="h-11 w-11 rounded-lg border border-border/80 bg-muted/40 flex items-center justify-center shrink-0 overflow-hidden">
                            {item.imageUrl ? (
                              <Image
                                src={item.imageUrl}
                                alt={item.itemName}
                                width={44}
                                height={44}
                                className="h-11 w-11 object-cover"
                              />
                            ) : (
                              <Package className="h-5 w-5 text-muted-foreground" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-bold text-foreground text-sm truncate">
                              {item.itemName}
                            </h4>
                            <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs text-muted-foreground">
                              <span>
                                {item.quantity} x ৳{item.unitCost}
                              </span>
                              {item.batchNumber && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded bg-blue-500/10 text-blue-500 text-[10px] font-medium">
                                  Batch: {item.batchNumber}
                                </span>
                              )}
                              {item.trackExpiry && item.expiryDate && (
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-500 text-[10px] font-medium">
                                  Exp: {format(item.expiryDate, "dd/MM/yy")}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-bold text-foreground text-sm">
                              ৳{item.total.toFixed(2)}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeItemRow(item.itemId)}
                              className="h-8 w-8 rounded-full bg-red-500/10 hover:bg-red-500/20 text-red-500 flex items-center justify-center transition-colors cursor-pointer"
                              title={isBangla ? "মুছে ফেলুন" : "Remove"}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        {/* Divider */}
                        <hr className="border-border/40" />

                        {/* Bottom row: Stepper & Edit Item button */}
                        <div className="flex items-center justify-between">
                          <div className="flex items-center h-8 bg-background border border-border/70 rounded-md overflow-hidden">
                            <button
                              type="button"
                              onClick={() => {
                                const newQty = Math.max(1, (item.quantity || 1) - 1);
                                handleRowChange(item.itemId, "quantity", newQty);
                              }}
                              className="px-2.5 h-full text-muted-foreground hover:text-foreground active:bg-muted/60 transition-colors cursor-pointer"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="px-3 text-xs font-bold text-foreground">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                const newQty = (item.quantity || 0) + 1;
                                handleRowChange(item.itemId, "quantity", newQty);
                              }}
                              className="px-2.5 h-full text-muted-foreground hover:text-foreground active:bg-muted/60 transition-colors cursor-pointer"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => setEditingMobileItem(item)}
                            className="text-primary hover:text-primary/80 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>{isBangla ? "মূল্য ও ব্যাচ পরিবর্তন" : "Edit Rate / Batch"}</span>
                          </button>
                        </div>
                      </div>
                    ))}

                  {/* + Select Product button to add more */}
                  <button
                    type="button"
                    onClick={() => setIsMobileProductModalOpen(true)}
                    className="w-full py-2.5 px-4 rounded-xl border border-primary text-primary hover:bg-primary/10 active:bg-primary/20 text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 shadow-2xs mt-3 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>
                      {isBangla ? "আরও পণ্য যোগ করুন" : "Add More Products"}
                    </span>
                  </button>
                </div>
              )}
            </div>

            {/* Fixed Sticky Bottom Checkout Bar (Visible in Step 1) */}
            <div className="fixed bottom-0 left-0 right-0 z-40 bg-card/95 backdrop-blur-md border-t border-border/80 p-3.5 pb-safe shadow-xl">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] text-muted-foreground font-medium">
                    {selectedItems.filter((i) => i.itemId).length} {isBangla ? "টি পণ্য" : "items"} • {isBangla ? "উপমোট" : "Subtotal"}
                  </p>
                  <p className="text-base font-extrabold text-foreground">
                    ৳{subtotal.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
                  </p>
                </div>
                <Button
                  type="button"
                  onClick={handleProceedToStep2}
                  className="h-11 px-5 bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-xl text-xs sm:text-sm shadow-md flex items-center gap-1.5 cursor-pointer"
                >
                  <span>{isBangla ? "পরবর্তী ধাপ (পেমেন্ট)" : "Next (Payment)"}</span>
                  <ArrowLeft className="h-4 w-4 rotate-180" />
                </Button>
              </div>
            </div>
          </>
        )}

        {/* ========================================================= */}
        {/* MOBILE STEP 2: REMARKS, INVOICE IMAGE & PAYMENT           */}
        {/* ========================================================= */}
        {mobileStep === 2 && (
          <>
            {/* Step 2 Header */}
            <div className="flex items-center gap-2 pb-2 border-b border-border/60">
              <button
                type="button"
                onClick={() => {
                  setMobileStep(1);
                  if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="p-1.5 -ml-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer transition-colors"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div className="flex-1">
                <h2 className="text-base font-bold text-foreground">
                  {isBangla ? "মন্তব্য ও পেমেন্ট তথ্য" : "Remarks & Payment Info"}
                </h2>
                <p className="text-[11px] text-muted-foreground">
                  {isBangla ? "ধাপ ২ এর ৩" : "Step 2 of 3"}
                </p>
              </div>
            </div>

            {/* Notes & Invoice Image Upload Card */}
            <div className="bg-card border border-border/70 rounded-2xl p-4 shadow-xs space-y-3.5">
              <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground">
                {isBangla ? "মন্তব্য ও ইনভয়েস ছবি" : "Remarks & Invoice Image"}
              </h3>

              {/* Remarks/Notes */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-foreground">
                  {isBangla ? "মন্তব্য বা বিশেষ নির্দেশনা" : "Remarks or Special Notes"}
                </Label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={isBangla ? "অতিরিক্ত বিবরণ লিখুন..." : "Enter additional purchase remarks..."}
                  className="min-h-[75px] bg-background/50 border-input resize-none text-xs"
                />
              </div>

              {/* Invoice Image Upload */}
              <div className="space-y-1.5 pt-1">
                <Label className="text-xs font-semibold text-foreground">
                  {isBangla ? "ইনভয়েস বা রসিদের ছবি" : "Invoice / Receipt Image"}
                </Label>
                {invoiceImagePreview ? (
                  <div className="relative h-28 w-full rounded-lg border border-border bg-background/50 overflow-hidden flex items-center justify-center group">
                    <img
                      src={invoiceImagePreview}
                      alt="Invoice preview"
                      className="h-full w-full object-contain p-1"
                    />
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={handleRemoveInvoiceImage}
                        className="p-2 bg-rose-500 hover:bg-rose-600 text-white rounded-full transition-colors cursor-pointer shadow-xs"
                        title={isBangla ? "মুছে ফেলুন" : "Remove Image"}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <label className="h-28 w-full rounded-lg border-2 border-dashed border-input hover:border-primary/60 bg-muted/20 hover:bg-muted/40 flex flex-col items-center justify-center cursor-pointer transition-colors p-3 text-center">
                    <Upload className="h-5 w-5 text-muted-foreground mb-1" />
                    <span className="text-xs font-semibold text-foreground">
                      {isBangla ? "ইনভয়েস ছবি আপলোড করুন" : "Upload Invoice Image"}
                    </span>
                    <span className="text-[10px] text-muted-foreground mt-0.5">
                      PNG, JPG, WEBP ({isBangla ? "সর্বোচ্চ ৫ মেগাবাইট" : "Max 5MB"})
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleInvoiceImageUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>

            {/* Payment Section Card */}
            <div className="bg-card border border-border/70 rounded-2xl p-4 shadow-xs space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground">
                  {isBangla ? "পেমেন্ট তথ্য" : "Payment Information"}
                </h3>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handlePaymentFieldChange(payments[0].id, "amount", grandTotal)}
                    className="px-2 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold transition-colors cursor-pointer"
                  >
                    {isBangla ? "সম্পূর্ণ পরিশোধ" : "Pay Full"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePaymentFieldChange(payments[0].id, "amount", 0)}
                    className="px-2 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-[10px] font-bold transition-colors cursor-pointer"
                  >
                    {isBangla ? "বাকি" : "Pay Later"}
                  </button>
                </div>
              </div>

              {/* Payment Method Selector */}
              <div className="grid grid-cols-3 gap-2">
                {METHODS.map((m) => {
                  const Icon = m.icon;
                  const active = payments[0]?.method === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        const firstMatch = accounts.find((a: any) => a.type === m.id);
                        handlePaymentFieldChange(payments[0].id, "method", m.id);
                        handlePaymentFieldChange(payments[0].id, "accountId", firstMatch?.id || "");
                      }}
                      className={cn(
                        "flex flex-col items-center justify-center p-2.5 rounded-xl border text-xs font-semibold gap-1.5 transition-all cursor-pointer",
                        active
                          ? "border-primary bg-primary/10 text-primary ring-1 ring-primary/40 shadow-xs"
                          : "border-border/60 bg-muted/30 hover:bg-muted text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Paid Amount Field */}
              <div className="space-y-1.5 pt-1">
                <div className="flex justify-between items-center">
                  <Label className="text-xs font-semibold text-foreground">
                    {isBangla ? "পরিশোধের পরিমাণ *" : "Paid Amount *"}
                  </Label>
                  <span className="text-[11px] text-muted-foreground font-medium">
                    {isBangla ? "মোট বিল:" : "Total Bill:"}{" "}
                    <strong className="text-foreground">৳{grandTotal.toFixed(2)}</strong>
                  </span>
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-muted-foreground">৳</span>
                  <Input
                    type="number"
                    value={payments[0]?.amount === 0 ? "" : payments[0]?.amount}
                    onKeyDown={(e) => {
                      if (e.key === "-" || e.key === "e" || e.key === "E") {
                        e.preventDefault();
                      }
                    }}
                    onChange={(e) => handlePaymentFieldChange(payments[0].id, "amount", e.target.value)}
                    placeholder="0.00"
                    className="pl-8 h-10 text-sm font-bold bg-background/60"
                    min="0"
                    step="any"
                  />
                </div>
              </div>

              {/* Account Selection & Reference / Txn ID if not cash */}
              {payments[0]?.method !== "cash" && (() => {
                const matchingAccounts = accounts.filter(
                  (a: any) => a.type === payments[0]?.method,
                );
                if (matchingAccounts.length === 0) {
                  const isBank = payments[0]?.method === "bank";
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
                  (a: any) => a.id === payments[0]?.accountId,
                )
                  ? payments[0]?.accountId
                  : matchingAccounts[0]?.id || "";

                return (
                  <>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-foreground">
                        {isBangla ? "অ্যাকাউন্ট নির্বাচন করুন *" : "Select Account *"}
                      </Label>
                      <Select
                        value={selectedAccountId}
                        onValueChange={(val) => handlePaymentFieldChange(payments[0].id, "accountId", val)}
                      >
                        <SelectTrigger className="h-10 text-xs bg-background/60">
                          <SelectValue placeholder={isBangla ? "অ্যাকাউন্ট নির্বাচন করুন" : "Choose account"} />
                        </SelectTrigger>
                        <SelectContent>
                          {matchingAccounts.map((acc: any) => (
                            <SelectItem key={acc.id} value={acc.id}>
                              {acc.name} ({formatCurrency(acc.balance)})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-foreground">
                        {isBangla ? "রেফারেন্স / ট্রানজ্যাকশন আইডি" : "Reference / Txn ID"}
                      </Label>
                      <Input
                        value={payments[0]?.reference || ""}
                        onChange={(e) => handlePaymentFieldChange(payments[0].id, "reference", e.target.value)}
                        placeholder={isBangla ? "যেমন: TRX-102938" : "e.g. TRX-102938"}
                        className="h-10 text-xs bg-background/60"
                      />
                    </div>
                  </>
                );
              })()}

              {/* Due / Change Return Status Alert */}
              {due > 0 ? (
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs font-semibold">
                  <span>{isBangla ? "অবশিষ্ট বাকি (Due):" : "Remaining Due:"}</span>
                  <span className="font-bold text-sm">৳{due.toFixed(2)}</span>
                </div>
              ) : changeReturned > 0 ? (
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs font-semibold">
                  <span>{isBangla ? "ফেরত দিতে হবে (Change):" : "Change to Return:"}</span>
                  <span className="font-bold text-sm">৳{changeReturned.toFixed(2)}</span>
                </div>
              ) : (
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs font-semibold">
                  <span>{isBangla ? "সম্পূর্ণ পরিশোধিত (No Due)" : "Fully Paid (No Due)"}</span>
                  <Check className="h-4 w-4" />
                </div>
              )}
            </div>

            {/* Fixed Sticky Bottom Action Bar (Visible in Step 2) */}
            <div className="fixed bottom-0 left-0 right-0 z-40 bg-card/95 backdrop-blur-md border-t border-border/80 p-3.5 pb-safe shadow-xl">
              <div className="flex items-center justify-between gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setMobileStep(1);
                    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="h-11 px-4 text-xs font-semibold rounded-xl flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>{isBangla ? "পূর্ববর্তী" : "Back"}</span>
                </Button>

                <Button
                  type="button"
                  onClick={handleProceedToStep3}
                  className="flex-1 h-11 bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-xl text-xs sm:text-sm shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>{isBangla ? "পরবর্তী ধাপ (অর্ডার বিবরণ)" : "Next (Order Details)"}</span>
                  <ArrowLeft className="h-4 w-4 rotate-180" />
                </Button>
              </div>
            </div>
          </>
        )}

        {/* ========================================================= */}
        {/* MOBILE STEP 3: ORDER DETAILS & BILL SUMMARY (LAST STAGE)  */}
        {/* ========================================================= */}
        {mobileStep === 3 && (
          <>
            {/* Step 3 Header */}
            <div className="flex items-center gap-2 pb-2 border-b border-border/60">
              <button
                type="button"
                onClick={() => {
                  setMobileStep(2);
                  if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="p-1.5 -ml-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer transition-colors"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div className="flex-1">
                <h2 className="text-base font-bold text-foreground">
                  {isBangla ? "অর্ডার বিবরণ ও সারাংশ" : "Order Details & Summary"}
                </h2>
                <p className="text-[11px] text-muted-foreground">
                  {isBangla ? "ধাপ ৩ এর ৩ (চূড়ান্ত ধাপ)" : "Step 3 of 3 (Final Stage)"}
                </p>
              </div>
            </div>

            {/* 1. Supplier & Order Meta Card */}
            <div className="bg-card border border-border/70 rounded-2xl p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between pb-2.5 border-b border-border/40">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-sm shrink-0">
                    <User className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                      {isBangla ? "সরবরাহকারী" : "Supplier"}
                    </p>
                    <h4 className="text-xs font-bold text-foreground truncate">
                      {activeSupplier?.name || (isBangla ? "নির্বাচিত নেই" : "None")}
                    </h4>
                  </div>
                </div>
                {activeSupplier?.phone && (
                  <span className="text-[11px] text-muted-foreground font-mono bg-muted/50 px-2 py-0.5 rounded-md shrink-0">
                    {activeSupplier.phone}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-muted/20 border border-border/40 space-y-0.5">
                  <span className="text-[10px] text-muted-foreground font-medium flex items-center gap-1">
                    <CalendarIcon className="h-3 w-3 text-primary" />
                    {isBangla ? "তারিখ" : "Date"}
                  </span>
                  <p className="text-xs font-semibold text-foreground">
                    {invoiceDate ? format(invoiceDate, "dd MMM yyyy") : "-"}
                  </p>
                </div>

                <div className="p-2.5 rounded-xl bg-muted/20 border border-border/40 space-y-0.5">
                  <span className="text-[10px] text-muted-foreground font-medium flex items-center gap-1">
                    {purchaseType === "warehouse" ? (
                      <Building2 className="h-3 w-3 text-primary" />
                    ) : (
                      <Store className="h-3 w-3 text-primary" />
                    )}
                    {isBangla ? "গন্তব্য / শাখা" : "Destination"}
                  </span>
                  <p className="text-xs font-semibold text-foreground truncate">
                    {purchaseType === "warehouse"
                      ? (warehousesList.find((w: any) => String(w.id) === String(warehouseId))?.name || (isBangla ? "ওয়্যারহাউস" : "Warehouse"))
                      : (activeBranch?.name || (isBangla ? "প্রধান শাখা" : "Main Branch"))}
                  </p>
                </div>
              </div>

              {/* Remarks or Invoice Preview */}
              {(notes || invoiceImagePreview) && (
                <div className="pt-2 border-t border-border/40 space-y-2">
                  {notes && (
                    <div className="p-2.5 rounded-xl bg-muted/20 border border-border/40">
                      <p className="text-[10px] font-semibold text-muted-foreground mb-0.5">
                        {isBangla ? "মন্তব্য:" : "Remarks:"}
                      </p>
                      <p className="text-xs text-foreground italic">"{notes}"</p>
                    </div>
                  )}
                  {invoiceImagePreview && (
                    <div className="flex items-center gap-2.5 p-2 rounded-xl bg-muted/20 border border-border/40">
                      <img
                        src={invoiceImagePreview}
                        alt="Invoice preview"
                        className="h-10 w-10 object-contain rounded-lg border border-border bg-background"
                      />
                      <div className="text-xs min-w-0">
                        <p className="font-semibold text-foreground truncate">
                          {isBangla ? "চালান ছবি সংযুক্ত" : "Invoice Image Attached"}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {isBangla ? "ছবি সফলভাবে লোড হয়েছে" : "Image ready to upload"}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 2. Purchased Items Details Card */}
            <div className="bg-card border border-border/70 rounded-2xl p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-border/40">
                <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground">
                  {isBangla ? "ক্রয়কৃত পণ্যসমূহ" : "Purchased Items"} ({selectedItems.filter((i) => i.itemId).length})
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setMobileStep(1);
                    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="text-primary text-[11px] font-bold hover:underline cursor-pointer"
                >
                  {isBangla ? "সম্পাদনা" : "Edit"}
                </button>
              </div>

              <div className="space-y-2.5 divide-y divide-border/30">
                {selectedItems
                  .filter((i) => i.itemId)
                  .map((item, idx) => {
                    const lineTotal = item.quantity * item.unitCost;
                    return (
                      <div key={item.itemId} className={cn("space-y-1.5", idx > 0 && "pt-2.5")}>
                        <div className="flex justify-between items-start gap-2">
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-foreground leading-tight truncate">
                              {item.itemName}
                            </p>
                            <p className="text-[10px] text-muted-foreground font-mono mt-0.5">
                              SKU: {item.sku || "N/A"} • {item.unit}
                            </p>
                          </div>
                          <span className="text-xs font-bold font-mono text-foreground shrink-0">
                            {formatCurrency(item.total || lineTotal)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                          <span>
                            {item.quantity} {item.unit} × {formatCurrency(item.unitCost)}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {item.batchNumber && (
                              <span className="text-[9px] bg-blue-500/10 text-blue-500 px-1.5 py-0.5 rounded font-mono font-medium">
                                Batch: {item.batchNumber}
                              </span>
                            )}
                            {item.trackExpiry && item.expiryDate && (
                              <span className="text-[9px] bg-amber-500/10 text-amber-500 px-1.5 py-0.5 rounded font-mono font-medium">
                                Exp: {format(new Date(item.expiryDate), "dd/MM/yy")}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* 3. Payment Details Card */}
            <div className="bg-card border border-border/70 rounded-2xl p-4 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between pb-2 border-b border-border/40">
                <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground">
                  {isBangla ? "পেমেন্ট বিবরণ" : "Payment Details"}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setMobileStep(2);
                    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="text-primary text-[11px] font-bold hover:underline cursor-pointer"
                >
                  {isBangla ? "পরিবর্তন" : "Change"}
                </button>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">{isBangla ? "পেমেন্ট মাধ্যম" : "Payment Method"}</span>
                <span className="font-semibold text-foreground uppercase flex items-center gap-1.5">
                  <CreditCard className="h-3.5 w-3.5 text-primary" />
                  {payments[0]?.method === "mobile_banking"
                    ? (isBangla ? "মোবাইল ব্যাংকিং" : "Mobile Banking")
                    : payments[0]?.method === "bank"
                    ? (isBangla ? "ব্যাংক" : "Bank")
                    : (isBangla ? "নগদ (ক্যাশ)" : "Cash")}
                </span>
              </div>

              {payments[0]?.method !== "cash" && payments[0]?.accountId && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{isBangla ? "অ্যাকাউন্ট" : "Account"}</span>
                  <span className="font-semibold text-foreground">
                    {accounts.find((a: any) => a.id === payments[0]?.accountId)?.name || payments[0]?.accountId}
                  </span>
                </div>
              )}

              {payments[0]?.reference && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{isBangla ? "রেফারেন্স / ট্রানজ্যাকশন" : "Reference / Txn ID"}</span>
                  <span className="font-mono text-foreground font-medium">{payments[0]?.reference}</span>
                </div>
              )}

              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-muted-foreground">{isBangla ? "পরিশোধের অবস্থা" : "Payment Status"}</span>
                {due > 0 ? (
                  <span className="px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-500 border border-rose-500/20 text-[10px] font-bold">
                    {isBangla ? `বাকি: ৳${due.toFixed(2)}` : `Due: ৳${due.toFixed(2)}`}
                  </span>
                ) : changeReturned > 0 ? (
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 border border-amber-500/20 text-[10px] font-bold">
                    {isBangla ? `ফেরত: ৳${changeReturned.toFixed(2)}` : `Change: ৳${changeReturned.toFixed(2)}`}
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 text-[10px] font-bold">
                    {isBangla ? "সম্পূর্ণ পরিশোধিত" : "Fully Paid"}
                  </span>
                )}
              </div>
            </div>

            {/* 4. Bill Summary Card */}
            <div className="bg-card border border-border/70 rounded-2xl p-4 shadow-xs space-y-2.5">
              <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground pb-1 border-b border-border/40">
                {isBangla ? "চূড়ান্ত বিল সারাংশ" : "Final Bill Summary"}
              </h3>

              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between items-center text-muted-foreground">
                  <span>{isBangla ? "আইটেম উপমোট" : "Item Subtotal"}</span>
                  <span className="text-foreground font-semibold font-mono">{formatCurrency(subtotal)}</span>
                </div>
                {itemTax > 0 && (
                  <div className="flex justify-between items-center text-muted-foreground">
                    <span>{isBangla ? "আইটেম ট্যাক্স" : "Item Tax"}</span>
                    <span className="text-foreground font-semibold font-mono">+{formatCurrency(itemTax)}</span>
                  </div>
                )}
                <div className="flex justify-between items-center pt-2 border-t border-border/40 text-sm font-bold text-foreground">
                  <span className="text-primary">{isBangla ? "সর্বমোট বিল" : "Grand Total"}</span>
                  <span className="text-primary text-base font-extrabold">{formatCurrency(grandTotal)}</span>
                </div>
                <div className="flex justify-between items-center pt-1 text-xs text-muted-foreground">
                  <span>{isBangla ? "পরিশোধিত" : "Paid Amount"}</span>
                  <span className="text-foreground font-bold font-mono">{formatCurrency(totalPaid)}</span>
                </div>
                {due > 0 && (
                  <div className="flex justify-between items-center pt-1 text-xs text-rose-500 font-semibold">
                    <span>{isBangla ? "অবশিষ্ট বাকি" : "Remaining Due"}</span>
                    <span className="font-bold font-mono">৳{due.toFixed(2)}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Sticky Bottom Action Bar for Step 3: Complete Purchase */}
            <div className="fixed bottom-0 left-0 right-0 z-40 bg-card/95 backdrop-blur-md border-t border-border/80 p-3.5 pb-safe shadow-xl">
              <div className="flex items-center justify-between gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setMobileStep(2);
                    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="h-11 px-4 text-xs font-semibold rounded-xl flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>{isBangla ? "পূর্ববর্তী" : "Back"}</span>
                </Button>

                <Button
                  type="button"
                  onClick={handleSubmitWithStatus}
                  disabled={isPending || selectedItems.filter((i) => i.itemId).length === 0}
                  className="flex-1 h-11 bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-xl text-xs sm:text-sm shadow-md flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin text-white" />
                      <span>{isBangla ? "সংরক্ষণ হচ্ছে..." : "Saving..."}</span>
                    </>
                  ) : (
                    <>
                      <Check className="h-4 w-4" />
                      <span>{isBangla ? "ক্রয় সম্পন্ন করুন" : "Complete Purchase"}</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* ========================================================= */}
      {/* MOBILE MODALS & DIALOGS                                  */}
      {/* ========================================================= */}

      {/* 1. All Products Modal Bottom Sheet */}
      <Dialog open={isMobileProductModalOpen} onOpenChange={setIsMobileProductModalOpen}>
        <DialogContent className="max-w-md p-0 overflow-hidden text-foreground flex flex-col max-h-[90vh]">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-border/60">
            <div>
              <h2 className="text-base font-bold text-foreground">
                {isBangla ? "সকল পণ্য" : "All Products"}
              </h2>
              <p className="text-[11px] text-muted-foreground">
                {isBangla ? "ক্রয়ের জন্য পণ্য নির্বাচন করুন" : "Select product to purchase"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsMobileProductModalOpen(false)}
              className="rounded-full p-1 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Search Row + Barcode Icon + Add New Button */}
          <div className="p-4 pb-2 space-y-2">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Input
                  value={mobileProductSearch}
                  onChange={(e) => setMobileProductSearch(e.target.value)}
                  placeholder={isBangla ? "নাম বা SKU দিয়ে খুঁজুন..." : "Search by name or SKU..."}
                  className="pl-9 h-10 bg-background/60 border-input text-xs"
                />
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              </div>
              <button
                type="button"
                onClick={() =>
                  toast.info(isBangla ? "বারকোড স্ক্যানার সক্রিয় আছে" : "Barcode scanner is ready")
                }
                className="h-10 w-10 rounded-xl border border-input bg-background/60 hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground shrink-0 shadow-2xs cursor-pointer"
                title="Barcode Scanner"
              >
                <ScanBarcode className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setIsMobileProductModalOpen(false);
                setIsAddItemModalOpen(true);
              }}
              className="w-full py-2 px-3 rounded-lg border border-dashed border-primary/60 hover:border-primary bg-primary/5 hover:bg-primary/10 text-primary text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{isBangla ? "নতুন পণ্য তৈরি করুন" : "Create New Product"}</span>
            </button>
          </div>

          {/* Product List */}
          <div className="flex-1 overflow-y-auto p-4 pt-1 space-y-3">
            {mobileFilteredProducts.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground text-xs">
                <Package className="h-8 w-8 mx-auto mb-2 opacity-40" />
                <p>{isBangla ? "কোনো পণ্য পাওয়া যায়নি" : "No products found"}</p>
              </div>
            ) : (
              mobileFilteredProducts.map((prod: any) => {
                const qty = modalQuantities[prod.id] || 1;
                const cost = prod.costPrice || prod.purchasePrice || 0;
                const stock = prod.currentStock ?? prod.stock ?? prod.quantity ?? 0;
                const unit = prod.unit?.name || prod.unit || "Pcs";

                return (
                  <div
                    key={prod.id}
                    className="bg-card border border-border/70 rounded-xl p-3 shadow-xs space-y-2.5"
                  >
                    <div className="flex items-start gap-3">
                      <div className="h-11 w-11 rounded-lg border border-border/80 bg-muted/40 flex items-center justify-center shrink-0 overflow-hidden">
                        {prod.imageUrl ? (
                          <Image
                            src={prod.imageUrl}
                            alt={prod.name}
                            width={44}
                            height={44}
                            className="h-11 w-11 object-cover"
                          />
                        ) : (
                          <Package className="h-5 w-5 text-muted-foreground" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-foreground text-sm truncate">
                          {prod.name}
                        </h4>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                          <span>
                            {isBangla ? "বর্তমান স্টক" : "Stock"}: {stock} {unit}
                          </span>
                          {prod.sku && <span>• SKU: {prod.sku}</span>}
                        </div>
                      </div>
                    </div>

                    <hr className="border-border/40" />

                    <div className="flex items-center justify-between">
                      {/* Stepper */}
                      <div className="flex items-center h-8 bg-background border border-border/70 rounded-md overflow-hidden">
                        <button
                          type="button"
                          onClick={() => {
                            setModalQuantities((prev) => ({
                              ...prev,
                              [prod.id]: Math.max(1, (prev[prod.id] || 1) - 1),
                            }));
                          }}
                          className="px-2.5 h-full text-muted-foreground hover:text-foreground active:bg-muted/60 transition-colors cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="px-3 text-xs font-bold text-foreground">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setModalQuantities((prev) => ({
                              ...prev,
                              [prod.id]: (prev[prod.id] || 1) + 1,
                            }));
                          }}
                          className="px-2.5 h-full text-muted-foreground hover:text-foreground active:bg-muted/60 transition-colors cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {/* Cost */}
                      <div className="text-xs font-semibold text-foreground">
                        {isBangla ? "ক্রয়দর:" : "Cost:"}{" "}
                        <span className="text-primary font-bold">৳{cost}</span>
                      </div>

                      {/* Add Button */}
                      <button
                        type="button"
                        onClick={() => handleAddProductMobile(prod, qty)}
                        className="h-8 px-3 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs active:scale-95 flex items-center justify-center gap-1 shadow-sm transition-all shrink-0 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>{isBangla ? "যোগ করুন" : "Add"}</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Sticky Bottom Close / Done Button */}
          <div className="p-4 border-t border-border/60 bg-card">
            <Button
              type="button"
              onClick={() => setIsMobileProductModalOpen(false)}
              className="w-full h-10 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-xl text-xs sm:text-sm cursor-pointer"
            >
              {isBangla ? "সম্পন্ন করুন" : "Done"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* 2. Supplier Select Modal */}
      <Dialog open={isMobileSupplierModalOpen} onOpenChange={setIsMobileSupplierModalOpen}>
        <DialogContent className="max-w-md p-5 max-h-[85vh] overflow-y-auto space-y-3.5 text-foreground">
          <DialogHeader>
            <DialogTitle className="font-bold text-base">
              {isBangla ? "সরবরাহকারী নির্বাচন করুন" : "Select Supplier"}
            </DialogTitle>
          </DialogHeader>

          {/* Supplier Search Input */}
          <div className="relative">
            <Input
              value={mobileSupplierSearch}
              onChange={(e) => setMobileSupplierSearch(e.target.value)}
              placeholder={isBangla ? "নাম বা ফোন নম্বর দিয়ে খুঁজুন..." : "Search by name or phone..."}
              className="pl-9 h-10 text-xs bg-background/60"
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          </div>

          {/* Add New Supplier Button */}
          <button
            type="button"
            onClick={() => {
              setIsMobileSupplierModalOpen(false);
              setIsAddSupplierModalOpen(true);
            }}
            className="w-full py-2.5 px-3 rounded-xl border border-dashed border-primary/60 hover:border-primary bg-primary/5 hover:bg-primary/10 text-primary text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>{isBangla ? "নতুন সরবরাহকারী তৈরি করুন" : "Create New Supplier"}</span>
          </button>

          {/* Supplier List */}
          <div className="divide-y divide-border/50 max-h-72 overflow-y-auto rounded-xl border border-border/60">
            {mobileFilteredSuppliers.length === 0 ? (
              <div className="p-6 text-center text-xs text-muted-foreground">
                <Users className="h-6 w-6 mx-auto mb-1 opacity-40" />
                <p>{isBangla ? "কোনো সরবরাহকারী পাওয়া যায়নি" : "No suppliers found"}</p>
              </div>
            ) : (
              mobileFilteredSuppliers.map((sup: any) => {
                const isSelected = String(selectedSupplierId) === String(sup.id);
                return (
                  <button
                    key={sup.id}
                    type="button"
                    onClick={() => {
                      setSelectedSupplierId(String(sup.id));
                      setSelectedSupplierName(sup.name);
                      setIsMobileSupplierModalOpen(false);
                      toast.success(
                        isBangla ? `"${sup.name}" নির্বাচিত হয়েছে` : `"${sup.name}" selected`
                      );
                    }}
                    className={cn(
                      "w-full text-left p-3 hover:bg-muted/50 transition-colors flex items-center justify-between text-xs cursor-pointer",
                      isSelected && "bg-primary/10 font-semibold text-primary"
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center shrink-0">
                        <User className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground truncate">{sup.name}</p>
                        {sup.phone && (
                          <p className="text-[10px] text-muted-foreground font-mono flex items-center gap-1">
                            <Phone className="h-2.5 w-2.5" />
                            <span>{sup.phone}</span>
                          </p>
                        )}
                      </div>
                    </div>
                    {isSelected && <Check className="h-4 w-4 text-primary shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* 3. Destination (Store / Warehouse) Modal */}
      <Dialog open={isMobileStoreModalOpen} onOpenChange={setIsMobileStoreModalOpen}>
        <DialogContent className="max-w-sm p-5 space-y-4 text-foreground">
          <DialogHeader>
            <DialogTitle className="font-bold text-base">
              {isBangla ? "ক্রয় গন্তব্য নির্বাচন করুন" : "Select Purchase Destination"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPurchaseType("in_store")}
                className={cn(
                  "p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                  purchaseType === "in_store"
                    ? "border-primary bg-primary/10 text-primary font-bold shadow-2xs"
                    : "border-border/60 bg-muted/30 text-muted-foreground hover:text-foreground"
                )}
              >
                <Store className="h-3.5 w-3.5" />
                <span>{isBangla ? "ইন-স্টোর (শাখা)" : "In-Store"}</span>
              </button>
              <button
                type="button"
                onClick={() => setPurchaseType("warehouse")}
                className={cn(
                  "p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                  purchaseType === "warehouse"
                    ? "border-primary bg-primary/10 text-primary font-bold shadow-2xs"
                    : "border-border/60 bg-muted/30 text-muted-foreground hover:text-foreground"
                )}
              >
                <Building2 className="h-3.5 w-3.5" />
                <span>{isBangla ? "ওয়্যারহাউস" : "Warehouse"}</span>
              </button>
            </div>

            {purchaseType === "warehouse" ? (
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  {isBangla ? "ওয়্যারহাউস" : "Warehouse"}
                </Label>
                <Select value={warehouseId} onValueChange={setWarehouseId}>
                  <SelectTrigger className="h-10 text-xs bg-background/60">
                    <SelectValue placeholder={isBangla ? "ওয়্যারহাউস নির্বাচন করুন" : "Choose warehouse"} />
                  </SelectTrigger>
                  <SelectContent>
                    {warehousesList.map((w: any) => (
                      <SelectItem key={w.id} value={String(w.id)}>
                        {w.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  {isBangla ? "শাখা" : "Branch"}
                </Label>
                <Select
                  value={activeBranch?.id ? String(activeBranch.id) : undefined}
                  onValueChange={setSelectedBranchId}
                >
                  <SelectTrigger className="h-10 text-xs bg-background/60">
                    <SelectValue placeholder={isBangla ? "শাখা নির্বাচন করুন" : "Choose branch"} />
                  </SelectTrigger>
                  <SelectContent>
                    {brnaches.map((b: any) => (
                      <SelectItem key={b.id} value={String(b.id)}>
                        {b.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <Button
            type="button"
            onClick={() => setIsMobileStoreModalOpen(false)}
            className="w-full h-10 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs rounded-xl cursor-pointer"
          >
            {isBangla ? "নিশ্চিত করুন" : "Confirm"}
          </Button>
        </DialogContent>
      </Dialog>

      {/* 4. Edit Mobile Product Item Details Modal */}
      <Dialog
        open={!!editingMobileItem}
        onOpenChange={(open) => !open && setEditingMobileItem(null)}
      >
        <DialogContent className="max-w-md p-5 max-h-[85vh] overflow-y-auto space-y-4 text-foreground">
          <DialogHeader>
            <DialogTitle className="font-bold text-base">
              {isBangla ? "পণ্যের বিবরণ ও মূল্য পরিবর্তন" : "Edit Item Details & Rate"}
            </DialogTitle>
          </DialogHeader>

          {activeEditingItem && (
            <div className="space-y-3.5">
              <div className="p-3 rounded-xl bg-muted/40 border border-border/60">
                <h4 className="font-bold text-sm text-foreground">{activeEditingItem.itemName}</h4>
                <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                  {activeEditingItem.sku && <span>SKU: {activeEditingItem.sku}</span>}
                  <span>• {isBangla ? "একক:" : "Unit:"} {activeEditingItem.unit}</span>
                </div>
              </div>

              {/* Rate & Quantity */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-foreground">
                    {isBangla ? "ক্রয় মূল্য / দর *" : "Unit Cost *"}
                  </Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground">৳</span>
                    <Input
                      type="number"
                      value={activeEditingItem.unitCost || ""}
                      onChange={(e) => handleRowChange(activeEditingItem.itemId, "unitCost", e.target.value)}
                      className="pl-8 h-10 text-xs font-bold bg-background/60"
                      min="0"
                      step="any"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-foreground">
                    {isBangla ? "পরিমাণ *" : "Quantity *"}
                  </Label>
                  <Input
                    type="number"
                    value={activeEditingItem.quantity || ""}
                    onChange={(e) => handleRowChange(activeEditingItem.itemId, "quantity", e.target.value)}
                    className="h-10 text-xs font-bold bg-background/60"
                    min="1"
                  />
                </div>
              </div>

              {/* Tax Percent */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-foreground">
                  {isBangla ? "ট্যাক্স (%)" : "Tax (%)"}
                </Label>
                <Input
                  type="number"
                  value={activeEditingItem.taxPercent || ""}
                  onChange={(e) => handleRowChange(activeEditingItem.itemId, "taxPercent", e.target.value)}
                  placeholder="0"
                  className="h-10 text-xs bg-background/60"
                  min="0"
                />
              </div>

              {/* Batch Number */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-foreground">
                  {isBangla ? "ব্যাচ নম্বর" : "Batch Number"}
                </Label>
                <Input
                  value={activeEditingItem.batchNumber || ""}
                  onChange={(e) => handleRowChange(activeEditingItem.itemId, "batchNumber", e.target.value)}
                  placeholder={isBangla ? "ব্যাচ নং লিখুন..." : "e.g. BATCH-01"}
                  className="h-10 text-xs bg-background/60"
                />
              </div>

              {/* Track Expiry Toggle */}
              <div className="space-y-3 pt-1 border-t border-border/50">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-xs font-semibold text-foreground">
                      {isBangla ? "মেয়াদ উত্তীর্ণ ট্র্যাকিং" : "Track Expiry Date"}
                    </Label>
                    <p className="text-[10px] text-muted-foreground">
                      {isBangla ? "পণ্যটির উৎপাদন ও মেয়াদের তারিখ সংরক্ষণ করুন" : "Set manufacture and expiry dates"}
                    </p>
                  </div>
                  <Switch
                    checked={activeEditingItem.trackExpiry}
                    onCheckedChange={(checked) => handleRowChange(activeEditingItem.itemId, "trackExpiry", checked)}
                  />
                </div>

                {activeEditingItem.trackExpiry && (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    {/* Manufacture Date */}
                    <div className="space-y-1">
                      <Label className="text-[11px] font-medium text-foreground">
                        {isBangla ? "উৎপাদনের তারিখ" : "Mfg Date"}
                      </Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            className="w-full justify-between text-left font-normal h-9 text-xs bg-background/60"
                          >
                            <span className="truncate">
                              {activeEditingItem.manufactureDate
                                ? format(activeEditingItem.manufactureDate, "dd/MM/yyyy")
                                : (isBangla ? "বাছাই করুন" : "Select")}
                            </span>
                            <CalendarIcon className="h-3.5 w-3.5 opacity-50 shrink-0" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={activeEditingItem.manufactureDate}
                            onSelect={(date) =>
                              handleRowChange(activeEditingItem.itemId, "manufactureDate", date)
                            }
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                    </div>

                    {/* Expiry Date */}
                    <div className="space-y-1">
                      <Label className="text-[11px] font-medium text-foreground">
                        {isBangla ? "মেয়াদের তারিখ *" : "Expiry Date *"}
                      </Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            className="w-full justify-between text-left font-normal h-9 text-xs bg-background/60"
                          >
                            <span className="truncate">
                              {activeEditingItem.expiryDate
                                ? format(activeEditingItem.expiryDate, "dd/MM/yyyy")
                                : (isBangla ? "বাছাই করুন" : "Select")}
                            </span>
                            <CalendarIcon className="h-3.5 w-3.5 opacity-50 shrink-0" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={activeEditingItem.expiryDate}
                            onSelect={(date) =>
                              handleRowChange(activeEditingItem.itemId, "expiryDate", date)
                            }
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                    </div>
                  </div>
                )}
              </div>


              {/* Total Summary Row */}
              <div className="flex justify-between items-center p-3 rounded-xl bg-primary/10 border border-primary/20 text-xs font-bold text-primary">
                <span>{isBangla ? "আইটেম মোট বিল:" : "Item Line Total:"}</span>
                <span className="text-sm font-extrabold">৳{activeEditingItem.total.toFixed(2)}</span>
              </div>
            </div>
          )}

          <Button
            type="button"
            onClick={() => {
              if (activeEditingItem && activeEditingItem.trackExpiry && !activeEditingItem.expiryDate) {
                toast.error(
                  isBangla
                    ? `"${activeEditingItem.itemName}"-এর মেয়াদের তারিখ নির্বাচন করা আবশ্যক`
                    : `Expiry date is required for "${activeEditingItem.itemName}"`
                );
                return;
              }
              setEditingMobileItem(null);
            }}
            className="w-full h-10 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs rounded-xl cursor-pointer"
          >
            {isBangla ? "সংরক্ষণ করুন" : "Save Changes"}
          </Button>
        </DialogContent>
      </Dialog>


      {/* Add New Supplier Modal */}
      <AddPartyModal
        isOpen={isAddSupplierModalOpen}
        onClose={() => setIsAddSupplierModalOpen(false)}
        partyType="supplier"
        hideTypeSelector
        onSuccess={(newParty) => {
          if (newParty?.id) {
            setSelectedSupplierId(String(newParty.id));
            setSelectedSupplierName(newParty.name || "");
          }
        }}
      />

      {/* Add New Item Modal */}
      <Dialog open={isAddItemModalOpen} onOpenChange={setIsAddItemModalOpen}>
        <DialogContent className="w-[95vw] sm:max-w-4xl h-[90vh] max-h-[90vh] p-0 flex flex-col overflow-hidden">
          <DialogHeader className="px-4 sm:px-6 pt-5 pb-3 border-b border-border shrink-0">
            <DialogTitle className="text-lg font-bold">
              {isBangla ? "নতুন পণ্য যুক্ত করুন" : "Add New Product"}
            </DialogTitle>
          </DialogHeader>
          <InventoryItemForm
            isModal
            onSuccess={(newItem) => {
              setIsAddItemModalOpen(false);
              if (newItem) {
                handleSelectProductFromTopSearch(newItem);
              }
            }}
            onCancel={() => setIsAddItemModalOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Invoice Preview Modal shown after creating a purchase */}
      {createdInvoiceData && (
        <InvoicePreviewDialog
          open={isInvoiceModalOpen}
          onOpenChange={(open) => {
            setIsInvoiceModalOpen(open);
            if (!open) {
              router.push("/purchases");
            }
          }}
          data={createdInvoiceData}
          isBangla={isBangla}
          onDone={() => {
            setIsInvoiceModalOpen(false);
            router.push("/purchases");
          }}
          doneText={isBangla ? "ক্রয় তালিকায় যান" : "Go to Purchases"}
        />
      )}
    </div>
  );
}

export default function NewPurchasePage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      }
    >
      <NewPurchaseContent />
    </Suspense>
  );
}