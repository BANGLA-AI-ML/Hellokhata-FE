"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Download,
  Printer,
  RotateCcw,
  BarChart3,
  TrendingUp,
  CreditCard,
  ShoppingBag,
  Sparkles,
  Package,
  Trophy,
  FileText,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  Loader2,
  Search,
  User,
  Users,
  Check,
  X,
} from "lucide-react";
import {
  Select, 
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/common";
import { PaginationHelper } from "@/components/shared/PaginationHelper";
import { useAppTranslation, useFormatters } from "@/hooks/useAppTranslation";
import { useGetBranches } from "@/hooks/api/useBranches";
import { useGetBestSellingProducts, useGetSalesReport } from "@/hooks/api/useReports";
import { useParties } from "@/hooks/api/useParties";

// ============================================================================
// CONSTANTS & OPTIONS
// ============================================================================

const PAYMENT_STATUS_OPTIONS = [
  { value: "all", label: "All Payment Status", labelBn: "সকল পেমেন্ট স্ট্যাটাস" },
  { value: "paid", label: "Paid", labelBn: "পরিশোধিত" },
  { value: "unpaid", label: "Unpaid", labelBn: "অপরিশোধিত" },
  { value: "partial", label: "Partial", labelBn: "আংশিক" },
];

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

const formatInputDate = (d: Date) => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getInitialDateRange = () => {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - 7);
  return {
    start: formatInputDate(start),
    end: formatInputDate(end),
  };
};

// ============================================================================
// COMPONENT
// ============================================================================

