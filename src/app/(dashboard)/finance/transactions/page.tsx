"use client";

import React, { useState, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/common";
import { KPICard } from "@/components/ui/premium";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { useAppTranslation, useCurrency } from "@/hooks/useAppTranslation";
import { useGetTransactions } from "@/hooks/api/useFinance";
import { useGetBranches } from "@/hooks/api/useBranches";
import { PaginationHelper } from "@/components/shared/PaginationHelper";
import { cn } from "@/lib/utils";
import {
  ArrowLeftRight,
  RefreshCw,
  Search,
  Download,
  Coins,
  FileClock,
  FileText,
  Eye,
  Loader2,
  Scale,
  Calendar,
  Banknote,
  Landmark,
  Wallet,
} from "lucide-react";
import { useGetPaymentMethodStatus } from "@/hooks/api/usePaymentMethod";

export interface Transaction {
  id: string;
  transactionType: string;
  flow: "IN" | "OUT" | string;
  amount: number;
  date: string;
  title?: string | null;
  description?: string | null;
  reference?: string | null;
  partyId?: string | null;
  partyName?: string | null;
  categoryId?: string | null;
  categoryName?: string | null;
  branchId?: string | null;
  accountId?: string | null;
  mode?: string | null;
  receipt?: string | null;
  createdAt?: string;
}

export default function FinanceTransactionsPage() {
  const { isBangla } = useAppTranslation();
  const { formatCurrency } = useCurrency();

  // State Management
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedType, setSelectedType] = useState("all");
  const [selectedMethod, setSelectedMethod] = useState("all");
  const [selectedFlow, setSelectedFlow] = useState("all");
  const [selectedBranch, setSelectedBranch] = useState("all");

  React.useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchTerm), 500);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // API Hooks
  const { data: branches } = useGetBranches();
  const { data: stats, isLoading: isLoadingStats } =
    useGetPaymentMethodStatus();

  console.log(stats);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  const {
    data: responseData,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useGetTransactions({
    search: debouncedSearch || undefined,
    type: selectedType === "all" ? undefined : selectedType,
    flow: selectedFlow === "all" ? undefined : selectedFlow,
    branchId: selectedBranch === "all" ? undefined : selectedBranch,
    page: currentPage,
    limit: itemsPerPage,
  });

  const transactionsList = responseData?.data || [];
  const meta = responseData?.meta || {
    totalPages: 1,
    total: 0,
    totalIn: 0,
    totalOut: 0,
    netFlow: 0,
  };
  const totalPages = meta.totalPages || 1;

  // const {data:stats, isLoading:isLoadingStats}=();

  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedType, selectedMethod, selectedFlow, selectedBranch]);

  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [activeTransaction, setActiveTransaction] =
    useState<Transaction | null>(null);

  const handleOpenDetails = (txn: Transaction) => {
    setActiveTransaction(txn);
    setIsDetailsOpen(true);
  };

  // Helper date formatter
  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return "-";
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toISOString().split("T")[0];
    } catch {
      return dateStr || "-";
    }
  };

  console.log(stats);
  // Stats from API
  const totalLiquid = stats?.totalLiquidity ?? 0;
  const totalCash = stats?.cashLiquidity ?? 0;
  const totalBank = stats?.bankLiquidity ?? 0;
  const totalWallet = stats?.walletLiquidity ?? 0;
  const activeAccounts = stats?.totalAccounts ?? 0;

  console.log(totalLiquid);
  const handleExport = (type: string) => {
    alert(
      isBangla
        ? `${type} এক্সপোর্ট সিমুলেশন সম্পন্ন!`
        : `${type} export simulation completed!`,
    );
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* 1. Breadcrumbs Header */}
      <PageHeader
        title={isBangla ? "লেনদেন খাতা রেজিস্টার" : "Transactions Ledger"}
        subtitle={
          isBangla
            ? "আপনার ব্যবসায়ের সমস্ত আর্থিক লেনদেন দেখুন, রেকর্ড করুন এবং পরিচালনা করুন।"
            : "View, record, and manage every financial transaction ledger across your business."
        }
        showBack
        fallbackHref="/finance"
        actions={
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isFetching}
              className="gap-1.5 text-xs h-8 sm:h-9"
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5", isFetching && "animate-spin")}
              />
              <span>{isBangla ? "রিফ্রেশ" : "Refresh"}</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleExport("Excel")}
              className="gap-1.5 text-xs h-8 sm:h-9"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{isBangla ? "এক্সপোর্ট" : "Export"}</span>
            </Button>
          </div>
        }
      />

      {/* 2. Dynamic Summary Cards (Liquidity Overview) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
        {isLoadingStats ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-20 sm:h-28 rounded-xl sm:rounded-2xl bg-muted/30 animate-pulse border border-border/40"
            />
          ))
        ) : (
          <>
            <KPICard
              title="Total Liquidity"
              titleBn="সর্বমোট তারল্য"
              value={totalLiquid}
              prefix="৳"
              subtext={`${activeAccounts} accounts active`}
              subtextBn={`${activeAccounts} টি অ্যাকাউন্ট সক্রিয়`}
              icon={<Coins className="h-4 w-4 sm:h-5 sm:w-5" />}
              iconColor="emerald"
              isBangla={isBangla}
              compactOnMobile
              className="p-2.5 sm:p-5 rounded-xl sm:rounded-2xl"
            />
            <KPICard
              title="Cash Vault"
              titleBn="ক্যাশ ভল্ট"
              value={totalCash}
              prefix="৳"
              subtext="Physical cash"
              subtextBn="নগদ তহবিল"
              icon={<Banknote className="h-4 w-4 sm:h-5 sm:w-5" />}
              iconColor="warning"
              isBangla={isBangla}
              compactOnMobile
              className="p-2.5 sm:p-5 rounded-xl sm:rounded-2xl"
            />
            <KPICard
              title="Bank Balance"
              titleBn="ব্যাংক ব্যালেন্স"
              value={totalBank}
              prefix="৳"
              subtext="Bank accounts"
              subtextBn="ব্যাংক হিসাব"
              icon={<Landmark className="h-4 w-4 sm:h-5 sm:w-5" />}
              iconColor="indigo"
              isBangla={isBangla}
              compactOnMobile
              className="p-2.5 sm:p-5 rounded-xl sm:rounded-2xl"
            />
            <KPICard
              title="Wallet Balance"
              titleBn="ওয়ালেট ব্যালেন্স"
              value={totalWallet}
              prefix="৳"
              subtext="Mobile banking"
              subtextBn="মোবাইল ব্যাংকিং"
              icon={<Wallet className="h-4 w-4 sm:h-5 sm:w-5" />}
              iconColor="indigo"
              isBangla={isBangla}
              compactOnMobile
              className="p-2.5 sm:p-5 rounded-xl sm:rounded-2xl"
            />
          </>
        )}
      </div>

      {/* 3. Filters Bar */}
      <div className="bg-card border border-border/50 rounded-xl p-3 sm:p-4 shadow-sm">
        <div className="flex flex-col md:flex-row gap-2.5 sm:gap-3">
          {/* Row 1 on mobile: Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground shrink-0" />
            <Input
              placeholder={
                isBangla
                  ? "লেনদেন খুঁজুন (আইডি, নাম, পার্টি)..."
                  : "Search (ID, name, party)..."
              }
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 text-xs sm:text-sm h-9 sm:h-10"
            />
          </div>

          {/* Branch (Desktop only) */}
          <div className="hidden md:block">
            <Select value={selectedBranch} onValueChange={setSelectedBranch}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder={isBangla ? "শাখা" : "Branch"} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  {isBangla ? "সব শাখা" : "All Branches"}
                </SelectItem>
                {branches?.map((b: any) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Row 2 on mobile: Flow and Type side-by-side */}
          <div className="grid grid-cols-2 md:flex md:items-center gap-2.5 sm:gap-3">
            <Select value={selectedFlow} onValueChange={setSelectedFlow}>
              <SelectTrigger className="w-full md:w-[140px] text-xs sm:text-sm h-9 sm:h-10">
                <SelectValue placeholder={isBangla ? "ফ্লো" : "Flow"} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  {isBangla ? "সব ফ্লো" : "All Flows"}
                </SelectItem>
                <SelectItem value="IN">
                  {isBangla ? "ইনফ্লো (IN)" : "Inflow (IN)"}
                </SelectItem>
                <SelectItem value="OUT">
                  {isBangla ? "আউটফ্লো (OUT)" : "Outflow (OUT)"}
                </SelectItem>
              </SelectContent>
            </Select>

            <Select value={selectedType} onValueChange={setSelectedType}>
              <SelectTrigger className="w-full md:w-[160px] text-xs sm:text-sm h-9 sm:h-10">
                <SelectValue placeholder={isBangla ? "ধরণ" : "Type"} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  {isBangla ? "সব ধরণ" : "All Types"}
                </SelectItem>
                <SelectItem value="INCOME">
                  {isBangla ? "আয় (Income)" : "Income"}
                </SelectItem>
                <SelectItem value="EXPENSE">
                  {isBangla ? "ব্যয় (Expense)" : "Expense"}
                </SelectItem>
                <SelectItem value="PAYMENT">
                  {isBangla ? "পেমেন্ট (Payment)" : "Payment"}
                </SelectItem>
                <SelectItem value="PAYMENT_IN">
                  {isBangla ? "পেমেন্ট গ্রহণ (Payment In)" : "Payment In"}
                </SelectItem>
                <SelectItem value="PAYMENT_OUT">
                  {isBangla ? "পেমেন্ট প্রদান (Payment Out)" : "Payment Out"}
                </SelectItem>
                <SelectItem value="SALE">
                  {isBangla ? "বিক্রয় (Sale)" : "Sale"}
                </SelectItem>
                <SelectItem value="PURCHASE">
                  {isBangla ? "ক্রয় (Purchase)" : "Purchase"}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Date (Desktop only) */}
          <button
            type="button"
            className="hidden md:flex items-center gap-2 border border-input rounded-md px-3 py-2 text-sm text-foreground hover:bg-muted shrink-0 cursor-pointer h-10"
          >
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <span className="whitespace-nowrap">
              {isBangla ? "তারিখ" : "Date"}
            </span>
          </button>
        </div>
      </div>

      {/* 4. Table view registry (Desktop: Table, Mobile: List Cards) */}
      <Card className="border-border/50 overflow-hidden shadow-sm">
        {/* Desktop View: Full Table (md and up) */}
        <div className="hidden md:block overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/30 border-b border-border/20 text-muted-foreground font-semibold">
              <TableRow>
                <TableHead className="p-3">
                  {isBangla ? "তারিখ" : "Date"}
                </TableHead>
                <TableHead className="p-3">
                  {isBangla ? "লেনদেন আইডি" : "TXN ID"}
                </TableHead>
                <TableHead className="p-3">
                  {isBangla ? "লেনদেনের ধরণ" : "Type"}
                </TableHead>
                <TableHead className="p-3">
                  {isBangla ? "হিসাবের নাম" : "Title"}
                </TableHead>
                <TableHead className="p-3">
                  {isBangla ? "বিবরণ" : "Description"}
                </TableHead>
                <TableHead className="p-3">
                  {isBangla ? "পার্টি" : "Particulars/Party"}
                </TableHead>
                <TableHead className="p-3 text-right">
                  {isBangla ? "পরিমাণ" : "Amount"}
                </TableHead>
                <TableHead className="p-3">
                  {isBangla ? "পদ্ধতি" : "Method"}
                </TableHead>
                <TableHead className="p-3 text-center">
                  {isBangla ? "অ্যাকশন" : "Action"}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-border/10">
              {isLoading ? (
                <TableRow>
                  <TableCell
                    colSpan={9}
                    className="h-64 text-center text-muted-foreground"
                  >
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Loader2 className="h-6 w-6 animate-spin text-primary" />
                      <p className="text-sm font-medium">
                        {isBangla
                          ? "লেনদেন লোড হচ্ছে..."
                          : "Loading transactions..."}
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : isError ? (
                <TableRow>
                  <TableCell
                    colSpan={9}
                    className="h-64 text-center text-rose-500"
                  >
                    <div className="flex flex-col items-center justify-center gap-2">
                      <p className="text-sm font-medium">
                        {isBangla
                          ? "লেনদেন লোড করতে সমস্যা হয়েছে।"
                          : "Failed to load transactions."}
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => refetch()}
                        className="h-8 text-xs"
                      >
                        {isBangla ? "পুনরায় চেষ্টা করুন" : "Retry"}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : transactionsList.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={9}
                    className="h-64 text-center text-muted-foreground font-semibold"
                  >
                    {isBangla
                      ? "কোনো লেনদেন এন্ট্রি পাওয়া যায়নি।"
                      : "No financial transaction records found."}
                  </TableCell>
                </TableRow>
              ) : (
                transactionsList.map((txn) => {
                  const isInflow =
                    txn.flow === "IN" ||
                    ["INCOME", "SALE", "PAYMENT_IN"].includes(
                      txn.transactionType?.toUpperCase(),
                    );
                  const accountName =
                    txn.categoryName || txn.title || txn.accountId || "-";
                  const description = txn.description || txn.title || "-";
                  const party = txn.partyName || txn.reference || "-";
                  const method = txn.mode || "-";

                  return (
                    <TableRow key={txn.id} className="hover:bg-muted/5">
                      <td className="p-3 font-mono text-muted-foreground text-xs whitespace-nowrap">
                        {formatDate(txn.date)}
                      </td>
                      <td
                        className="p-3 font-mono font-bold text-primary text-xs"
                        title={txn.id}
                      >
                        #{txn.id.length > 10 ? txn.id.slice(-8) : txn.id}
                      </td>
                      <td className="p-3">
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[9px] py-0.5 px-2 rounded-md border-transparent font-bold uppercase",
                            isInflow
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-500"
                              : "bg-rose-500/10 text-rose-600 dark:text-rose-400",
                          )}
                        >
                          {txn.transactionType}
                        </Badge>
                      </td>
                      <td className="p-3 font-semibold text-foreground text-xs">
                        {accountName}
                      </td>
                      <td
                        className="p-3 text-muted-foreground text-xs max-w-[220px] truncate"
                        title={description}
                      >
                        {description}
                      </td>
                      <td className="p-3 font-medium text-foreground text-xs">
                        {party}
                      </td>
                      <td
                        className={cn(
                          "p-3 text-right font-mono font-medium text-xs whitespace-nowrap",
                          isInflow
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400",
                        )}
                      >
                        {isInflow
                          ? `+${formatCurrency(txn.amount)}`
                          : `-${formatCurrency(txn.amount)}`}
                      </td>
                      <td className="p-3 text-muted-foreground text-xs">
                        {method}
                      </td>
                      <td className="p-3 text-center">
                        <div className="flex justify-center">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleOpenDetails(txn)}
                            className="h-7 w-7 text-primary hover:bg-primary/10"
                            title={
                              isBangla ? "বিস্তারিত দেখুন" : "View Details"
                            }
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {/* Mobile View: List Cards (md:hidden) */}
        <div className="md:hidden">
          {isLoading ? (
            <div className="p-3 space-y-2.5">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-border/40 p-3 bg-card/60 space-y-2 animate-pulse"
                >
                  <div className="flex items-center justify-between">
                    <div className="h-3 w-24 bg-muted/70 rounded" />
                    <div className="h-4 w-16 bg-muted/70 rounded-md" />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="h-4 w-32 bg-muted/70 rounded" />
                    <div className="h-4 w-18 bg-muted/70 rounded" />
                  </div>
                  <div className="h-2.5 w-40 bg-muted/50 rounded" />
                </div>
              ))}
            </div>
          ) : isError ? (
            <div className="p-6 text-center text-rose-500">
              <div className="flex flex-col items-center justify-center gap-2">
                <p className="text-xs font-medium">
                  {isBangla
                    ? "লেনদেন লোড করতে সমস্যা হয়েছে।"
                    : "Failed to load transactions."}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => refetch()}
                  className="h-8 text-xs"
                >
                  {isBangla ? "পুনরায় চেষ্টা করুন" : "Retry"}
                </Button>
              </div>
            </div>
          ) : transactionsList.length === 0 ? (
            <div className="p-6 text-center text-muted-foreground font-medium text-xs">
              {isBangla
                ? "কোনো লেনদেন এন্ট্রি পাওয়া যায়নি।"
                : "No financial transaction records found."}
            </div>
          ) : (
            <div className="p-3 space-y-2.5">
              {transactionsList.map((txn) => {
                const isInflow =
                  txn.flow === "IN" ||
                  ["INCOME", "SALE", "PAYMENT_IN"].includes(
                    txn.transactionType?.toUpperCase(),
                  );
                const accountName =
                  txn.categoryName || txn.title || txn.accountId || "-";
                const description = txn.description || txn.title || "-";
                const party = txn.partyName || txn.reference || "-";
                const method = txn.mode || "-";

                return (
                  <div
                    key={txn.id}
                    onClick={() => handleOpenDetails(txn)}
                    className="group relative bg-card border border-border/70 dark:border-border/50 hover:border-border rounded-xl p-3 shadow-2xs space-y-2 transition-all cursor-pointer"
                  >
                    {/* Top Row: Date, ID, Type badge */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="font-mono font-bold text-primary text-xs truncate"
                          title={txn.id}
                        >
                          #{txn.id.length > 10 ? txn.id.slice(-8) : txn.id}
                        </span>
                        <span className="text-muted-foreground/40 text-[10px]">
                          •
                        </span>
                        <span className="font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                          {formatDate(txn.date)}
                        </span>
                      </div>
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[9px] py-0.5 px-2 rounded-md border-transparent font-bold uppercase shrink-0",
                          isInflow
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-500"
                            : "bg-rose-500/10 text-rose-600 dark:text-rose-400",
                        )}
                      >
                        {txn.transactionType}
                      </Badge>
                    </div>

                    {/* Middle Row: Title/Account & Amount */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-foreground text-xs truncate">
                          {accountName}
                        </p>
                        {description &&
                          description !== "-" &&
                          description !== accountName && (
                            <p
                              className="text-[11px] text-muted-foreground truncate mt-0.5"
                              title={description}
                            >
                              {description}
                            </p>
                          )}
                      </div>
                      <div className="text-right shrink-0">
                        <span
                          className={cn(
                            "font-mono font-bold text-xs sm:text-sm whitespace-nowrap",
                            isInflow
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400",
                          )}
                        >
                          {isInflow
                            ? `+${formatCurrency(txn.amount)}`
                            : `-${formatCurrency(txn.amount)}`}
                        </span>
                      </div>
                    </div>

                    {/* Bottom Row: Party & Method & Eye Action */}
                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-border/10 text-[11px] text-muted-foreground">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        {party !== "-" && (
                          <span className="truncate max-w-[130px] font-medium text-foreground/80">
                            {party}
                          </span>
                        )}
                        {party !== "-" && method !== "-" && (
                          <span className="text-muted-foreground/40">•</span>
                        )}
                        {method !== "-" && (
                          <span className="px-1.5 py-0.5 rounded bg-muted/50 text-[10px] font-medium shrink-0">
                            {method}
                          </span>
                        )}
                      </div>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenDetails(txn);
                        }}
                        className="h-6 w-6 text-primary hover:bg-primary/10 shrink-0"
                        title={isBangla ? "বিস্তারিত দেখুন" : "View Details"}
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {totalPages > 1 && (
          <div className="p-3 sm:p-4 border-t border-border">
            <PaginationHelper
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              isBangla={isBangla}
            />
          </div>
        )}
      </Card>

      {/* 5. Transaction Details dialog popup */}
      <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
        <DialogContent className="sm:max-w-[450px] max-w-[95vw] rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              <span>
                {isBangla ? "লেনদেনের বিবরণ ভাউচার" : "Transaction Details"}
              </span>
            </DialogTitle>
          </DialogHeader>

          {activeTransaction && (
            <div className="space-y-4 text-xs font-medium border-t pt-3 border-border/20">
              <div className="flex justify-between items-center bg-muted/40 p-2.5 rounded-lg border">
                <div>
                  <p className="text-[10px] text-muted-foreground">
                    {isBangla ? "ভাউচার / লেনদেন আইডি" : "TRANSACTION ID"}
                  </p>
                  <p className="font-bold text-primary font-mono text-xs mt-0.5 break-all">
                    {activeTransaction.id}
                  </p>
                </div>
                <Badge
                  className={cn(
                    "rounded-md text-[10px] py-0.5 px-2 font-bold border-transparent uppercase",
                    activeTransaction.flow === "IN" ||
                      ["INCOME", "SALES", "DEPOSIT"].includes(
                        activeTransaction.transactionType?.toUpperCase(),
                      )
                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-500"
                      : "bg-rose-500/10 text-rose-600 dark:text-rose-400",
                  )}
                >
                  {activeTransaction.transactionType} (
                  {activeTransaction.flow || "N/A"})
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[10px] text-muted-foreground">
                    {isBangla ? "লেনদেনের তারিখ" : "DATE"}
                  </p>
                  <p className="font-semibold text-foreground mt-0.5 font-mono">
                    {formatDate(activeTransaction.date)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground">
                    {isBangla
                      ? "হিসাবের নাম / ক্যাটাগরি"
                      : "ACCOUNT / CATEGORY"}
                  </p>
                  <p className="font-semibold text-foreground mt-0.5">
                    {activeTransaction.categoryName ||
                      activeTransaction.title ||
                      "-"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[10px] text-muted-foreground">
                    {isBangla ? "পেমেন্ট পদ্ধতি" : "PAYMENT METHOD"}
                  </p>
                  <p className="font-semibold text-foreground mt-0.5">
                    {activeTransaction.mode || "N/A"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground">
                    {isBangla ? "সংশ্লিষ্ট পার্টি" : "PARTICULARS / PARTY"}
                  </p>
                  <p className="font-semibold text-foreground mt-0.5">
                    {activeTransaction.partyName || "-"}
                  </p>
                </div>
              </div>

              {activeTransaction.reference && (
                <div>
                  <p className="text-[10px] text-muted-foreground">
                    {isBangla ? "রেফারেন্স" : "REFERENCE"}
                  </p>
                  <p className="font-semibold text-foreground mt-0.5">
                    {activeTransaction.reference}
                  </p>
                </div>
              )}

              <div className="border-t pt-3 border-border/10">
                <p className="text-[10px] text-muted-foreground">
                  {isBangla ? "লেনদেনের বিবরণ" : "DESCRIPTION"}
                </p>
                <p className="text-muted-foreground mt-0.5 italic leading-relaxed">
                  {activeTransaction.description ||
                    activeTransaction.title ||
                    "-"}
                </p>
              </div>

              <div className="p-3 bg-muted/40 rounded-lg border flex justify-between items-center">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  {isBangla ? "মোট পরিমাণ" : "TOTAL AMOUNT"}
                </p>
                <p
                  className={cn(
                    "text-base font-bold font-mono",
                    activeTransaction.flow === "IN" ||
                      ["INCOME", "SALE", "PAYMENT_IN"].includes(
                        activeTransaction.transactionType?.toUpperCase(),
                      )
                      ? "text-emerald-600 dark:text-emerald-500"
                      : "text-rose-600 dark:text-rose-400",
                  )}
                >
                  {formatCurrency(activeTransaction.amount)}
                </p>
              </div>
            </div>
          )}

          <DialogFooter className="pt-2">
            <Button
              onClick={() => setIsDetailsOpen(false)}
              className="text-xs h-9 w-full sm:w-auto"
            >
              {isBangla ? "বন্ধ করুন" : "Close"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
