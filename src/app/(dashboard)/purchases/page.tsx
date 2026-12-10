// Hello Khata OS - Purchases Management Page
// হ্যালো খাতা - ক্রয় পেজ (Cards & Table)

"use client";

import { useState, useMemo } from "react";
import { KPICard, EmptyState } from "@/components/ui/premium";
import { PageHeader } from "@/components/common";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Package,
  Plus,
  Search,
  Calendar,
  BarChart3,
  Truck,
  Eye,
  ShoppingCart,
  RotateCcw,
  Receipt,
  AlertCircle,
  User,
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useCurrency, useDateFormat } from "@/hooks/useAppTranslation";
import { useAppTranslation } from "@/hooks/useAppTranslation";
import type { Purchase } from "@/types";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useGetPurchases } from "@/hooks/api/usePurchases";

const statusConfig: Record<
  string,
  { label: string; labelBn: string; color: string }
> = {
  received: {
    label: "Received",
    labelBn: "গৃহীত",
    color:
      "text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-500/10 dark:border-emerald-500/20",
  },
  completed: {
    label: "Completed",
    labelBn: "সম্পন্ন",
    color:
      "text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-500/10 dark:border-emerald-500/20",
  },
  pending: {
    label: "Pending",
    labelBn: "অপেক্ষমান",
    color:
      "text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-500/10 dark:border-amber-500/20",
  },
  partial: {
    label: "Partial",
    labelBn: "আংশিক",
    color:
      "text-indigo-700 bg-indigo-50 border-indigo-200 dark:text-indigo-400 dark:bg-indigo-500/10 dark:border-indigo-500/20",
  },
  cancelled: {
    label: "Cancelled",
    labelBn: "বাতিল",
    color:
      "text-rose-700 bg-rose-50 border-rose-200 dark:text-rose-400 dark:bg-rose-500/10 dark:border-rose-500/20",
  },
};