export default function SalesReportPage() {
  const { isBangla } = useAppTranslation();
  const {
    formatMoney: formatBDT,
    formatNumber: formatKpiNumber,
    formatDateTime,
  } = useFormatters();
  const initialDates = getInitialDateRange();

  // Sub-menu tab
  const [activeTab, setActiveTab] = useState<"sales-report" | "best-selling">("sales-report");

  // 1. DRAFT FORM INPUT STATES - Tab 1 (Sales Report)
  const [startDate, setStartDate] = useState(initialDates.start);
  const [endDate, setEndDate] = useState(initialDates.end);
  const [selectedStore, setSelectedStore] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState("all");
  const [selectedCustomerName, setSelectedCustomerName] = useState("All");
  const [customerSearchQuery, setCustomerSearchQuery] = useState("");
  const [debouncedCustomerSearch, setDebouncedCustomerSearch] = useState("");
  const [showCustomerSuggestions, setShowCustomerSuggestions] = useState(false);
  const customerDropdownRef = useRef<HTMLDivElement>(null);
  const [selectedPaymentStatus, setSelectedPaymentStatus] = useState("");

  // Table Pagination State - Tab 1
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [isExporting, setIsExporting] = useState<boolean>(false);

  // 1. DRAFT FORM INPUT STATES - Tab 2 (Best Selling)
  const [bsStartDate, setBsStartDate] = useState(initialDates.start);
  const [bsEndDate, setBsEndDate] = useState(initialDates.end);
  const [bsSelectedStore, setBsSelectedStore] = useState("");
  const [bsPageSize, setBsPageSize] = useState(10);
  const [bsCurrentPage, setBsCurrentPage] = useState(1);

  // 2. ACTIVE QUERY FILTERS (Set ONLY on Generate Report or pagination)
  const [activeFilters, setActiveFilters] = useState<any>(null);
  const [bsActiveFilters, setBsActiveFilters] = useState<any>(null);

  // Debounce customer search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedCustomerSearch(customerSearchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [customerSearchQuery]);

  // Click outside to close customer suggestions
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        customerDropdownRef.current &&
        !customerDropdownRef.current.contains(event.target as Node)
      ) {
        setShowCustomerSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Auxiliary API Data: Branches & Customers
  const { data: branches, isLoading: isBranchesLoading } = useGetBranches();
  const { data: partiesData = [], isLoading: isLoadingParties } = useParties({
    type: "customer",
    search: debouncedCustomerSearch || undefined,
    includeWalkIn: true,
  });

  // 3. CONTROLLED QUERY HOOKS (Strictly bound to activeFilters with enabled: !!activeFilters)
  const {
    data: salesReportData,
    isLoading: isLoadingSalesReport,
    isFetching: isFetchingSalesReport,
  } = useGetSalesReport(activeFilters, {
    enabled: Boolean(activeFilters),
  });
  
  const {
    data: getBestSellingData,
    isLoading: isLoadingBestSelling,
    isFetching: isFetchingBestSelling,
  } = useGetBestSellingProducts(bsActiveFilters, {
    enabled: Boolean(bsActiveFilters),
  });
 
  const customerParties: any[] = Array.isArray(partiesData)
    ? partiesData
    : Array.isArray((partiesData as any)?.data)
    ? (partiesData as any).data
    : [];

  const handleSelectCustomer = (party: any) => {
    if (!party || party === "all" || party.id === "all") {
      setSelectedCustomer("all");
      setSelectedCustomerName("All");
      setCustomerSearchQuery("");
    } else if (party === "walk-in" || party.id === "walk-in" || party.isWalkIn) {
      const walkIn = customerParties.find(
        (p: any) => p.isWalkIn || p.id === "walk-in" || p.name?.toLowerCase().includes("walk-in")
      );
      setSelectedCustomer(walkIn?.id || walkIn?._id || "walk-in");
      setSelectedCustomerName("Walk-in Customer");
      setCustomerSearchQuery("");
    } else {
      setSelectedCustomer(party.id || party._id);
      setSelectedCustomerName(party.name);
      setCustomerSearchQuery("");
    }
    setShowCustomerSuggestions(false);
  };

  const salesData: any[] = salesReportData?.data || [];

  const totalEntries = salesReportData?.meta?.total ?? salesData.length;
  const salesTotalPages =
    salesReportData?.meta?.totalPages ??
    Math.max(1, Math.ceil(totalEntries / pageSize));

  const branchList = Array.isArray(branches)
    ? branches
    : Array.isArray((branches as any)?.data)
    ? (branches as any).data
    : Array.isArray((branches as any)?.branches)
    ? (branches as any).branches
    : [];

  const bestSellingList: any[] = Array.isArray(getBestSellingData?.data)
    ? getBestSellingData.data
    : Array.isArray(getBestSellingData)
    ? getBestSellingData
    : [];

  const bsTotalEntries =
    getBestSellingData?.meta?.total ?? bestSellingList.length;
  const bsTotalPages =
    getBestSellingData?.meta?.totalPages ??
    Math.max(1, Math.ceil(bsTotalEntries / bsPageSize));

  // KPI calculations for Best Selling
  const bsSummary = getBestSellingData?.summary;
  const bsTotalProducts = bsSummary?.totalProducts ?? bestSellingList.length;
  const bsTotalSoldQty =
    bsSummary?.totalSoldQty ??
    bestSellingList.reduce(
      (s: number, p: any) => s + (Number(p.soldQty) || 0),
      0
    );
  const bsTotalSoldAmount =
    bsSummary?.totalSoldAmount ??
    bestSellingList.reduce(
      (s: number, p: any) => s + (Number(p.soldAmount) || 0),
      0
    );

  // 4. ACTION HANDLERS
  // Tab 1: Handle Generate Report
  const handleGenerateReport = () => {
    setCurrentPage(1);
    setActiveFilters({
      startDate,
      endDate,
      branchId: selectedStore === "all" ? undefined : selectedStore || undefined,
      customerId:
        selectedCustomer === "all" || !selectedCustomer
          ? undefined
          : selectedCustomer,
      paymentStatus:
        selectedPaymentStatus === "all"
          ? undefined
          : selectedPaymentStatus || undefined,
      page: 1,
      limit: pageSize,
    });
  };

  // Tab 1: Handle Page Change
  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
    if (activeFilters) {
      setActiveFilters((prev: any) => ({
        ...prev,
        page: newPage,
      }));
    }
  };

  // Tab 1: Handle Reset Filter
  const handleResetFilter = () => {
    const dates = getInitialDateRange();
    setStartDate(dates.start);
    setEndDate(dates.end);
    setSelectedStore("");
    setSelectedCustomer("all");
    setSelectedCustomerName("All");
    setCustomerSearchQuery("");
    setShowCustomerSuggestions(false);
    setSelectedPaymentStatus("");
  };

  // Tab 2: Handle Generate Report
  const handleGenerateBsReport = () => {
    setBsCurrentPage(1);
    setBsActiveFilters({
      startDate: bsStartDate,
      endDate: bsEndDate,
      branchId:
        bsSelectedStore === "all" ? undefined : bsSelectedStore || undefined,
      page: 1,
      limit: bsPageSize,
    });
  };

  // Tab 2: Handle Page Change
  const handleBsPageChange = (newPage: number) => {
    setBsCurrentPage(newPage);
    if (bsActiveFilters) {
      setBsActiveFilters((prev: any) => ({
        ...prev,
        page: newPage,
      }));
    }
  };

  // Tab 2: Handle Reset Filter
  const handleResetBsFilter = () => {
    const dates = getInitialDateRange();
    setBsStartDate(dates.start);
    setBsEndDate(dates.end);
    setBsSelectedStore("");
  };

  // Handle Export Excel / CSV
  const handleDownloadExcel = () => {
    setIsExporting(true);
    try {
      if (activeTab === "sales-report") {
        if (!salesData || salesData.length === 0) return;
        const headers = [
          "#",
          "Invoice No",
          "Customer",
          "Grand Total",
          "Payable Total",
          "Paid Amount",
          "Due Amount",
          "Branch",
          "Status",
          "Payment Status",
          "Created At",
        ];

        const csvRows = [
          headers.join(","),
          ...salesData.map((row: any, idx: number) =>
            [
              row.index ?? (currentPage - 1) * pageSize + idx + 1,
              `"${row.invoiceNo || ""}"`,
              `"${(row.customer || "Walk-in Customer").replace(/"/g, '""')}"`,
              Number(row.grandTotal || 0).toFixed(2),
              Number(row.payableTotal || 0).toFixed(2),
              Number(row.paidAmount || 0).toFixed(2),
              Number(row.dueAmount || 0).toFixed(2),
              `"${(row.store || "").replace(/"/g, '""')}"`,
              `"${(row.status || "").replace(/"/g, '""')}"`,
              `"${(row.paymentStatus || "").replace(/"/g, '""')}"`,
              `"${formatDateTime(row.createdAt)}"`,
            ].join(",")
          ),
        ];

        const blob = new Blob([csvRows.join("\n")], {
          type: "text/csv;charset=utf-8;",
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute(
          "download",
          `Sales_Report_${new Date().toISOString().slice(0, 10)}.csv`
        );
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        if (!bestSellingList || bestSellingList.length === 0) return;
        const headers = [
          "#",
          "Product Name",
          "SKU",
          "Category",
          "Brand",
          "Sold Qty",
          "In-Stock Qty",
          "Sold Amount",
        ];

        const csvRows = [
          headers.join(","),
          ...bestSellingList.map((product: any, idx: number) =>
            [
              product.index ?? (bsCurrentPage - 1) * bsPageSize + idx + 1,
              `"${(product.productName || "").replace(/"/g, '""')}"`,
              `"${(product.sku || "").replace(/"/g, '""')}"`,
              `"${(product.category || "").replace(/"/g, '""')}"`,
              `"${(product.brand || "").replace(/"/g, '""')}"`,
              Number(product.soldQty || 0),
              Number(product.inStockQty || 0),
              Number(product.soldAmount || 0).toFixed(2),
            ].join(",")
          ),
        ];

        const blob = new Blob([csvRows.join("\n")], {
          type: "text/csv;charset=utf-8;",
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute(
          "download",
          `Best_Selling_Products_${new Date().toISOString().slice(0, 10)}.csv`
        );
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } catch (err) {
      console.error("Export error:", err);
    } finally {
      setTimeout(() => setIsExporting(false), 500);
    }
  };

  // Handle Print Report
  const handlePrintReport = () => {
    window.print();
  };

  const displayCustomerName =
    selectedCustomer === "all" || !selectedCustomer
      ? isBangla
        ? "সকল"
        : "All"
      : selectedCustomer === "walk-in" || selectedCustomerName === "Walk-in Customer"
      ? isBangla
        ? "ওয়াক-ইন কাস্টমার"
        : "Walk-in Customer"
      : selectedCustomerName;

  return (
    <div className="space-y-6 pb-12 print:p-0 print:space-y-4">
      {/* ================================================================== */}
      {/* 1. PAGE HEADER                                                     */}
      {/* ================================================================== */}
      <PageHeader
        title="Sales Reports"
        titleBn="বিক্রয় রিপোর্ট"
        subtitle="Manage and analyse your sales data"
        subtitleBn="আপনার বিক্রয় তথ্য পরিচালনা ও বিশ্লেষণ করুন"
        showBack
      />

      {/* ================================================================== */}
      {/* SUB-MENU TABS                                                       */}
      {/* ================================================================== */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as typeof activeTab)} className="space-y-6">
        <TabsList className="bg-muted text-muted-foreground border p-1 rounded-lg w-full flex overflow-x-auto select-none scrollbar-none h-auto flex-nowrap shrink-0 print:hidden">
          <TabsTrigger value="sales-report" className="text-xs font-bold gap-1.5 px-4 py-2 shrink-0">
            <FileText className="h-3.5 w-3.5" />
            {isBangla ? "বিক্রয় রিপোর্ট" : "Sales Report"}
          </TabsTrigger>
          <TabsTrigger value="best-selling" className="text-xs font-bold gap-1.5 px-4 py-2 shrink-0">
            <Trophy className="h-3.5 w-3.5" />
            {isBangla ? "সর্বোচ্চ বিক্রিত" : "Best Selling"}
          </TabsTrigger>
        </TabsList>

        {/* ============================================================== */}
        {/* TAB 1: SALES REPORT                                             */}
        {/* ============================================================== */}
        <TabsContent value="sales-report" className="space-y-6 outline-none">

          {/* ================================================================== */}
          {/* 2. FILTER CARD                                                     */}
          {/* ================================================================== */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm print:hidden">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Row 1: Choose Date */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  {isBangla ? "তারিখ নির্বাচন করুন" : "Choose Date"}
                </label>
                <div className="relative flex items-center h-10 rounded-lg border border-input bg-background px-3 transition-colors focus-within:border-primary/60 focus-within:ring-1 focus-within:ring-primary/20">
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full bg-transparent text-xs sm:text-sm text-foreground outline-none cursor-pointer"
                  />
                  <span className="text-muted-foreground px-2 select-none">→</span>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full bg-transparent text-xs sm:text-sm text-foreground outline-none cursor-pointer"
                  />
                </div>
              </div>

              {/* Row 1: Branch */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  {isBangla ? "শাখা" : "Branch"}
                </label>
                <Select
                  value={selectedStore}
                  onValueChange={setSelectedStore}
                >
                  <SelectTrigger className="w-full h-10 rounded-lg border-input bg-background text-foreground text-sm focus:border-primary/60 focus:ring-1 focus:ring-primary/20">
                    <SelectValue placeholder={isBangla ? "শাখা নির্বাচন করুন" : "Select Branch"} />
                  </SelectTrigger>
                  <SelectContent className="border-border bg-popover text-popover-foreground">
                    <SelectItem value="all">{isBangla ? "সকল শাখা" : "All Branches"}</SelectItem>
                    {branchList.length > 0 ? (
                      branchList.map((branch: any) => (
                        <SelectItem
                          key={branch.id || branch._id}
                          value={String(branch.id || branch._id || branch.name)}
                        >
                          {branch.name}
                        </SelectItem>
                      ))
                    ) : isBranchesLoading ? (
                      <SelectItem value="loading" disabled>
                        {isBangla ? "শাখা লোড হচ্ছে..." : "Loading branches..."}
                      </SelectItem>
                    ) : Array.isArray(branches) ? (
                      branches.map((opt: any) => (
                        <SelectItem key={opt.id || opt.value} value={String(opt.id || opt.value)}>
                          {opt.name || opt.label}
                        </SelectItem>
                      ))
                    ) : null}
                  </SelectContent>
                </Select>
              </div>

              {/* Row 1: Customer */}
              <div ref={customerDropdownRef} className="space-y-1.5 relative">
                <label className="text-xs font-semibold text-foreground">
                  {isBangla ? "কাস্টমার" : "Customer"}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={
                      showCustomerSuggestions
                        ? customerSearchQuery
                        : displayCustomerName
                    }
                    onChange={(e) => {
                      setCustomerSearchQuery(e.target.value);
                      if (!showCustomerSuggestions) setShowCustomerSuggestions(true);
                    }}
                    onFocus={() => {
                      setShowCustomerSuggestions(true);
                    }}
                    placeholder={isBangla ? "কাস্টমার / ফোন খুঁজুন..." : "Search customer / phone..."}
                    className="w-full h-10 rounded-lg border border-input bg-background px-3 pr-8 text-xs sm:text-sm text-foreground outline-none transition-colors focus:border-primary/60 focus:ring-1 focus:ring-primary/20 placeholder:text-muted-foreground"
                  />
                  <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    {selectedCustomer && selectedCustomer !== "all" && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectCustomer("all");
                        }}
                        className="p-0.5 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
                        title={isBangla ? "সকল কাস্টমারে রিসেট করুন" : "Reset to All Customers"}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <Search className="h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                  </div>

                  {showCustomerSuggestions && (
                    <div className="absolute z-50 left-0 right-0 top-full mt-1 w-full bg-card border border-border rounded-lg shadow-xl max-h-60 overflow-y-auto divide-y divide-border text-foreground">
                      {/* Option 1: All Customers (Default) */}
                      <button
                        type="button"
                        className={cn(
                          "w-full text-left p-2.5 hover:bg-muted/80 text-xs transition-colors flex items-center justify-between cursor-pointer",
                          (selectedCustomer === "all" || !selectedCustomer) && "bg-primary/10 text-primary font-medium"
                        )}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleSelectCustomer("all");
                        }}
                      >
                        <div className="flex items-center gap-2">
                          <Users className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="font-semibold text-foreground">
                            {isBangla ? "সকল" : "All"}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground border border-border">
                            {isBangla ? "ডিফল্ট" : "Default"}
                          </span>
                        </div>
                        {(selectedCustomer === "all" || !selectedCustomer) && (
                          <Check className="h-3.5 w-3.5 text-primary" />
                        )}
                      </button>

                      {/* Option 2: Walk-in Customer */}
                      <button
                        type="button"
                        className={cn(
                          "w-full text-left p-2.5 hover:bg-muted/80 text-xs transition-colors flex items-center justify-between cursor-pointer",
                          (selectedCustomer === "walk-in" || selectedCustomerName === "Walk-in Customer") && "bg-primary/10 text-primary font-medium"
                        )}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleSelectCustomer("walk-in");
                        }}
                      >
                        <div className="flex items-center gap-2">
                          <User className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="font-semibold text-foreground">
                            {isBangla ? "ওয়াক-ইন কাস্টমার" : "Walk-in Customer"}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground border border-border">
                            {isBangla ? "ওয়াক-ইন" : "Walk-in"}
                          </span>
                        </div>
                        {(selectedCustomer === "walk-in" || selectedCustomerName === "Walk-in Customer") && (
                          <Check className="h-3.5 w-3.5 text-primary" />
                        )}
                      </button>

                      {/* Option 3: Search / Registered Customers */}
                      {isLoadingParties ? (
                        <div className="p-3 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                          <span>{isBangla ? "কাস্টমার লোড হচ্ছে..." : "Loading customers..."}</span>
                        </div>
                      ) : customerParties.length === 0 ? (
                        <div className="p-3 text-center text-xs text-muted-foreground">
                          {isBangla ? "কোনো কাস্টমার পাওয়া যায়নি" : "No customers found"}
                        </div>
                      ) : (
                        customerParties
                          .filter(
                            (p: any) =>
                              !p.isWalkIn &&
                              !p.name?.toLowerCase().includes("walk-in") &&
                              !p.name?.toLowerCase().includes("walking") &&
                              p.id !== "walk-in" &&
                              p._id !== "walk-in"
                          )
                          .map((party: any) => {
                            const partyId = party.id || party._id;
                            const isSelected = selectedCustomer === partyId;
                            return (
                              <button
                                key={partyId}
                                type="button"
                                className={cn(
                                  "w-full text-left p-2.5 hover:bg-muted/80 text-xs transition-colors flex items-center justify-between cursor-pointer",
                                  isSelected && "bg-primary/10 text-primary font-medium"
                                )}
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  handleSelectCustomer(party);
                                }}
                              >
                                <div className="flex flex-col min-w-0 pr-2">
                                  <span className="font-semibold text-foreground truncate">
                                    {party.name}
                                  </span>
                                  {party.phone && (
                                    <span className="text-[11px] text-muted-foreground font-mono">
                                      {party.phone}
                                    </span>
                                  )}
                                </div>
                                {isSelected && (
                                  <Check className="h-3.5 w-3.5 text-primary shrink-0 ml-2" />
                                )}
                              </button>
                            );
                          })
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Row 1: Payment Status */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  {isBangla ? "পেমেন্ট স্ট্যাটাস" : "Payment Status"}
                </label>
                <Select
                  value={selectedPaymentStatus}
                  onValueChange={setSelectedPaymentStatus}
                >
                  <SelectTrigger className="w-full h-10 rounded-lg border-input bg-background text-foreground text-sm focus:border-primary/60 focus:ring-1 focus:ring-primary/20">
                    <SelectValue placeholder={isBangla ? "পেমেন্ট স্ট্যাটাস নির্বাচন করুন" : "Select Payment Status"} />
                  </SelectTrigger>
                  <SelectContent className="border-border bg-popover text-popover-foreground">
                    <SelectItem value="all">{isBangla ? "সকল পেমেন্ট স্ট্যাটাস" : "All Payment Status"}</SelectItem>
                    {PAYMENT_STATUS_OPTIONS.filter((opt) => opt.value !== "all").map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {isBangla ? opt.labelBn : opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Row 2: Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 mt-5 pt-4 border-t border-border">
              <button
                type="button"
                onClick={handleResetFilter}
                className="h-10 px-6 rounded-lg border border-border bg-background hover:bg-muted text-foreground font-medium text-sm transition-all duration-150 flex items-center justify-center gap-2 active:scale-[0.98] cursor-pointer shrink-0 whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4 text-muted-foreground" />
                <span>{isBangla ? "ফিল্টার রিসেট" : "Reset Filter"}</span>
              </button>

              <button
                type="button"
                onClick={handleGenerateReport}
                className="h-10 px-6 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-medium text-sm transition-all duration-150 flex items-center justify-center gap-2 active:scale-[0.98] shadow-sm cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Sparkles className="h-4 w-4" />
                <span>{isBangla ? "রিপোর্ট তৈরি করুন" : "Generate Report"}</span>
              </button>
            </div>
          </div>

          {/* ================================================================== */}
          {/* 3. FOUR KPI CARDS (Horizontal Layout matching Image)              */}
          {/* ================================================================== */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Total Units Sold — Primary Indigo */}
            <div className="relative overflow-hidden rounded-2xl border border-indigo-500/25 bg-card p-4 sm:p-5 shadow-sm transition-all duration-200 hover:border-indigo-500/40 hover:-translate-y-0.5">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-xl bg-indigo-500 flex items-center justify-center text-white shrink-0 shadow-sm">
                  <BarChart3 className="h-6 w-6" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs font-semibold text-muted-foreground truncate">
                    {isBangla ? "মোট বিক্রিত ইউনিট" : "Total Units Sold"}
                  </p>
                  <p className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
                    {activeFilters
                      ? formatKpiNumber(salesReportData?.summary?.totalUnitsSold ?? 0)
                      : formatKpiNumber(0)}
                  </p>
                </div>
              </div>
            </div>

            {/* Card 2: Total Sales Amount — Emerald */}
            <div className="relative overflow-hidden rounded-2xl border border-teal-500/25 bg-card p-4 sm:p-5 shadow-sm transition-all duration-200 hover:border-teal-500/40 hover:-translate-y-0.5">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-xl bg-teal-500 flex items-center justify-center text-white shrink-0 shadow-sm">
                  <TrendingUp className="h-6 w-6" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs font-semibold text-muted-foreground truncate">
                    {isBangla ? "মোট বিক্রয় পরিমাণ" : "Total Sales Amount"}
                  </p>
                  <p className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
                    {activeFilters
                      ? `৳${formatKpiNumber(salesReportData?.summary?.totalSalesAmount ?? 0)}`
                      : `৳${formatKpiNumber(0)}`}
                  </p>
                </div>
              </div>
            </div>

            {/* Card 3: Total Paid — Emerald */}
            <div className="relative overflow-hidden rounded-2xl border border-emerald-500/25 bg-card p-4 sm:p-5 shadow-sm transition-all duration-200 hover:border-emerald-500/40 hover:-translate-y-0.5">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-xl bg-emerald-500 flex items-center justify-center text-white shrink-0 shadow-sm">
                  <CreditCard className="h-6 w-6" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs font-semibold text-muted-foreground truncate">
                    {isBangla ? "মোট পরিশোধিত" : "Total Paid"}
                  </p>
                  <p className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
                    {activeFilters
                      ? `৳${formatKpiNumber(salesReportData?.summary?.totalPaid ?? 0)}`
                      : `৳${formatKpiNumber(0)}`}
                  </p>
                </div>
              </div>
            </div>

            {/* Card 4: Total Due — Destructive rose */}
            <div className="relative overflow-hidden rounded-2xl border border-rose-500/25 bg-card p-4 sm:p-5 shadow-sm transition-all duration-200 hover:border-rose-500/40 hover:-translate-y-0.5">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-xl bg-rose-500 flex items-center justify-center text-white shrink-0 shadow-sm">
                  <ShoppingBag className="h-6 w-6" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs font-semibold text-muted-foreground truncate">
                    {isBangla ? "মোট বাকি" : "Total Due"}
                  </p>
                  <p className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
                    {activeFilters
                      ? `৳${formatKpiNumber(salesReportData?.summary?.totalDue ?? 0)}`
                      : `৳${formatKpiNumber(0)}`}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* ================================================================== */}
          {/* 4. SALES REPORT DATA TABLE CARD                                    */}
          {/* ================================================================== */}
          <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
            {/* Table Header Bar */}
            <div className="px-6 py-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-muted/40">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-foreground tracking-tight">
                  {isBangla ? "বিক্রয় রিপোর্ট" : "Sales Report"}
                </h2>
                {isFetchingSalesReport && !isLoadingSalesReport && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                )}
              </div>

              <div className="flex items-center gap-2.5 print:hidden">
                <button
                  type="button"
                  onClick={handleDownloadExcel}
                  disabled={isExporting || salesData.length === 0}
                  className="h-9 px-3.5 rounded-lg border border-border bg-background hover:bg-muted text-foreground text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50 shrink-0 whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>
                    {isExporting
                      ? isBangla
                        ? "এক্সপোর্ট হচ্ছে..."
                        : "Exporting..."
                      : isBangla
                      ? "এক্সেল ডাউনলোড"
                      : "Download Excel"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handlePrintReport}
                  disabled={salesData.length === 0}
                  className="h-9 px-3.5 rounded-lg border border-border bg-background hover:bg-muted text-foreground text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50 shrink-0 whitespace-nowrap"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>{isBangla ? "রিপোর্ট প্রিন্ট" : "Print Report"}</span>
                </button>
              </div>
            </div>

            {/* Table Content */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-muted-foreground text-[11px] sm:text-xs font-semibold tracking-wider uppercase">
                    <th className="px-4 py-3.5 whitespace-nowrap">#</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">{isBangla ? "ইনভয়েস নং" : "Invoice No"}</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">{isBangla ? "কাস্টমার" : "Customer"}</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">{isBangla ? "সর্বমোট" : "Grand Total"}</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">{isBangla ? "প্রদেয় মোট" : "Payable Total"}</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">{isBangla ? "পরিশোধিত" : "Paid Amount"}</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">{isBangla ? "বাকি পরিমাণ" : "Due Amount"}</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">{isBangla ? "শাখা" : "Branch"}</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">{isBangla ? "স্ট্যাটাস" : "Status"}</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">{isBangla ? "পেমেন্ট স্ট্যাটাস" : "Payment Status"}</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">{isBangla ? "তৈরির সময়" : "Created At"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-foreground">
                  {!activeFilters ? (
                    <tr>
                      <td
                        colSpan={11}
                        className="px-4 py-16 text-center text-muted-foreground"
                      >
                        <div className="flex flex-col items-center justify-center gap-2 mx-auto">
                          <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-1">
                            <Sparkles className="h-6 w-6" />
                          </div>
                          <p className="text-sm font-semibold text-foreground">
                            {isBangla ? "বিক্রয় রিপোর্ট তৈরির জন্য প্রস্তুত" : "Ready to generate sales report"}
                          </p>
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            {isBangla
                              ? "উপরের তারিখ ও ফিল্টার নির্বাচন করুন, তারপর বিক্রয় তথ্য দেখতে “রিপোর্ট তৈরি করুন” বাটনে ক্লিক করুন।"
                              : "Select your desired date range and filters above, then click “Generate Report” to fetch sales records."}
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : isLoadingSalesReport ? (
                    <tr>
                      <td
                        colSpan={11}
                        className="px-4 py-16 text-center text-muted-foreground"
                      >
                        <div className="flex flex-col items-center justify-center gap-2">
                          <Loader2 className="h-7 w-7 text-primary animate-spin" />
                          <p className="text-sm font-medium">
                            {isBangla ? "বিক্রয় রিপোর্ট লোড হচ্ছে..." : "Loading sales report..."}
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : salesData.length === 0 ? (
                    <tr>
                      <td
                        colSpan={11}
                        className="px-4 py-12 text-center text-muted-foreground"
                      >
                        <div className="flex flex-col items-center justify-center gap-2">
                          <AlertCircle className="h-8 w-8 text-muted-foreground" />
                          <p className="text-sm font-medium">
                            {isBangla ? "কোনো বিক্রয় তথ্য পাওয়া যায়নি" : "No sales records found"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {isBangla
                              ? "তারিখের সীমা বা ফিল্টার পরিবর্তন করে আবার চেষ্টা করুন।"
                              : "Try adjusting your date range or filters."}
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    salesData.map((row: any, idx: number) => {
                      const rowNumber = row.index ?? (currentPage - 1) * pageSize + idx + 1;
                      const statusKey = String(row.status || "").toLowerCase();
                      const paymentStatusKey = String(row.paymentStatus || "").toLowerCase();

                      return (
                        <tr
                          key={row.id || row.invoiceNo || idx}
                          className="hover:bg-muted/40 transition-colors group"
                        >
                          <td className="px-4 py-3 font-mono text-muted-foreground text-xs whitespace-nowrap">
                            {formatKpiNumber(rowNumber)}
                          </td>

                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className="font-semibold text-primary font-mono text-xs group-hover:underline cursor-pointer block">
                              {row.invoiceNo}
                            </span>
                          </td>

                          <td className="px-4 py-3 whitespace-nowrap text-foreground font-medium text-xs">
                            {row.customer || (isBangla ? "ওয়াক-ইন কাস্টমার" : "Walk-in Customer")}
                          </td>

                          <td className="px-4 py-3 font-medium text-foreground whitespace-nowrap">
                            {formatBDT(row.grandTotal)}
                          </td>

                          <td className="px-4 py-3 font-medium text-foreground whitespace-nowrap">
                            {formatBDT(row.payableTotal)}
                          </td>

                          <td className="px-4 py-3 font-medium text-emerald-500 whitespace-nowrap">
                            {formatBDT(row.paidAmount)}
                          </td>

                          <td className="px-4 py-3 whitespace-nowrap">
                            {(row.dueAmount ?? 0) > 0 ? (
                              <span className="font-semibold text-rose-500">
                                {formatBDT(row.dueAmount)}
                              </span>
                            ) : (
                              <span className="text-muted-foreground font-medium">
                                {formatBDT(0)}
                              </span>
                            )}
                          </td>

                          <td className="px-4 py-3 text-foreground whitespace-nowrap">
                            {row.store || "—"}
                          </td>

                          <td className="px-4 py-3 whitespace-nowrap">
                            {statusKey === "completed" && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                <CheckCircle2 className="h-3 w-3" />
                                {isBangla ? "সম্পন্ন" : "Completed"}
                              </span>
                            )}
                            {statusKey === "returned" && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                                <RotateCcw className="h-3 w-3" />
                                {isBangla ? "ফেরত" : "Returned"}
                              </span>
                            )}
                            {statusKey === "pending" && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                                <Clock className="h-3 w-3" />
                                {isBangla ? "অপেক্ষমাণ" : "Pending"}
                              </span>
                            )}
                            {statusKey === "processing" && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                                <Clock className="h-3 w-3" />
                                {isBangla ? "প্রক্রিয়াধীন" : "Processing"}
                              </span>
                            )}
                            {statusKey === "cancelled" && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                                <XCircle className="h-3 w-3" />
                                {isBangla ? "বাতিল" : "Cancelled"}
                              </span>
                            )}
                            {!["completed", "returned", "pending", "processing", "cancelled"].includes(statusKey) && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-muted text-muted-foreground border border-border capitalize">
                                {row.status || "—"}
                              </span>
                            )}
                          </td>

                          <td className="px-4 py-3 whitespace-nowrap">
                            {paymentStatusKey === "paid" && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                <CheckCircle2 className="h-3 w-3" />
                                {isBangla ? "পরিশোধিত" : "Paid"}
                              </span>
                            )}
                            {paymentStatusKey === "partial" && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                                <Clock className="h-3 w-3" />
                                {isBangla ? "আংশিক" : "Partial"}
                              </span>
                            )}
                            {(paymentStatusKey === "due" || paymentStatusKey === "unpaid") && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                                <AlertCircle className="h-3 w-3" />
                                {isBangla ? "বাকি" : "Due"}
                              </span>
                            )}
                            {!["paid", "partial", "due", "unpaid"].includes(paymentStatusKey) && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-muted text-muted-foreground border border-border capitalize">
                                {row.paymentStatus || "—"}
                              </span>
                            )}
                          </td>

                          <td className="px-4 py-3 text-muted-foreground text-xs whitespace-nowrap">
                            {formatDateTime(row.createdAt)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Reusable Pagination */}
            {activeFilters && salesTotalPages > 1 && (
              <div className="px-6 pb-4 print:hidden">
                <PaginationHelper
                  currentPage={currentPage}
                  totalPages={salesTotalPages}
                  onPageChange={handlePageChange}
                  isBangla={isBangla}
                />
              </div>
            )}
          </div>
        </TabsContent>

        {/* ============================================================== */}
        {/* TAB 2: BEST SELLING                                             */}
        {/* ============================================================== */}
        <TabsContent value="best-selling" className="space-y-6 outline-none">

          {/* ============================================================== */}
          {/* 1. FILTER CARD (Date & Branch)                                 */}
          {/* ============================================================== */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm print:hidden">
            <div className="flex flex-col lg:flex-row lg:items-end gap-4">
              {/* Choose Date */}
              <div className="space-y-1.5 flex-1 min-w-[260px]">
                <label className="text-xs font-semibold text-foreground">
                  {isBangla ? "তারিখ নির্বাচন করুন" : "Choose Date"}
                </label>
                <div className="relative flex items-center h-10 rounded-lg border border-input bg-background px-3 transition-colors focus-within:border-primary/60 focus-within:ring-1 focus-within:ring-primary/20">
                  <input
                    type="date"
                    value={bsStartDate}
                    onChange={(e) => setBsStartDate(e.target.value)}
                    className="w-full bg-transparent text-xs sm:text-sm text-foreground outline-none cursor-pointer"
                  />
                  <span className="text-muted-foreground px-2 select-none">→</span>
                  <input
                    type="date"
                    value={bsEndDate}
                    onChange={(e) => setBsEndDate(e.target.value)}
                    className="w-full bg-transparent text-xs sm:text-sm text-foreground outline-none cursor-pointer"
                  />
                </div>
              </div>

              {/* Branch */}
              <div className="space-y-1.5 flex-1 min-w-[200px]">
                <label className="text-xs font-semibold text-foreground">
                  {isBangla ? "শাখা" : "Branch"}
                </label>
                <Select
                  value={bsSelectedStore}
                  onValueChange={setBsSelectedStore}
                >
                  <SelectTrigger className="w-full h-10 rounded-lg border-input bg-background text-foreground text-sm focus:border-primary/60 focus:ring-1 focus:ring-primary/20">
                    <SelectValue placeholder={isBangla ? "শাখা নির্বাচন করুন" : "Select Branch"} />
                  </SelectTrigger>
                  <SelectContent className="border-border bg-popover text-popover-foreground">
                    <SelectItem value="all">{isBangla ? "সকল শাখা" : "All Branches"}</SelectItem>
                    {branchList.length > 0 ? (
                      branchList.map((branch: any) => (
                        <SelectItem
                          key={branch.id || branch._id}
                          value={String(branch.id || branch._id || branch.name)}
                        >
                          {branch.name}
                        </SelectItem>
                      ))
                    ) : isBranchesLoading ? (
                      <SelectItem value="loading" disabled>
                        {isBangla ? "শাখা লোড হচ্ছে..." : "Loading branches..."}
                      </SelectItem>
                    ) : Array.isArray(branches) ? (
                      branches.map((opt: any) => (
                        <SelectItem key={opt.id || opt.value} value={String(opt.id || opt.value)}>
                          {opt.name || opt.label}
                        </SelectItem>
                      ))
                    ) : null}
                  </SelectContent>
                </Select>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2.5 pt-2 lg:pt-0 shrink-0">
                <button
                  type="button"
                  onClick={handleGenerateBsReport}
                  className="h-10 px-5 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-medium text-sm transition-all duration-150 flex items-center justify-center gap-2 active:scale-[0.98] shadow-sm cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>{isBangla ? "রিপোর্ট তৈরি করুন" : "Generate Report"}</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetBsFilter}
                  className="h-10 px-5 rounded-lg border border-border bg-background hover:bg-muted text-foreground font-medium text-sm transition-all duration-150 flex items-center justify-center gap-2 active:scale-[0.98] cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <RotateCcw className="h-4 w-4 text-muted-foreground" />
                  <span>{isBangla ? "ফিল্টার রিসেট" : "Reset Filter"}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Best Selling KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="relative overflow-hidden rounded-2xl border border-indigo-500/25 bg-card p-4 sm:p-5 shadow-sm transition-all duration-200 hover:border-indigo-500/40 hover:-translate-y-0.5">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-xl bg-indigo-500 flex items-center justify-center text-white shrink-0 shadow-sm">
                  <Trophy className="h-6 w-6" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs font-semibold text-muted-foreground truncate">
                    {isBangla ? "শীর্ষ পণ্য" : "Top Products"}
                  </p>
                  <p className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
                    {bsActiveFilters ? formatKpiNumber(bsTotalProducts) : formatKpiNumber(0)}
                  </p>
                </div>
              </div>
            </div>
            <div className="relative overflow-hidden rounded-2xl border border-teal-500/25 bg-card p-4 sm:p-5 shadow-sm transition-all duration-200 hover:border-teal-500/40 hover:-translate-y-0.5">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-xl bg-teal-500 flex items-center justify-center text-white shrink-0 shadow-sm">
                  <TrendingUp className="h-6 w-6" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs font-semibold text-muted-foreground truncate">
                    {isBangla ? "মোট বিক্রিত পরিমাণ" : "Total Sold Qty"}
                  </p>
                  <p className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
                    {bsActiveFilters ? formatKpiNumber(bsTotalSoldQty) : formatKpiNumber(0)}
                  </p>
                </div>
              </div>
            </div>
            <div className="relative overflow-hidden rounded-2xl border border-emerald-500/25 bg-card p-4 sm:p-5 shadow-sm transition-all duration-200 hover:border-emerald-500/40 hover:-translate-y-0.5">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-xl bg-emerald-500 flex items-center justify-center text-white shrink-0 shadow-sm">
                  <BarChart3 className="h-6 w-6" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs font-semibold text-muted-foreground truncate">
                    {isBangla ? "মোট বিক্রয় মূল্য" : "Total Sold Amount"}
                  </p>
                  <p className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
                    {bsActiveFilters ? formatBDT(bsTotalSoldAmount) : formatBDT(0)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Best Selling Table Card */}
          <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
            {/* Table Header */}
            <div className="px-6 py-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-muted/40">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-foreground tracking-tight">
                  {isBangla ? "সর্বোচ্চ বিক্রিত পণ্য" : "Best Selling Products"}
                </h2>
                {isFetchingBestSelling && !isLoadingBestSelling && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                )}
              </div>
              <div className="flex items-center gap-3 print:hidden">
                <button
                  type="button"
                  onClick={handleDownloadExcel}
                  disabled={isExporting || bestSellingList.length === 0}
                  className="h-9 px-3.5 rounded-lg border border-border bg-background hover:bg-muted text-foreground text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50 shrink-0 whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>
                    {isExporting
                      ? isBangla
                        ? "এক্সপোর্ট হচ্ছে..."
                        : "Exporting..."
                      : isBangla
                      ? "এক্সপোর্ট"
                      : "Export"}
                  </span>
                </button>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-muted-foreground text-[11px] sm:text-xs font-semibold tracking-wider uppercase">
                    <th className="px-4 py-3.5 whitespace-nowrap">#</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">{isBangla ? "পণ্যের নাম" : "Product Name"}</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">{isBangla ? "এসকেইউ" : "SKU"}</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">{isBangla ? "ক্যাটাগরি" : "Category"}</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">{isBangla ? "ব্র্যান্ড" : "Brand"}</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">{isBangla ? "বিক্রিত পরিমাণ" : "Sold Qty"}</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">{isBangla ? "স্টকে আছে" : "In-Stock Qty"}</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">{isBangla ? "বিক্রয় মূল্য" : "Sold Amount"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-foreground">
                  {!bsActiveFilters ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-16 text-center text-muted-foreground">
                        <div className="flex flex-col items-center justify-center gap-2 mx-auto">
                          <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-1">
                            <Trophy className="h-6 w-6" />
                          </div>
                          <p className="text-sm font-semibold text-foreground">
                            {isBangla
                              ? "সর্বোচ্চ বিক্রিত পণ্যের রিপোর্ট তৈরির জন্য প্রস্তুত"
                              : "Ready to generate best selling report"}
                          </p>
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            {isBangla
                              ? "উপরের তারিখ ও শাখা নির্বাচন করুন, তারপর “রিপোর্ট তৈরি করুন” বাটনে ক্লিক করুন।"
                              : "Select your desired date range and branch above, then click “Generate Report”."}
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : isLoadingBestSelling ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-12 text-center text-muted-foreground">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <Loader2 className="h-8 w-8 animate-spin text-primary" />
                          <p className="text-sm font-medium">
                            {isBangla ? "সর্বোচ্চ বিক্রিত পণ্য লোড হচ্ছে..." : "Loading best selling products..."}
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : bestSellingList.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-12 text-center text-muted-foreground">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <Package className="h-8 w-8 text-muted-foreground" />
                          <p className="text-sm font-medium">
                            {isBangla ? "কোনো পণ্য পাওয়া যায়নি" : "No products found"}
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    bestSellingList.map((product: any, idx: number) => {
                      const rank = product.index ?? (bsCurrentPage - 1) * bsPageSize + idx + 1;
                      const name = (product.productName || "").trim() || "—";
                      const sku = product.sku || "—";
                      const category = product.category || "—";
                      const brand = product.brand || "—";
                      const soldQty = Number(product.soldQty ?? 0);
                      const inStockQty = Number(product.inStockQty ?? 0);
                      const soldAmount = Number(product.soldAmount ?? 0);

                      return (
                        <tr key={product.id || idx} className="hover:bg-muted/40 transition-colors">
                          <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-muted-foreground">
                            {formatKpiNumber(rank)}
                          </td>
                          <td className="px-4 py-3 font-semibold text-foreground whitespace-nowrap max-w-[240px] truncate" title={name}>
                            {name}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-muted-foreground whitespace-nowrap">
                            {sku}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-primary/10 text-primary border border-primary/20">
                              {category}
                            </span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-xs text-muted-foreground font-medium">
                            {brand}
                          </td>
                          <td className="px-4 py-3 font-bold text-foreground whitespace-nowrap">
                            {formatKpiNumber(soldQty)}
                          </td>
                          <td className="px-4 py-3 font-semibold text-foreground whitespace-nowrap">
                            {formatKpiNumber(inStockQty)}
                          </td>
                          <td className="px-4 py-3 font-medium text-emerald-400 whitespace-nowrap">
                            {formatBDT(soldAmount)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Reusable Pagination */}
            {bsActiveFilters && bsTotalPages > 1 && (
              <div className="px-6 pb-4 print:hidden">
                <PaginationHelper
                  currentPage={bsCurrentPage}
                  totalPages={bsTotalPages}
                  onPageChange={handleBsPageChange}
                  isBangla={isBangla}
                />
              </div>
            )}
          </div>

        </TabsContent>
      </Tabs>
    </div>
  );
}
