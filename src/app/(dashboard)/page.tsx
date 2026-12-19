"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  TrendingUp,
  TrendingDown,
  Receipt,
  ShoppingCart,
  Truck,
  Users,
  Package,
  Calendar,
  Building2,
  ChevronDown,
  ArrowRight,
  Sparkles,
  Zap,
  CheckCircle2,
  AlertTriangle,
  Info,
  FileText,
  FileSpreadsheet,
  BarChart3,
  Landmark,
  Check,
  ChevronRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAppTranslation, useCurrency } from "@/hooks/useAppTranslation";
import { useBranchStore } from "@/stores/branchStore";
import { cn } from "@/lib/utils";
import { useDashboardStats } from "@/hooks/api/useDashboard";
import { useGetWhatDroveSales } from "@/hooks/api/useReports";
import {
  useExpenseSummary,
  useGetExpenseBreakDown,
  useGetExpenseCategories,
} from "@/hooks/api/useExpense";
import { useGetItems } from "@/hooks/api/useItems";

const STATIC_BRANCHES = [
  {
    id: "main",
    name: "Main Branch",
    code: "MAIN",
    isDefault: true,
    isActive: true,
  },
  {
    id: "branch-2",
    name: "Dhanmondi Branch",
    code: "DHN",
    isDefault: false,
    isActive: true,
  },
  {
    id: "branch-3",
    name: "Uttara Outlet",
    code: "UTT",
    isDefault: false,
    isActive: true,
  },
];

// ==========================================
// MOCK DATA & CONSTANTS
// ==========================================

type PerformanceTab = "revenue" | "profit" | "expense";
type PerformancePeriod = "weekly" | "monthly" | "yearly";
type DateRangeOption = "7d" | "30d" | "this_month" | "last_month" | "this_year";

const dateRangeLabels: Record<
  DateRangeOption,
  { en: string; bn: string; rangeTextEn: string; rangeTextBn: string }
> = {
  "7d": {
    en: "Last 7 Days",
    bn: "গত ৭ দিন",
    rangeTextEn: "May 11 – May 18, 2025",
    rangeTextBn: "১১ মে – ১৮ মে, ২০২৫",
  },
  "30d": {
    en: "Last 30 Days",
    bn: "গত ৩০ দিন",
    rangeTextEn: "Apr 18 – May 18, 2025",
    rangeTextBn: "১৮ এপ্রিল – ১৮ মে, ২০২৫",
  },
  this_month: {
    en: "This Month",
    bn: "চলতি মাস",
    rangeTextEn: "May 01 – May 31, 2025",
    rangeTextBn: "০১ মে – ৩১ মে, ২০২৫",
  },
  last_month: {
    en: "Last Month",
    bn: "গত মাস",
    rangeTextEn: "Apr 01 – Apr 30, 2025",
    rangeTextBn: "০১ এপ্রিল – ৩০ এপ্রিল, ২০২৫",
  },
  this_year: {
    en: "This Year",
    bn: "চলতি বছর",
    rangeTextEn: "Jan 01 – Dec 31, 2025",
    rangeTextBn: "০১ জানু – ৩১ ডিসে, ২০২৫",
  },
};

// Financial Performance Time-Series Data (mock - currently commented out)
/*
const performanceData: Record<PerformancePeriod, { date: string; dateBn: string; revenue: number; profit: number; expense: number }[]> = {
  weekly: [
    { date: 'May 11', dateBn: '১১ মে', revenue: 65000, profit: 42000, expense: 23000 },
    { date: 'May 12', dateBn: '১২ মে', revenue: 98000, profit: 62000, expense: 36000 },
    { date: 'May 13', dateBn: '১৩ মে', revenue: 84000, profit: 54000, expense: 30000 },
    { date: 'May 14', dateBn: '১৪ মে', revenue: 155000, profit: 105000, expense: 50000 },
    { date: 'May 15', dateBn: '১৫ মে', revenue: 120000, profit: 82000, expense: 38000 },
    { date: 'May 16', dateBn: '১৬ মে', revenue: 165000, profit: 115000, expense: 50000 },
    { date: 'May 17', dateBn: '১৭ মে', revenue: 248500, profit: 172300, expense: 76200 },
    { date: 'May 18', dateBn: '১৮ মে', revenue: 210000, profit: 145000, expense: 65000 },
  ],
  monthly: [
    { date: 'Jan', dateBn: 'জানু', revenue: 420000, profit: 270000, expense: 150000 },
    { date: 'Feb', dateBn: 'ফেব্রু', revenue: 510000, profit: 340000, expense: 170000 },
    { date: 'Mar', dateBn: 'মার্চ', revenue: 480000, profit: 310000, expense: 170000 },
    { date: 'Apr', dateBn: 'এপ্রিল', revenue: 620000, profit: 410000, expense: 210000 },
    { date: 'May', dateBn: 'মে', revenue: 780000, profit: 520000, expense: 260000 },
    { date: 'Jun', dateBn: 'জুন', revenue: 710000, profit: 480000, expense: 230000 },
    { date: 'Jul', dateBn: 'জুলাই', revenue: 850000, profit: 590000, expense: 260000 },
    { date: 'Aug', dateBn: 'আগস্ট', revenue: 920000, profit: 640000, expense: 280000 },
  ],
  yearly: [
    { date: '2021', dateBn: '২০২১', revenue: 4500000, profit: 2900000, expense: 1600000 },
    { date: '2022', dateBn: '২০২২', revenue: 6200000, profit: 4100000, expense: 2100000 },
    { date: '2023', dateBn: '২০২৩', revenue: 8400000, profit: 5600000, expense: 2800000 },
    { date: '2024', dateBn: '২০২৪', revenue: 11500000, profit: 7800000, expense: 3700000 },
    { date: '2025 (YTD)', dateBn: '২০২৫', revenue: 14200000, profit: 9800000, expense: 4400000 },
  ],
};
*/

// Category Chart Color Palette
const CATEGORY_COLORS = [
  "#0FBF9F", // Emerald
  "#3B82F6", // Blue
  "#F59E0B", // Amber
  "#8B5CF6", // Purple
  "#EC4899", // Pink
  "#06B6D4", // Cyan
  "#10B981", // Green
  "#F43F5E", // Rose
  "#6366F1", // Indigo
  "#14B8A6", // Teal
];