export default function PurchasesPage() {
  const { isBangla } = useAppTranslation();
  const { formatCurrency } = useCurrency();
  const { formatDate } = useDateFormat();
  const router = useRouter();

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { data: purchasesList = [], isLoading } = useGetPurchases();
  const purchases: Purchase[] = Array.isArray(purchasesList)
    ? purchasesList
    : (purchasesList as any)?.data || [];

  // Calculate purchase stats
  const totalPurchases = purchases.reduce((sum, p) => sum + (p.total || 0), 0);
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthPurchases = purchases
    .filter((p) => new Date(p.createdAt) >= startOfMonth)
    .reduce((sum, p) => sum + (p.total || 0), 0);
  const purchaseCount = purchases.length;
  const totalDue = purchases.reduce((sum, p) => sum + (p.dueAmount || 0), 0);

  // Filter purchases
  const filteredPurchases = useMemo(() => {
    return purchases.filter((purchase) => {
      const matchesSearch =
        (purchase.invoiceNo || "")
          .toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        (purchase.supplier?.name || "")
          .toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        purchase.items?.some((item) =>
          item.itemName?.toLowerCase().includes(searchTerm.toLowerCase()),
        );
      const matchesStatus =
        statusFilter === "all" || purchase.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [purchases, searchTerm, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title={isBangla ? "ক্রয় ব্যবস্থাপনা" : "Purchases"}
        subtitle={
          isBangla
            ? "সরবরাহকারী থেকে পণ্য ক্রয় এবং ক্রয়ের ইতিহাস পরিচালনা করুন"
            : "Manage supplier purchases and purchase history."
        }
        showBack
      >
        <Link
          href="/purchases/new"
          className="bg-primary text-primary-foreground shadow-xs hover:bg-primary/90 flex gap-2 shrink-0 p-2.5 rounded-lg text-sm font-semibold items-center"
        >
          <Plus className="h-4 w-4" />
          <span className="whitespace-nowrap">
            {isBangla ? "নতুন ক্রয়" : "New Purchase"}
          </span>
        </Link>
      </PageHeader>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <KPICard
          title="Total Purchases"
          titleBn="মোট ক্রয়"
          value={totalPurchases}
          prefix="৳"
          trend={{ value: 8.5, isPositive: false }}
          icon={<ShoppingCart className="h-5 w-5" />}
          iconColor="warning"
          isBangla={isBangla}
          compactOnMobile
        />
        <KPICard
          title="This Month"
          titleBn="এই মাসে"
          value={monthPurchases}
          prefix="৳"
          trend={{ value: 5.2, isPositive: false }}
          icon={<BarChart3 className="h-5 w-5" />}
          iconColor="indigo"
          isBangla={isBangla}
          compactOnMobile
        />
        <KPICard
          title="Purchase Invoices"
          titleBn="ক্রয় ইনভয়েস সংখ্যা"
          value={purchaseCount}
          trend={{ value: 3, isPositive: true }}
          icon={<Receipt className="h-5 w-5" />}
          iconColor="warning"
          isBangla={isBangla}
          compactOnMobile
        />
        <KPICard
          title="Total Due Amount"
          titleBn="মোট বকেয়া পরিমাণ"
          value={totalDue}
          prefix="৳"
          icon={<AlertCircle className="h-5 w-5" />}
          iconColor="emerald"
          isBangla={isBangla}
          compactOnMobile
        />
      </div>

      {/* Filters Bar */}
      <div className="bg-card border border-border/50 rounded-xl p-4 shadow-sm">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground shrink-0" />
            <Input
              placeholder={
                isBangla
                  ? "ইনভয়েস, সরবরাহকারী বা পণ্য খুঁজুন..."
                  : "Search invoice, supplier, or product..."
              }
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="grid grid-cols-2 gap-3 md:contents">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-[160px]">
                <SelectValue placeholder={isBangla ? "স্ট্যাটাস" : "Status"} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{isBangla ? "সব" : "All"}</SelectItem>
                <SelectItem value="received">
                  {isBangla ? "গৃহীত" : "Received"}
                </SelectItem>
                <SelectItem value="completed">
                  {isBangla ? "সম্পন্ন" : "Completed"}
                </SelectItem>
                <SelectItem value="pending">
                  {isBangla ? "অপেক্ষমান" : "Pending"}
                </SelectItem>
                <SelectItem value="partial">
                  {isBangla ? "আংশিক" : "Partial"}
                </SelectItem>
              </SelectContent>
            </Select>
            <button
              type="button"
              className="flex items-center justify-center gap-2 border border-input rounded-md px-3 py-2 text-sm text-foreground hover:bg-muted shrink-0 cursor-pointer w-full md:w-auto"
            >
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <span className="whitespace-nowrap">
                {isBangla ? "তারিখ" : "Date"}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Purchases Content: Table on Large Screens, Cards on Mobile Screens */}
      <div className="rounded-xl border border-border dark:border-[#1e2738] bg-card dark:bg-[#131823] shadow-sm dark:shadow-xl overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-border dark:border-[#1f283c] flex items-center justify-between gap-3 bg-card dark:bg-[#131823]">
          <h2 className="text-base font-bold text-foreground dark:text-slate-100 tracking-tight">
            {isBangla ? "ক্রয়ের ইতিহাস" : "Purchase History"}
          </h2>
          <span className="text-xs font-semibold text-muted-foreground dark:text-[#718296] bg-muted dark:bg-[#1b2231] px-2.5 py-1 rounded-full shrink-0">
            {filteredPurchases.length}{" "}
            {isBangla ? "টি ক্রয়" : "purchases total"}
          </span>
        </div>

        <div>
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
            </div>
          ) : filteredPurchases.length === 0 ? (
            <EmptyState
              icon={<Package className="h-8 w-8" />}
              title={isBangla ? "কোনো ক্রয় নেই" : "No purchases found"}
              description={
                isBangla ? "নতুন ক্রয় শুরু করুন" : "Start a new purchase"
              }
              isBangla={isBangla}
              action={
                <button
                  type="button"
                  onClick={() => router.push("/purchases/new")}
                  className="bg-primary text-primary-foreground px-4 py-2 rounded-lg font-medium text-sm flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span className="whitespace-nowrap">
                    {isBangla ? "স্টক যোগ" : "Add Stock"}
                  </span>
                </button>
              }
            />
          ) : (
            <>
              {/* ========================================================= */}
              {/* LARGE SCREEN VIEW (md and up): TABLE                      */}
              {/* ========================================================= */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-border dark:border-b-[#1f283c] bg-muted/40 dark:bg-[#131823] text-muted-foreground dark:text-[#718296] text-[12px] font-semibold tracking-wide">
                      <th className="px-4 py-3.5 whitespace-nowrap">
                        {isBangla ? "ক্রম" : "SL."}
                      </th>
                      <th className="px-4 py-3.5 whitespace-nowrap">
                        {isBangla ? "ইনভয়েস নং" : "Invoice No"}
                      </th>
                      <th className="px-4 py-3.5 whitespace-nowrap">
                        {isBangla ? "সরবরাহকারী" : "Supplier"}
                      </th>
                      <th className="px-4 py-3.5 whitespace-nowrap">
                        {isBangla ? "তারিখ" : "Date"}
                      </th>
                      <th className="px-4 py-3.5 whitespace-nowrap">
                        {isBangla ? "পণ্য" : "Items"}
                      </th>
                      <th className="px-4 py-3.5 whitespace-nowrap">
                        {isBangla ? "মোট" : "Total"}
                      </th>
                      <th className="px-4 py-3.5 whitespace-nowrap">
                        {isBangla ? "বাকি" : "Due"}
                      </th>
                      <th className="px-4 py-3.5 whitespace-nowrap">
                        {isBangla ? "স্ট্যাটাস" : "Status"}
                      </th>
                      <th className="px-4 py-3.5 text-right whitespace-nowrap">
                        {isBangla ? "অ্যাকশন" : "Actions"}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border dark:divide-[#1b2231] bg-card dark:bg-[#131823]">
                    {filteredPurchases.map((purchase, index) => {
                      const status =
                        statusConfig[purchase.status] || statusConfig.received;
                      const slNumber = String(index + 1).padStart(2, "0");
                      const invoiceNo = purchase?.grnNo;
                      const supplierName =
                        purchase.supplier?.name ||
                        (purchase as any).party?.name ||
                        (isBangla ? "সাধারণ সরবরাহকারী" : "Supplier");

                      return (
                        <tr
                          key={purchase.id}
                          className="hover:bg-muted/50 dark:hover:bg-[#1a2130]/80 transition-colors cursor-pointer"
                          onClick={() =>
                            router.push(`/purchases/${purchase.id}`)
                          }
                        >
                          <td className="px-4 py-4 text-muted-foreground dark:text-[#718296] font-mono text-xs font-medium whitespace-nowrap">
                            {slNumber}
                          </td>
                          <td className="px-4 py-4 text-foreground/80 dark:text-[#718296] font-mono text-xs font-medium whitespace-nowrap">
                            {invoiceNo}
                          </td>
                          <td className="px-4 py-4 text-foreground dark:text-slate-100 font-semibold text-sm whitespace-nowrap">
                            {supplierName}
                          </td>
                          <td className="px-4 py-4 text-muted-foreground dark:text-[#718296] text-xs whitespace-nowrap">
                            {formatDate(purchase.createdAt)}
                          </td>
                          <td className="px-4 py-4 text-foreground/80 dark:text-slate-200 text-xs font-medium whitespace-nowrap">
                            {purchase.items?.length || 0}{" "}
                            {isBangla ? "টি" : "item(s)"}
                          </td>
                          <td className="px-4 py-4 font-bold text-foreground dark:text-slate-100 text-sm whitespace-nowrap">
                            {formatCurrency(purchase.total)}
                          </td>
                          <td className="px-4 py-4 text-xs font-medium whitespace-nowrap">
                            {purchase.dueAmount > 0 ? (
                              <span className="text-rose-600 dark:text-rose-400 font-bold">
                                {formatCurrency(purchase.dueAmount)}
                              </span>
                            ) : (
                              <span className="text-muted-foreground dark:text-[#718296]">
                                ৳0.00
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full border ${status.color}`}
                            >
                              <span className="h-1.5 w-1.5 rounded-full bg-current" />
                              {isBangla ? status.labelBn : status.label}
                            </span>
                          </td>
                          <td
                            className="px-4 py-4 text-right whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                title={isBangla ? "দেখুন" : "View Details"}
                                className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted dark:text-[#718296] dark:hover:text-white dark:hover:bg-[#202738] transition-colors cursor-pointer"
                                onClick={() =>
                                  router.push(`/purchases/${purchase.id}`)
                                }
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                title={
                                  isBangla ? "ক্রয় ফেরত" : "Return Purchase"
                                }
                                className="p-1.5 rounded-md text-amber-600 hover:text-amber-700 hover:bg-amber-50 dark:text-amber-400 dark:hover:text-white dark:hover:bg-[#202738] transition-colors cursor-pointer"
                                onClick={() =>
                                  router.push(
                                    `/purchases/returns/new?purchaseId=${purchase.id}`,
                                  )
                                }
                              >
                                <RotateCcw className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* ========================================================= */}
              {/* MOBILE DEVICE VIEW (< md): SLIM CARDS                     */}
              {/* ========================================================= */}
              <div className="md:hidden p-3 space-y-2.5">
                {filteredPurchases.map((purchase, index) => {
                  const status =
                    statusConfig[purchase.status] || statusConfig.received;
                  const slNumber = String(index + 1).padStart(2, "0");
                  const invoiceNo =
                    purchase.invoiceNo ||
                    `PUR-${(purchase.id || "").slice(-6)}`;
                  const supplierName =
                    purchase.supplier?.name ||
                    (purchase as any).party?.name ||
                    (isBangla ? "সাধারণ সরবরাহকারী" : "Supplier");
                  const items = purchase.items || [];
                  const itemsCount = items.length;
                  const itemsSummary = items
                    .slice(0, 3)
                    .map(
                      (i) =>
                        `${i.itemName || i.item?.name || "Item"} (${i.quantity})`,
                    )
                    .join(", ");

                  return (
                    <div
                      key={purchase.id}
                      onClick={() => router.push(`/purchases/${purchase.id}`)}
                      className="group relative bg-card dark:bg-[#151b27] border border-border/70 dark:border-[#1e2738] hover:border-primary/50 dark:hover:border-primary/50 rounded-xl p-3 shadow-2xs hover:shadow-xs transition-all duration-150 cursor-pointer flex flex-col justify-between gap-2.5"
                    >
                      {/* Top Header Row: Invoice No + Date & Status */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-mono text-[10px] text-muted-foreground/80 font-medium shrink-0">
                            #{slNumber}
                          </span>
                          <span className="font-mono text-xs font-bold text-foreground group-hover:text-primary transition-colors truncate">
                            {invoiceNo}
                          </span>
                          <span className="text-muted-foreground/40 text-[10px]">
                            •
                          </span>
                          <span className="text-[10px] text-muted-foreground shrink-0 whitespace-nowrap">
                            {formatDate(purchase.createdAt)}
                          </span>
                        </div>

                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${status.color}`}
                        >
                          <span className="h-1 w-1 rounded-full bg-current" />
                          {isBangla ? status.labelBn : status.label}
                        </span>
                      </div>

                      {/* Middle: Supplier & Items */}
                      <div className="space-y-1.5 text-xs">
                        {/* Supplier Row */}
                        <div className="flex items-center justify-between gap-1 text-muted-foreground">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <User className="h-3.5 w-3.5 text-primary/80 shrink-0" />
                            <span className="font-semibold text-foreground truncate text-xs">
                              {supplierName}
                            </span>
                          </div>
                          <span className="text-[10px] text-muted-foreground shrink-0 font-medium bg-muted/50 dark:bg-[#1c2436] px-1.5 py-0.5 rounded">
                            {itemsCount} {isBangla ? "টি পণ্য" : "items"}
                          </span>
                        </div>

                        {/* Purchased Items Compact Snippet */}
                        {items.length > 0 && (
                          <p className="text-[11px] text-muted-foreground/90 truncate bg-muted/20 dark:bg-[#121722] px-2 py-1 rounded-md border border-border/30">
                            <span className="font-medium text-foreground/80 mr-1">
                              {isBangla ? "পণ্য:" : "Items:"}
                            </span>
                            <span>{itemsSummary}</span>
                            {items.length > 3 && (
                              <span className="text-primary font-semibold ml-1">
                                +{items.length - 3}
                              </span>
                            )}
                          </p>
                        )}
                      </div>

                      {/* Bottom Row: Total, Due/Paid status & Action buttons */}
                      <div className="flex items-center justify-between pt-2 border-t border-border/50 dark:border-[#1e2738]/80">
                        <div className="flex items-baseline gap-1.5 min-w-0">
                          <span className="text-sm font-bold font-mono text-foreground group-hover:text-primary transition-colors">
                            {formatCurrency(purchase.total)}
                          </span>

                          {purchase.dueAmount > 0 ? (
                            <span className="text-[10px] font-bold font-mono text-rose-600 dark:text-rose-400 bg-rose-500/10 px-1.5 py-0.2 rounded border border-rose-500/20 shrink-0">
                              {isBangla ? "বাকি" : "Due"}{" "}
                              {formatCurrency(purchase.dueAmount)}
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.2 rounded border border-emerald-500/20 inline-flex items-center gap-0.5 shrink-0">
                              <Check className="h-2.5 w-2.5" />
                              {isBangla ? "পরিশোধিত" : "Paid"}
                            </span>
                          )}
                        </div>

                        {/* Compact Actions */}
                        <div
                          className="flex items-center gap-1 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            title={
                              isBangla ? "বিস্তারিত দেখুন" : "View Details"
                            }
                            onClick={() =>
                              router.push(`/purchases/${purchase.id}`)
                            }
                            className="h-7 w-7 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title={isBangla ? "ক্রয় ফেরত" : "Return Purchase"}
                            onClick={() =>
                              router.push(
                                `/purchases/returns/new?purchaseId=${purchase.id}`,
                              )
                            }
                            className="h-7 w-7 rounded-lg border border-border/70 hover:bg-muted text-muted-foreground hover:text-amber-500 flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