// Quick Reports Links (matching active reports from nav-config)
const quickReports = [
  {
    id: "sales-report",
    title: "Sales Report",
    titleBn: "বিক্রয় রিপোর্ট",
    subtitle: "Product wise sales",
    subtitleBn: "পণ্যভিত্তিক বিক্রয়",
    icon: ShoppingCart,
    iconColor: "text-blue-500 bg-blue-500/10 border-blue-500/20",
    path: "/reports/sales",
  },
  {
    id: "purchase-report",
    title: "Purchase Reports",
    titleBn: "ক্রয় রিপোর্ট",
    subtitle: "Supplier purchase history",
    subtitleBn: "সরবরাহকারীভিত্তিক ক্রয়",
    icon: Truck,
    iconColor: "text-purple-500 bg-purple-500/10 border-purple-500/20",
    path: "/reports/purchase",
  },
  {
    id: "inventory-report",
    title: "Inventory Report",
    titleBn: "ইনভেন্টরি রিপোর্ট",
    subtitle: "Stock summary & status",
    subtitleBn: "স্টকের সামগ্রিক বিবরণ",
    icon: Package,
    iconColor: "text-amber-500 bg-amber-500/10 border-amber-500/20",
    path: "/reports/inventory",
  },
  {
    id: "customers-report",
    title: "Customers",
    titleBn: "কাস্টমার",
    subtitle: "Customer ledger & dues",
    subtitleBn: "গ্রাহক লেজার ও বকেয়া",
    icon: Users,
    iconColor: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20",
    path: "/reports/customers",
  },
  {
    id: "suppliers-report",
    title: "Suppliers",
    titleBn: "সরবরাহকারী",
    subtitle: "Supplier ledger & payables",
    subtitleBn: "সরবরাহকারী লেজার ও দেনা",
    icon: Users,
    iconColor: "text-indigo-500 bg-indigo-500/10 border-indigo-500/20",
    path: "/reports/suppliers",
  },
  {
    id: "income-report",
    title: "Income Report",
    titleBn: "আয় রিপোর্ট",
    subtitle: "Revenue & other income",
    subtitleBn: "আয় ও রাজস্ব বিবরণী",
    icon: TrendingUp,
    iconColor: "text-teal-500 bg-teal-500/10 border-teal-500/20",
    path: "/reports/income",
  },
  {
    id: "expense-report",
    title: "Expense Report",
    titleBn: "ব্যয় রিপোর্ট",
    subtitle: "Category wise spend",
    subtitleBn: "খাতভিত্তিক খরচ",
    icon: TrendingDown,
    iconColor: "text-rose-500 bg-rose-500/10 border-rose-500/20",
    path: "/reports/expense",
  },
];

// Mini Sparkline SVG for Top Metric Cards
function MiniSparkline({
  data,
  color,
  gradientId,
  className,
}: {
  data: number[];
  color: string;
  gradientId: string;
  className?: string;
}) {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const width = 84;
  const height = 32;

  const points = data
    .map((val, idx) => {
      const x = (idx / (data.length - 1)) * width;
      const y = height - ((val - min) / range) * (height - 8) - 4;
      return `${x},${y}`;
    })
    .join(" ");

  const areaPoints = `0,${height} ${points} ${width},${height}`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={cn(
        "w-10 sm:w-[84px] h-4 sm:h-[32px] overflow-visible shrink-0",
        className,
      )}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.35} />
          <stop offset="100%" stopColor={color} stopOpacity={0.0} />
        </linearGradient>
      </defs>
      <polygon points={areaPoints} fill={`url(#${gradientId})`} />
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function DashboardPage() {
  const router = useRouter();
  const { formatCurrency, formatNumber } = useCurrency();
  const { t, isBangla } = useAppTranslation();
  const { currentBranchId } = useBranchStore();
  const branches = STATIC_BRANCHES;

  // api data
  const { data, isLoading: isLoadingDashboardStats } = useDashboardStats();
  const totalExpense = data?.totalExpense || 0;
  const totalProfit = data?.totalProfit || 0;
  const totalRevenue = data?.totalRevenue || 0;
  const totalSales = data?.totalSales || 0;

  const { data: whatDroveSales1, isLoading: isLoadingCategories } =
    useGetWhatDroveSales({ driver: "categories" });
  const { data: whatDroveSales2, isLoading: isLoadingTopSelling } =
    useGetWhatDroveSales({ driver: "products" });

  const { data: expenseSummary, isLoading: isLoadingExpenseSummary } =
    useExpenseSummary();

  const { data: items = [], isLoading: isLoadingItems } = useGetItems();
  const { data: expenseData, isLoading: isLoadingExpenseBreakdown } =
    useGetExpenseBreakDown();

  const expenseBreakdown: any[] = Array.isArray(expenseData?.categories)
    ? expenseData.categories
    : [];

  // const { revenue, sales } = dashboardStats;
  const salesCategories: any[] = whatDroveSales1?.categories?.data || [];
  const topSelling: any[] = whatDroveSales2?.products?.data || [];
  const totalExpense = expenseSummary?.allTime?.total ?? 0;
  const monthlyExpense = Number(expenseSummary?.thisMonth?.total ?? 0);

  // Prepared Expense Breakdown Data
  const expenseBreakdown = useMemo(() => {
    const categories: {
      id?: string;
      name?: string;
      nameBn?: string;
      total: number;
      color?: string;
    }[] = expenseSummary?.topCategories ?? [];
    if (monthlyExpense <= 0) return [];

    const amounts = categories
      .map((cat) => ({ ...cat, total: Number(cat.total) }))
      .filter((cat) => cat.total > 0);
    const otherTotal =
      monthlyExpense - amounts.reduce((sum, cat) => sum + cat.total, 0);
    if (otherTotal > 0) {
      amounts.push({
        id: "other",
        name: "Other",
        nameBn: "অন্যান্য",
        total: otherTotal,
      });
    }

    return amounts.map((cat, index) => ({
      id: cat.id || `exp-cat-${index}`,
      name: cat.name || "Expense",
      nameBn: cat.nameBn || cat.name || "ব্যয়",
      value: cat.total,
      percentage: Math.round((cat.total / monthlyExpense) * 100),
      amount: formatCurrency(cat.total),
      color: cat.color || CATEGORY_COLORS[index % CATEGORY_COLORS.length],
    }));
  }, [expenseSummary?.topCategories, monthlyExpense, formatCurrency]);

  const toalExpense =
    expenseData?.total ??
    expenseSummary?.allTime?.total ??
    expenseSummary?.alltime?.total ??
    expenseBreakdown.reduce(
      (sum: number, item: any) => sum + (Number(item.amount) || 0),
      0,
    );

  const nonZeroExpenseBreakdown = useMemo(
    () => expenseBreakdown.filter((item: any) => Number(item.amount) > 0),
    [expenseBreakdown],
  );

  // Prepared Category Data for Chart
  const categoryChartData = useMemo(() => {
    if (
      !salesCategories ||
      !Array.isArray(salesCategories) ||
      salesCategories.length === 0
    ) {
      return [];
    }
    return salesCategories.map((cat: any, index: number) => ({
      id: cat.id || `cat-${index}`,
      name: cat.name || (isBangla ? "অন্যান্য" : "Other"),
      value: Number(cat.share) || 0,
      share: cat.share,
      formattedShare: cat.formattedShare || `${cat.share}%`,
      amount: formatCurrency(cat.totalSales || 0),
      totalSales: Number(cat.totalSales) || 0,
      quantity: cat.quantity,
      color: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
    }));
  }, [salesCategories, formatCurrency, isBangla]);

  const totalCategorySales = useMemo(() => {
    return salesCategories.reduce(
      (acc: number, curr: any) => acc + (Number(curr.totalSales) || 0),
      0,
    );
  }, [salesCategories]);

  // Prepared Stock Status Metrics from real items
  const stockStatusMetrics = useMemo(() => {
    const list = Array.isArray(items) ? items : [];

    let lowStockCount = 0;
    let outOfStockCount = 0;
    let totalStockValue = 0;

    for (const item of list) {
      const stock = Number(item.currentStock) || 0;
      const minStock = Number(item.minStock) || 0;
      const isLow =
        Boolean(item.isLowStock) || (minStock > 0 && stock <= minStock);

      if (stock <= 0) {
        outOfStockCount++;
      } else if (isLow) {
        lowStockCount++;
      }

      const val =
        item.stockValue != null && !isNaN(Number(item.stockValue))
          ? Number(item.stockValue)
          : stock * (Number(item.costPrice) || 0);

      totalStockValue += val;
    }

    return {
      lowStockCount,
      outOfStockCount,
      totalProducts: list.length,
      totalStockValue,
    };
  }, [items]);
  // State
  const [dateRange, setDateRange] = useState<DateRangeOption>("7d");
  const [activePerformanceTab, setActivePerformanceTab] =
    useState<PerformanceTab>("revenue");
  const [performancePeriod, setPerformancePeriod] =
    useState<PerformancePeriod>("weekly");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const currentBranch = useMemo(() => {
    return branches?.find((b) => b.id === currentBranchId);
  }, [branches, currentBranchId]);

  // Active chart color based on active tab
  const activeTabColor = useMemo(() => {
    switch (activePerformanceTab) {
      case "profit":
        return "#0FBF9F"; // Emerald
      case "expense":
        return "#F43F5E"; // Rose
      case "revenue":
      default:
        return "#0FBF9F"; // Primary Emerald
    }
  }, [activePerformanceTab]);

  // Financial Performance comparison data from API
  const financialPerformanceData = useMemo(() => {
    return [
      {
        key: "revenue",
        name: isBangla ? "মোট আয়" : "Revenue",
        value: Number(totalProfit) || 0,
        amount: formatCurrency(totalRevenue || 0),
        color: "#0FBF9F",
      },
      {
        key: "expense",
        name: isBangla ? "মোট ব্যয়" : "Expense",
        value: Number(totalExpense) || 0,
        amount: formatCurrency(totalExpense || 0),
        color: "#F43F5E",
      },
      {
        key: "profit",
        name: isBangla ? "নিট লাভ" : "Net Profit",
        value: Number(totalProfit) || 0,
        amount: formatCurrency(totalProfit || 0),
        color: "#14B8A6",
      },
    ];
  }, [totalRevenue, isBangla, formatCurrency]);

  // Open AI modal or trigger AI assistant (commented out)
  // const handleOpenAiAssistant = () => {
  //   const event = new CustomEvent('openVoiceModal');
  //   window.dispatchEvent(event);
  // };

  return (
    <div className="min-h-screen bg-background/50 text-foreground pb-12 space-y-3 sm:space-y-6">
      {/* ========================================================================= */}
      {/* 1. TOP HEADER & BREADCRUMBS ROW                                           */}
      {/* ========================================================================= */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 sm:gap-4 pt-1">
        {/* Left Title & Breadcrumbs */}
        <div className="flex items-center gap-2.5 sm:gap-3.5">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shadow-sm shrink-0">
            <BarChart3 className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-3xl font-bold tracking-tight text-foreground">
                {isBangla ? "ড্যাশবোর্ড" : "Dashboard"}
              </h1>
            </div>
            <p className="text-[11px] sm:text-sm text-muted-foreground mt-0.5">
              {isBangla
                ? "এক নজরে ব্যবসার গুরুত্বপূর্ণ তথ্য ও বিশ্লেষণ"
                : "Business insights at a glance"}
            </p>
          </div>
        </div>

        {/* Right Controls: Date Range Selector & Branch Selector (single line on small devices) */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          {/* Date Range Dropdown */}
          {/* <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="flex-1 sm:flex-initial min-w-0 h-9 sm:h-10 px-2 sm:px-3.5 rounded-xl border-border bg-card hover:bg-muted/50 text-foreground font-medium shadow-xs gap-1 sm:gap-2 justify-between sm:justify-start"
              >
                <div className="flex items-center gap-1.5 min-w-0 truncate">
                  <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-muted-foreground shrink-0" />
                  <span className="text-[11px] sm:text-xs md:text-sm font-medium truncate">
                    {isBangla ? dateRangeLabels[dateRange].rangeTextBn : dateRangeLabels[dateRange].rangeTextEn}
                  </span>
                </div>
                <ChevronDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-muted-foreground shrink-0 ml-0.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 bg-card border-border rounded-xl shadow-lg">
              <DropdownMenuLabel className="text-xs text-muted-foreground font-medium px-2 py-1.5">
                {isBangla ? 'সময়সীমা নির্বাচন করুন' : 'Select Time Range'}
              </DropdownMenuLabel>
              <DropdownMenuSeparator className="bg-border" />
              {(Object.keys(dateRangeLabels) as DateRangeOption[]).map((key) => (
                <DropdownMenuItem
                  key={key}
                  onClick={() => setDateRange(key)}
                  className={cn(
                    'cursor-pointer text-xs font-medium px-2.5 py-2 rounded-lg flex items-center justify-between',
                    dateRange === key ? 'bg-primary/10 text-primary font-semibold' : 'text-foreground hover:bg-muted/50'
                  )}
                >
                  <span>{isBangla ? dateRangeLabels[key].bn : dateRangeLabels[key].en}</span>
                  {dateRange === key && <Check className="w-4 h-4 text-primary" />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu> */}

          {/* Branch Switcher Dropdown */}
          {/* <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="flex-1 sm:flex-initial min-w-0 h-9 sm:h-10 px-2 sm:px-3.5 rounded-xl border-border bg-card hover:bg-muted/50 text-foreground font-medium shadow-xs gap-1 sm:gap-2 justify-between sm:justify-start"
              >
                <div className="flex items-center gap-1.5 min-w-0 truncate">
                  <Building2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span className="text-[11px] sm:text-xs md:text-sm font-medium truncate">
                    {viewAllBranches
                      ? (isBangla ? 'সব শাখা' : 'All Branches')
                      : (currentBranch?.name || (isBangla ? 'ঢাকা শাখা' : 'Dhaka Branch'))}
                  </span>
                </div>
                <ChevronDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-muted-foreground shrink-0 ml-0.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 bg-card border-border rounded-xl shadow-lg">
              <DropdownMenuLabel className="text-xs text-muted-foreground font-medium px-2 py-1.5">
                {isBangla ? 'শাখা ফিল্টার' : 'Branch Filter'}
              </DropdownMenuLabel>
              <DropdownMenuSeparator className="bg-border" />
              <DropdownMenuItem
                onClick={() => setViewAllBranches(true)}
                className={cn(
                  'cursor-pointer text-xs font-medium px-2.5 py-2 rounded-lg flex items-center justify-between',
                  viewAllBranches ? 'bg-emerald-500/10 text-emerald-600 font-semibold' : 'text-foreground hover:bg-muted/50'
                )}
              >
                <span>{isBangla ? 'সব শাখা' : 'All Branches'}</span>
                {viewAllBranches && <Check className="w-4 h-4 text-emerald-600" />}
              </DropdownMenuItem>
              {branches && branches.length > 0 ? (
                branches.map((b) => (
                  <DropdownMenuItem
                    key={b.id}
                    onClick={() => {
                      setCurrentBranch(b.id);
                      setViewAllBranches(false);
                    }}
                    className={cn(
                      'cursor-pointer text-xs font-medium px-2.5 py-2 rounded-lg flex items-center justify-between',
                      !viewAllBranches && currentBranchId === b.id
                        ? 'bg-emerald-500/10 text-emerald-600 font-semibold'
                        : 'text-foreground hover:bg-muted/50'
                    )}
                  >
                    <span>{b.name}</span>
                    {!viewAllBranches && currentBranchId === b.id && <Check className="w-4 h-4 text-emerald-600" />}
                  </DropdownMenuItem>
                ))
              ) : (
                <DropdownMenuItem
                  onClick={() => setViewAllBranches(false)}
                  className="cursor-pointer text-xs font-medium px-2.5 py-2 rounded-lg text-foreground hover:bg-muted/50"
                >
                  <span>{isBangla ? 'ঢাকা প্রধান শাখা' : 'Dhaka Main Branch'}</span>
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu> */}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. TOP KPI SUMMARY METRIC CARDS (2x2 on mobile, slim & responsive)         */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        {/* Total Revenue Card */}
        <div className="bg-card border border-border/80 rounded-xl sm:rounded-2xl p-3 sm:p-4.5 shadow-xs hover:border-emerald-500/40 hover:shadow-md transition-all duration-200 relative overflow-hidden group flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-6.5 h-6.5 sm:w-9 sm:h-9 rounded-lg bg-emerald-500/10 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center justify-center shrink-0">
                <BarChart3 className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5" />
              </div>
              <p className="text-[11px] sm:text-xs font-medium text-muted-foreground truncate">
                {isBangla ? "মোট আয়" : "Total Revenue"}
              </p>
            </div>
            {/* <span className="inline-flex items-center gap-0.5 text-[10px] sm:text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
              <span>{revenue?.totalRevenue || 0}</span>
            </span> */}
          </div>

          <div className="flex items-end justify-between gap-1 mt-2 sm:mt-3">
            {isLoadingDashboardStats ? (
              <div className="h-6 sm:h-7 w-24 sm:w-28 rounded-lg bg-muted animate-pulse" />
            ) : (
              <h3 className="text-base sm:text-xl lg:text-2xl font-bold tracking-tight text-foreground font-mono truncate leading-none">
                {formatCurrency(totalRevenue)}
              </h3>
            )}
            {/* <MiniSparkline
              data={[40, 52, 48, 65, 58, 80, 95]}
              color="#0FBF9F"
              gradientId="grad-revenue"
              className="w-10 h-4 sm:w-[84px] sm:h-[30px]"
            /> */}
          </div>
        </div>

        {/* Total Expense Card */}
        <div className="bg-card border border-border/80 rounded-xl sm:rounded-2xl p-3 sm:p-4.5 shadow-xs hover:border-rose-500/40 hover:shadow-md transition-all duration-200 relative overflow-hidden group flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-6.5 h-6.5 sm:w-9 sm:h-9 rounded-lg bg-rose-500/10 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/20 flex items-center justify-center shrink-0">
                <Receipt className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5" />
              </div>
              <p className="text-[11px] sm:text-xs font-medium text-muted-foreground truncate">
                {isBangla ? "মোট ব্যয়" : "Total Expense"}
              </p>
            </div>
            {/* <span className="inline-flex items-center gap-0.5 text-[10px] sm:text-[11px] font-semibold text-rose-600 dark:text-rose-400 shrink-0">
              <span>{revenue?.totalExpenses || 0}</span>
            </span> */}
          </div>

          <div className="flex items-end justify-between gap-1 mt-2 sm:mt-3">
            {isLoadingExpenseBreakdown || isLoadingExpenseSummary ? (
              <div className="h-6 sm:h-7 w-24 sm:w-28 rounded-lg bg-muted animate-pulse" />
            ) : (
              <h3 className="text-base sm:text-xl lg:text-2xl font-bold tracking-tight text-foreground font-mono truncate leading-none">
                {formatCurrency(toalExpense || 0)}
              </h3>
            )}
            {/* <MiniSparkline
              data={[70, 65, 55, 60, 50, 48, 42]}
              color="#F43F5E"
              gradientId="grad-expense"
              className="w-10 h-4 sm:w-[84px] sm:h-[30px]"
            /> */}
          </div>
        </div>

        {/* Net Profit Card */}
        <div className="bg-card border border-border/80 rounded-xl sm:rounded-2xl p-3 sm:p-4.5 shadow-xs hover:border-teal-500/40 hover:shadow-md transition-all duration-200 relative overflow-hidden group flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-6.5 h-6.5 sm:w-9 sm:h-9 rounded-lg bg-teal-500/10 dark:bg-teal-500/15 text-teal-600 dark:text-teal-400 border border-teal-500/20 flex items-center justify-center shrink-0">
                <TrendingUp className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5" />
              </div>
              <p className="text-[11px] sm:text-xs font-medium text-muted-foreground truncate">
                {isBangla ? "মোট লাভ" : "Total Profit"}
              </p>
            </div>
            {/* <span className="inline-flex items-center gap-0.5 text-[10px] sm:text-[11px] font-semibold text-teal-600 dark:text-teal-400 shrink-0">
              <span>+18.6%</span>
            </span> */}
          </div>

          <div className="flex items-end justify-between gap-1 mt-2 sm:mt-3">
            {isLoadingDashboardStats ? (
              <div className="h-6 sm:h-7 w-24 sm:w-28 rounded-lg bg-muted animate-pulse" />
            ) : (
              <h3 className="text-base sm:text-xl lg:text-2xl font-bold tracking-tight text-foreground font-mono truncate leading-none">
                {formatCurrency(totalProfit)}
              </h3>
            )}
            {/* <MiniSparkline
              data={[30, 42, 38, 55, 62, 75, 88]}
              color="#14B8A6"
              gradientId="grad-profit"
              className="w-10 h-4 sm:w-[84px] sm:h-[30px]"
            /> */}
          </div>
        </div>

        {/* Sales Orders Card */}
        <div className="bg-card border border-border/80 rounded-xl sm:rounded-2xl p-3 sm:p-4.5 shadow-xs hover:border-blue-500/40 hover:shadow-md transition-all duration-200 relative overflow-hidden group flex flex-col justify-between">
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-6.5 h-6.5 sm:w-9 sm:h-9 rounded-lg bg-blue-500/10 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/20 flex items-center justify-center shrink-0">
                <ShoppingCart className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5" />
              </div>
              <p className="text-[11px] sm:text-xs font-medium text-muted-foreground truncate">
                {isBangla ? "বিক্রয় অর্ডার" : "Sales Orders"}
              </p>
            </div>
            {/* <span className="inline-flex items-center gap-0.5 text-[10px] sm:text-[11px] font-semibold text-blue-600 dark:text-blue-400 shrink-0">
              <span>+14.2%</span>
            </span> */}
          </div>

          <div className="flex items-end justify-between gap-1 mt-2 sm:mt-3">
            {isLoadingDashboardStats ? (
              <div className="h-6 sm:h-7 w-24 sm:w-28 rounded-lg bg-muted animate-pulse" />
            ) : (
              <h3 className="text-base sm:text-xl lg:text-2xl font-bold tracking-tight text-foreground font-mono truncate leading-none">
                {formatNumber(totalSales)}
              </h3>
            )}
            {/* <MiniSparkline
              data={[45, 48, 55, 62, 58, 70, 85]}
              color="#3B82F6"
              gradientId="grad-orders"
              className="w-10 h-4 sm:w-[84px] sm:h-[30px]"
            /> */}
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. MIDDLE SECTION: Performance Area Chart, Donut Category, Quick Reports  */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-5">
        {/* Left: Financial Performance Area Chart (Spans 5 cols on lg, 5 cols on xl) */}
        <div className="lg:col-span-5 bg-card border border-border/80 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            {/* Card Header & Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-base font-bold text-foreground tracking-tight">
                  {isBangla ? "আর্থিক পারফরম্যান্স" : "Financial Performance"}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                {/* Metric Tabs */}
                <div className="flex items-center bg-muted/60 p-0.5 rounded-lg border border-border text-xs">
                  <button
                    onClick={() => setActivePerformanceTab("revenue")}
                    className={cn(
                      "px-2.5 py-1 rounded-md font-medium transition-all",
                      activePerformanceTab === "revenue"
                        ? "bg-card text-emerald-600 dark:text-emerald-400 shadow-xs font-semibold"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {isBangla ? "আয়" : "Revenue"}
                  </button>
                  <button
                    onClick={() => setActivePerformanceTab("profit")}
                    className={cn(
                      "px-2.5 py-1 rounded-md font-medium transition-all",
                      activePerformanceTab === "profit"
                        ? "bg-card text-emerald-600 dark:text-emerald-400 shadow-xs font-semibold"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {isBangla ? "লাভ" : "Profit"}
                  </button>
                  <button
                    onClick={() => setActivePerformanceTab("expense")}
                    className={cn(
                      "px-2.5 py-1 rounded-md font-medium transition-all",
                      activePerformanceTab === "expense"
                        ? "bg-card text-rose-600 dark:text-rose-400 shadow-xs font-semibold"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {isBangla ? "ব্যয়" : "Expense"}
                  </button>
                </div>

                {/* Period Switcher Dropdown (commented out) */}
                {/*
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="h-7 px-2 text-xs font-medium text-muted-foreground hover:text-foreground bg-muted/40 hover:bg-muted/70 rounded-lg border border-border flex items-center gap-1 transition-colors">
                      <span className="capitalize">{isBangla ? (performancePeriod === 'weekly' ? 'সাপ্তাহিক' : performancePeriod === 'monthly' ? 'মাসিক' : 'বার্ষিক') : performancePeriod}</span>
                      <ChevronDown className="w-3 h-3" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-32 bg-card border-border rounded-xl">
                    <DropdownMenuItem onClick={() => setPerformancePeriod('weekly')} className="text-xs cursor-pointer">
                      {isBangla ? 'সাপ্তাহিক' : 'Weekly'}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setPerformancePeriod('monthly')} className="text-xs cursor-pointer">
                      {isBangla ? 'মাসিক' : 'Monthly'}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setPerformancePeriod('yearly')} className="text-xs cursor-pointer">
                      {isBangla ? 'বার্ষিক' : 'Yearly'}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                */}
              </div>
            </div>

            {/* Active Metric Summary */}
            <div className="flex items-baseline gap-2 mb-2">
              {isLoadingDashboardStats ? (
                <div className="h-7 w-28 rounded-lg bg-muted animate-pulse" />
              ) : (
                <span className="text-xl sm:text-2xl font-bold font-mono tracking-tight text-foreground">
                  {formatCurrency(
                    activePerformanceTab === "revenue"
                      ? totalRevenue
                      : activePerformanceTab === "expense"
                        ? totalExpense || 0
                        : totalProfit || 0,
                  )}
                </span>
              )}
              <span className="text-xs font-medium text-muted-foreground">
                {activePerformanceTab === "revenue"
                  ? isBangla
                    ? "মোট আয়"
                    : "Total Revenue"
                  : activePerformanceTab === "expense"
                    ? isBangla
                      ? "মোট ব্যয়"
                      : "Total Expense"
                    : isBangla
                      ? "নিট লাভ"
                      : "Net Profit"}
              </span>
            </div>

            {/* Performance Chart Area */}
            <div className="h-56 w-full relative pt-1">
              {isLoadingDashboardStats ? (
                <div className="w-full h-full flex flex-col justify-end gap-2 px-4 pb-2 pt-6 animate-pulse">
                  <div className="flex-1 flex items-end justify-around gap-6 border-b border-border/60 pb-2">
                    <div className="w-12 h-[78%] rounded-t-lg bg-muted" />
                    <div className="w-12 h-[48%] rounded-t-lg bg-muted" />
                    <div className="w-12 h-[62%] rounded-t-lg bg-muted" />
                  </div>
                  <div className="flex items-center justify-around gap-6">
                    <div className="w-12 h-3 rounded bg-muted/80" />
                    <div className="w-12 h-3 rounded bg-muted/80" />
                    <div className="w-12 h-3 rounded bg-muted/80" />
                  </div>
                </div>
              ) : (
                mounted && (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={financialPerformanceData}
                      margin={{ top: 12, right: 10, left: -15, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient
                          id="barGradRevenue"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="0%"
                            stopColor="#0FBF9F"
                            stopOpacity={0.9}
                          />
                          <stop
                            offset="100%"
                            stopColor="#0FBF9F"
                            stopOpacity={0.4}
                          />
                        </linearGradient>
                        <linearGradient
                          id="barGradExpense"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="0%"
                            stopColor="#F43F5E"
                            stopOpacity={0.9}
                          />
                          <stop
                            offset="100%"
                            stopColor="#F43F5E"
                            stopOpacity={0.4}
                          />
                        </linearGradient>
                        <linearGradient
                          id="barGradProfit"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="0%"
                            stopColor="#14B8A6"
                            stopOpacity={0.9}
                          />
                          <stop
                            offset="100%"
                            stopColor="#14B8A6"
                            stopOpacity={0.4}
                          />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="var(--border)"
                        opacity={0.6}
                      />
                      <XAxis
                        dataKey="name"
                        tickLine={false}
                        axisLine={false}
                        tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                        dy={8}
                      />
                      <YAxis
                        tickLine={false}
                        axisLine={false}
                        tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                        tickFormatter={(val) => {
                          if (val >= 100000)
                            return `৳${(val / 100000).toFixed(1)}L`;
                          if (val >= 1000)
                            return `৳${(val / 1000).toFixed(0)}k`;
                          return `৳${val}`;
                        }}
                      />
                      <Tooltip
                        cursor={{ fill: "var(--muted)", opacity: 0.15 }}
                        formatter={(val: any, name: any, item: any) => [
                          formatCurrency(val),
                          item.payload.name,
                        ]}
                        contentStyle={{
                          backgroundColor: "var(--card)",
                          borderColor: "var(--border)",
                          borderRadius: "12px",
                          fontSize: "12px",
                        }}
                      />
                      <Bar
                        dataKey="value"
                        radius={[8, 8, 0, 0]}
                        maxBarSize={52}
                      >
                        {financialPerformanceData.map((entry) => {
                          const isSelected = activePerformanceTab === entry.key;
                          const gradId =
                            entry.key === "revenue"
                              ? "url(#barGradRevenue)"
                              : entry.key === "expense"
                                ? "url(#barGradExpense)"
                                : "url(#barGradProfit)";
                          return (
                            <Cell
                              key={entry.key}
                              fill={gradId}
                              stroke={entry.color}
                              strokeWidth={isSelected ? 2 : 1}
                              opacity={isSelected ? 1 : 0.6}
                              className="cursor-pointer transition-all duration-200"
                              onClick={() =>
                                setActivePerformanceTab(
                                  entry.key as PerformanceTab,
                                )
                              }
                            />
                          );
                        })}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )
              )}
            </div>
          </div>

          {/* Chart Footer Link */}
          <div className="flex items-center justify-between pt-3 mt-2 border-t border-border/50 text-xs">
            {/* <span className="text-emerald-600 dark:text-emerald-400 font-medium inline-flex items-center gap-1 font-mono">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>
                {totalRevenue > 0
                  ? `${(((revenue?.netProfit || 0) / revenue?.totalRevenue) * 100).toFixed(1)}% ${isBangla ? "মার্জিন" : "Net Margin"}`
                  : isBangla
                    ? "আর্থিক বিবরণী"
                    : "Financial Performance"}
              </span>
            </span> */}
            <Link
              href="/reports/finance"
              className="text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 font-medium inline-flex items-center gap-1 transition-colors group"
            >
              <span>
                {isBangla ? "বিস্তারিত রিপোর্ট দেখুন" : "View Detailed Report"}
              </span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </div>

        {/* Center: Sales by Category Donut Chart (Spans 4 cols on lg) */}
        <div className="lg:col-span-4 bg-card border border-border/80 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-base font-bold text-foreground tracking-tight">
                {isBangla ? "ক্যাটাগরি অনুযায়ী বিক্রয়" : "Sales by Category"}
              </h2>
            </div>

            {/* Donut Chart with Center Text */}
            <div className="h-44 w-full relative flex items-center justify-center my-1">
              {isLoadingCategories ? (
                <div className="w-full h-full flex items-center justify-center animate-pulse">
                  <div className="w-36 h-36 rounded-full border-[18px] border-muted flex flex-col items-center justify-center gap-1.5">
                    <div className="w-14 h-4 rounded bg-muted" />
                    <div className="w-10 h-2.5 rounded bg-muted/70" />
                  </div>
                </div>
              ) : categoryChartData.length === 0 ? (
                <div className="w-full h-full flex flex-col items-center justify-center text-center p-3">
                  <BarChart3 className="w-8 h-8 text-muted-foreground/30 mb-1" />
                  <p className="text-xs text-muted-foreground">
                    {isBangla
                      ? "কোনো ক্যাটাগরির বিক্রয়ের তথ্য নেই"
                      : "No category sales data"}
                  </p>
                </div>
              ) : (
                <>
                  {mounted && (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoryChartData}
                          cx="50%"
                          cy="50%"
                          innerRadius={55}
                          outerRadius={75}
                          paddingAngle={categoryChartData.length > 1 ? 3 : 0}
                          dataKey="value"
                          stroke="none"
                        >
                          {categoryChartData.map((entry) => (
                            <Cell key={`cell-${entry.id}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(val: any, name: any, item: any) => [
                            `${item.payload.formattedShare} (${item.payload.amount})`,
                            item.payload.name || name,
                          ]}
                          contentStyle={{
                            backgroundColor: "var(--card)",
                            borderColor: "var(--border)",
                            borderRadius: "12px",
                            fontSize: "12px",
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                  {/* Center Text Overlay */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                    <span className="text-base sm:text-lg font-bold text-foreground font-mono leading-tight">
                      {formatCurrency(totalCategorySales || 0)}
                    </span>
                    <span className="text-[10px] text-muted-foreground font-medium">
                      {isBangla ? "মোট বিক্রয়" : "Total Sales"}
                    </span>
                  </div>
                </>
              )}
            </div>

            {/* Category Breakdown Legend */}
            <div className="space-y-2 mt-3 pt-3 border-t border-border/50 max-h-48 overflow-y-auto pr-1">
              {isLoadingCategories ? (
                <div className="space-y-2.5 animate-pulse">
                  {[1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full bg-muted shrink-0" />
                        <div className="h-3 w-24 rounded bg-muted" />
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="h-3 w-12 rounded bg-muted/70" />
                        <div className="h-3 w-10 rounded bg-muted" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : categoryChartData.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-2">
                  {isBangla
                    ? "কোনো ক্যাটাগরি পাওয়া যায়নি"
                    : "No categories found"}
                </p>
              ) : (
                categoryChartData.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0 pr-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span
                        className="text-foreground font-medium truncate"
                        title={cat.name}
                      >
                        {cat.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-muted-foreground font-mono text-[11px]">
                        {cat.amount}
                      </span>
                      <span className="font-semibold text-foreground font-mono w-12 text-right">
                        {cat.formattedShare}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right: Quick Reports Navigation Hub (Spans 3 cols on lg) */}
        <div className="lg:col-span-3 bg-card border border-border/80 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-3.5">
              <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <Zap className="w-4 h-4" />
              </div>
              <h2 className="text-base font-bold text-foreground tracking-tight">
                {isBangla ? "কুইক রিপোর্টস" : "Quick Reports"}
              </h2>
            </div>
            <div className="space-y-1.5">
              {quickReports.map((report) => {
                const IconComp = report.icon;
                return (
                  <Link
                    key={report.id}
                    href={report.path}
                    className="flex items-center justify-between p-2.5 rounded-xl hover:bg-muted/60 border border-transparent hover:border-border/80 transition-all duration-150 group"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={cn(
                          "w-8 h-8 rounded-lg flex items-center justify-center border shrink-0",
                          report.iconColor,
                        )}
                      >
                        <IconComp className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                          {isBangla ? report.titleBn : report.title}
                        </h4>
                        <p className="text-[10px] text-muted-foreground">
                          {isBangla ? report.subtitleBn : report.subtitle}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground/60 group-hover:text-foreground group-hover:translate-x-0.5 transition-all" />
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4. BOTTOM GRID: Top Selling, Expense Breakdown, Stock, Health, AI & Recent */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5">
        {/* Card 1: Top Selling Products (Spans 4 cols on lg) */}
        <div className="lg:col-span-4 bg-card border border-border/80 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="text-base">🏆</span>
                <h3 className="text-sm font-bold text-foreground tracking-tight">
                  {isBangla ? "শীর্ষ বিক্রীত পণ্য" : "Top Selling Products"}
                </h3>
              </div>
              <Link
                href="/reports/sales"
                className="text-xs text-primary hover:underline font-medium"
              >
                {isBangla ? "সব দেখুন" : "View All"}
              </Link>
            </div>

            {isLoadingTopSelling ? (
              <div className="space-y-3">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="animate-pulse space-y-1.5">
                    <div className="flex justify-between">
                      <div className="h-3.5 bg-muted rounded w-36" />
                      <div className="h-3.5 bg-muted rounded w-10" />
                    </div>
                    <div className="h-2 bg-muted/60 rounded-full" />
                  </div>
                ))}
              </div>
            ) : topSelling.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                {isBangla
                  ? "কোনো পণ্য বিক্রয়ের তথ্য পাওয়া যায়নি"
                  : "No top selling products found"}
              </div>
            ) : (
              <div className="space-y-3.5">
                {topSelling.slice(0, 5).map((prod: any, idx: number) => {
                  const shareVal = Number(prod.share) || 0;
                  return (
                    <div key={prod.id || idx} className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          {prod.imageUrl ? (
                            <img
                              src={prod.imageUrl}
                              alt={prod.name}
                              className="w-7 h-7 rounded-md object-cover border border-border/60 shrink-0 bg-muted"
                              onError={(e) => {
                                (e.target as HTMLElement).style.display =
                                  "none";
                              }}
                            />
                          ) : (
                            <span className="w-5 h-5 rounded flex items-center justify-center text-[10px] font-bold text-muted-foreground bg-muted shrink-0 font-mono">
                              {prod.rankNumber || idx + 1}
                            </span>
                          )}
                          <div className="min-w-0 flex-1">
                            <span
                              className="font-medium text-foreground truncate block leading-snug"
                              title={prod.name}
                            >
                              {prod.name}
                            </span>
                            {prod.subtitle && (
                              <span className="text-[10px] text-muted-foreground truncate block leading-tight">
                                {prod.subtitle}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono text-xs block">
                            {prod.formattedShare || `${shareVal}%`}
                          </span>
                          <span className="text-[10px] text-muted-foreground font-mono block">
                            {formatCurrency(prod.totalSales || 0)}
                          </span>
                        </div>
                      </div>

                      <div className="w-full bg-muted/60 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${Math.min(Math.max(shareVal, 0), 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Card 2: Expense Breakdown (Spans 4 cols on lg) */}
        <div className="lg:col-span-4 bg-card border border-border/80 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Receipt className="w-4 h-4 text-rose-500" />
              <h3 className="text-sm font-bold text-foreground tracking-tight">
                {isBangla ? "ব্যয়ের বিভাজন" : "Expense Breakdown"}
              </h3>
            </div>

            {/* Expense Donut Chart */}
            <div className="h-36 w-full relative flex items-center justify-center my-1">
              {isLoadingExpenseBreakdown ? (
                <div className="w-full h-full flex items-center justify-center animate-pulse">
                  <div className="w-32 h-32 rounded-full border-[16px] border-muted flex flex-col items-center justify-center gap-1.5">
                    <div className="w-12 h-4 rounded bg-muted" />
                    <div className="w-9 h-2 rounded bg-muted/70" />
                  </div>
                </div>
              ) : expenseBreakdown.length === 0 ? (
                <div className="w-full h-full flex flex-col items-center justify-center text-center p-3">
                  <Receipt className="w-8 h-8 text-muted-foreground/30 mb-1" />
                  <p className="text-xs text-muted-foreground">
                    {isBangla
                      ? "এই মাসে কোনো ব্যয় নেই"
                      : "No expenses this month"}
                  </p>
                </div>
              ) : (
                <>
                  {mounted && (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={
                            expenseBreakdown.some((e) => Number(e.amount) > 0)
                              ? expenseBreakdown
                              : [{ id: "empty", amount: 1, color: "#334155" }]
                          }
                          cx="50%"
                          cy="50%"
                          innerRadius={48}
                          outerRadius={65}
                          paddingAngle={
                            expenseBreakdown.filter((e) => Number(e.amount) > 0)
                              .length > 1
                              ? 3
                              : 0
                          }
                          dataKey="amount"
                          stroke="none"
                        >
                          {(expenseBreakdown.some((e) => Number(e.amount) > 0)
                            ? expenseBreakdown
                            : [{ id: "empty", color: "#334155" }]
                          ).map((entry: any) => (
                            <Cell
                              key={`exp-${entry.id}`}
                              fill={entry.color || "#6B7280"}
                            />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(val: any, name: any, item: any) => {
                            if (item?.payload?.id === "empty") {
                              return [
                                formatCurrency(0),
                                isBangla ? "কোনো ব্যয় নেই" : "No Expenses",
                              ];
                            }
                            return [
                              `${formatCurrency(item.payload.amount ?? 0)} (${item.payload.percentage ?? 0}%)`,
                              isBangla
                                ? item.payload.nameBn || item.payload.name
                                : item.payload.name,
                            ];
                          }}
                          contentStyle={{
                            backgroundColor: "var(--card)",
                            borderColor: "var(--border)",
                            borderRadius: "12px",
                            fontSize: "12px",
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                  {/* Center Text Overlay */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                    <span className="text-base font-bold text-foreground font-mono leading-tight">
                      {formatCurrency(monthlyExpense)}
                    </span>
                    <span className="text-[9px] text-muted-foreground font-medium">
                      {isBangla ? "এই মাসের ব্যয়" : "This Month’s Expense"}
                    </span>
                  </div>
                </>
              )}
            </div>

            {/* Legend */}
            <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-border/50 max-h-40 overflow-y-auto pr-1">
              {isLoadingExpenseBreakdown
                ? [1, 2, 3, 4, 5, 6].map((i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between gap-2 p-1.5 rounded-lg bg-muted/30 animate-pulse"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <div className="w-2 h-2 rounded-full bg-muted shrink-0" />
                        <div className="h-3 w-14 rounded bg-muted" />
                      </div>
                      <div className="h-3 w-8 rounded bg-muted shrink-0" />
                    </div>
                  ))
                : expenseBreakdown.map((item: any) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between text-[11px] p-1.5 rounded-lg bg-muted/30"
                    >
                      <div className="flex items-center gap-1.5 min-w-0 pr-1">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span
                          className="text-muted-foreground truncate"
                          title={
                            isBangla ? item.nameBn || item.name : item.name
                          }
                        >
                          {isBangla ? item.nameBn || item.name : item.name}
                        </span>
                      </div>
                      <span className="font-bold text-foreground font-mono shrink-0">
                        {formatCurrency(item.amount)}
                      </span>
                    </div>
                  ))}
            </div>
          </div>
        </div>

        {/* Card 3: Stock Status & Business Health (Spans 4 cols on lg) */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="bg-card border border-border/80 rounded-2xl p-4.5 shadow-xs">
            <div className="flex items-center gap-2 mb-3">
              <Package className="w-4 h-4 text-amber-500" />
              <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">
                {isBangla ? "স্টক অবস্থা" : "Stock Status"}
              </h3>
            </div>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                  {isBangla ? "লো স্টক" : "Low Stock"}
                </span>
                <Badge
                  variant="outline"
                  className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 font-bold px-2 py-0.5 text-xs"
                >
                  {isLoadingItems ? (
                    <span className="w-4 h-3 bg-amber-500/20 animate-pulse rounded inline-block" />
                  ) : (
                    formatNumber(stockStatusMetrics.lowStockCount)
                  )}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                  {isBangla ? "আউট অফ স্টক" : "Out of Stock"}
                </span>
                <Badge
                  variant="outline"
                  className="bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20 font-bold px-2 py-0.5 text-xs"
                >
                  {isLoadingItems ? (
                    <span className="w-4 h-3 bg-rose-500/20 animate-pulse rounded inline-block" />
                  ) : (
                    formatNumber(stockStatusMetrics.outOfStockCount)
                  )}
                </Badge>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-border/40">
                <span className="text-muted-foreground">
                  {isBangla ? "মোট পণ্য আইটেম" : "Total Products"}
                </span>
                <span className="font-bold text-foreground font-mono">
                  {isLoadingItems ? (
                    <span className="w-10 h-3.5 bg-muted animate-pulse rounded inline-block" />
                  ) : (
                    formatNumber(stockStatusMetrics.totalProducts)
                  )}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">
                  {isBangla ? "বর্তমান স্টক মূল্য" : "Stock Value"}
                </span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                  {isLoadingItems ? (
                    <span className="w-16 h-3.5 bg-muted animate-pulse rounded inline-block" />
                  ) : (
                    formatCurrency(stockStatusMetrics.totalStockValue)
                  )}
                </span>
              </div>
            </div>
          </div>

          {/* <div className="bg-card border border-border/80 rounded-2xl p-4.5 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="text-rose-500 text-sm">❤️</span>
                <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">
                  {isBangla ? 'ব্যবসায়িক স্বাস্থ্য' : 'Business Health'}
                </h3>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="relative w-16 h-16 rounded-full border-4 border-emerald-500/20 flex items-center justify-center shrink-0">
                <div className="absolute inset-0 rounded-full border-4 border-emerald-500 border-t-transparent animate-spin-slow" />
                <div className="text-center">
                  <span className="text-base font-bold text-emerald-600 dark:text-emerald-400 font-mono block leading-none">
                    92
                  </span>
                  <span className="text-[8px] text-muted-foreground block">/100</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-x-2 gap-y-1.5 text-[11px]">
                <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{isBangla ? 'বিক্রয় প্রবৃদ্ধি' : 'Sales Growth'}</span>
                </div>
                <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{isBangla ? 'লাভজনকতা' : 'Profitability'}</span>
                </div>
                <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{isBangla ? 'ক্যাশ ফ্লো' : 'Cash Flow'}</span>
                </div>
                <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{isBangla ? 'কম ঝুঁকি' : 'Low Risk'}</span>
                </div>
              </div>
            </div>
          </div> */}
        </div>

        {/* Card 4: Recent Generated Reports Table (Commented Out) */}
        {/*
        <div className="lg:col-span-7 bg-card border border-border/80 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-sm font-bold text-foreground tracking-tight">
                  {isBangla ? 'সাম্প্রতিক রিপোর্টসমূহ' : 'Recent Reports'}
                </h3>
              </div>
              <Link
                href="/reports/sales"
                className="text-xs text-primary hover:underline font-medium"
              >
                {isBangla ? 'সব দেখুন' : 'View All'}
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border/60 text-muted-foreground font-semibold">
                    <th className="pb-2.5 font-medium">{isBangla ? 'রিপোর্টের নাম' : 'Report Name'}</th>
                    <th className="pb-2.5 font-medium">{isBangla ? 'ধরন' : 'Type'}</th>
                    <th className="pb-2.5 font-medium">{isBangla ? 'জেনারেট সময়' : 'Generated On'}</th>
                    <th className="pb-2.5 font-medium text-right">{isBangla ? 'অ্যাকশন' : 'Action'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                </tbody>
              </table>
            </div>
          </div>
        </div>
        */}

        {/* Card 5: AI Insights Card (Commented Out) */}
        {/*
        <div className="lg:col-span-5 bg-gradient-to-br from-card via-card to-emerald-500/5 border border-emerald-500/20 rounded-2xl p-5 shadow-xs flex flex-col justify-between relative overflow-hidden">
          <div>
            <div className="flex items-center gap-2 mb-3.5">
              <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-foreground tracking-tight flex items-center gap-1.5">
                <span>{isBangla ? 'এআই ইনসাইটস' : 'AI Insights'}</span>
                <span className="text-[10px] font-normal px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  Smart AI
                </span>
              </h3>
            </div>

            <div className="space-y-3">
              // Insight 1: Sales
              <div className="flex items-start gap-3 p-2.5 rounded-xl bg-muted/40 border border-border/50">
                <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                  <TrendingUp className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-foreground">
                    {isBangla ? 'বিক্রয় বৃদ্ধি পেয়েছে ১৮%' : 'Sales increased by 18%'}
                  </h4>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    {isBangla ? 'গত সপ্তাহের তুলনায় বিক্রয় সর্বোচ্চ পর্যায়ে পৌঁছেছে।' : 'Compared to last week, sales reached a strong peak.'}
                  </p>
                </div>
              </div>

              // Insight 2: Low Stock
              <div className="flex items-start gap-3 p-2.5 rounded-xl bg-muted/40 border border-border/50">
                <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-foreground">
                    {isBangla ? '৬টি পণ্যের স্টক কম রয়েছে' : '6 products are low in stock'}
                  </h4>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    {isBangla ? 'স্টকআউট এড়াতে দ্রুত রিস্টক অর্ডার দেওয়ার পরামর্শ।' : 'Reorder recommended to avoid impending stockouts.'}
                  </p>
                </div>
              </div>

              // Insight 3: Profit Margin
              <div className="flex items-start gap-3 p-2.5 rounded-xl bg-muted/40 border border-border/50">
                <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
                  <Info className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-foreground">
                    {isBangla ? 'প্রফিট মার্জিন ১২% বৃদ্ধি' : 'Profit margin is 12% higher'}
                  </h4>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    {isBangla ? 'কার্যকর ব্যয় নিয়ন্ত্রণের ফলে মার্জিন সন্তোষজনক।' : 'Effective operational expense control resulted in high performance.'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          // AI CTA Button
          <div className="mt-4 pt-3 border-t border-border/50">
            <Button
              onClick={handleOpenAiAssistant}
              className="w-full h-9 bg-emerald-600 hover:bg-emerald-700 text-white dark:bg-emerald-600 dark:hover:bg-emerald-500 font-semibold rounded-xl text-xs flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isBangla ? 'হ্যালো খাতা এআই-কে জিজ্ঞাসা করুন' : 'Ask HelloKhata AI'}</span>
            </Button>
          </div>
        </div>
        */}
      </div>
    </div>
  );
}
