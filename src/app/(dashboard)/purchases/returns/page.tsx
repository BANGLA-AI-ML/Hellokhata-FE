// Hello Khata OS - Premium Purchase Returns Page
// হ্যালো খাতা - পারচেজ রিটার্ন পেজ

"use client";

import { useState, useMemo } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Badge,
  Button,
  KPICard,
  Divider,
  EmptyState,
} from "@/components/ui/premium";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/common";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Plus,
  Search,
  Eye,
  Printer,
  RotateCcw,
  Receipt,
  Banknote,
  Truck,
  Package,
  User,
  Check,
} from "lucide-react";
import { useCurrency, useDateFormat } from "@/hooks/useAppTranslation";
import { useAppTranslation } from "@/hooks/useAppTranslation";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useGetPurchaseReturns } from "@/hooks/api/useReturns";

export default function PurchaseReturnsPage() {
  const { isBangla } = useAppTranslation();
  const { formatCurrency } = useCurrency();
  const { formatDateTime } = useDateFormat();
  const router = useRouter();

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { data: returnsData = [], isLoading } = useGetPurchaseReturns();
  const purchaseReturns = Array.isArray(returnsData)
    ? returnsData
    : (returnsData as any)?.data || [];

  console.log("return data", purchaseReturns);
  const filteredReturns = useMemo(() => {
    if (!purchaseReturns) return [];
    return purchaseReturns.filter((ret: any) => {
      const matchesSearch =
        (ret.invoiceNo || ret.returnInvoiceNo || "")
          .toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        (ret.supplier?.name || ret.supplierName || "")
          .toLowerCase()
          .includes(searchTerm.toLowerCase()) ||
        ret.items?.some((item: any) =>
          item.itemName?.toLowerCase().includes(searchTerm.toLowerCase()),
        );
      const matchesStatus =
        statusFilter === "all" || ret.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [purchaseReturns, searchTerm, statusFilter]);

  console.log(filteredReturns);
  // Calculate summary stats
  const stats = useMemo(() => {
    if (!purchaseReturns || purchaseReturns.length === 0) {
      return { today: 0, month: 0, count: 0, totalRefund: 0 };
    }
    const count = purchaseReturns.length;
    const totalRefund = purchaseReturns.reduce(
      (sum: number, r: any) => sum + (r.total || r.refundAmount || 0),
      0,
    );
    const today = totalRefund;
    const month = totalRefund;

    return { today, month, count, totalRefund };
  }, [purchaseReturns]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeader
        title={isBangla ? "পারচেজ রিটার্ন" : "Purchase Returns"}
        subtitle={
          isBangla
            ? "ফেরতকৃত ক্রয়, সাপ্লায়ার রিফান্ড এবং রিটার্ন ইতিহাস পরিচালনা করুন"
            : "Manage returned purchases, supplier refunds, and purchase return history."
        }
        showBack
      >
        <Link href="/purchases/returns/new">
          <Button className="shrink-0">
            <Plus className="h-4 w-4 mr-2" />
            <span className="whitespace-nowrap">
              {isBangla ? "নতুন রিটার্ন" : "New Return"}
            </span>
          </Button>
        </Link>
      </PageHeader>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Today's Returns"
          titleBn="আজকের রিটার্ন"
          value={stats.today}
          prefix="৳"
          trend={{ value: 10.5, isPositive: true }}
          icon={<RotateCcw className="h-5 w-5" />}
          iconColor="emerald"
          isBangla={isBangla}
        />
        <KPICard
          title="This Month Returns"
          titleBn="এই মাসের রিটার্ন"
          value={stats.month}
          prefix="৳"
          trend={{ value: 6.8, isPositive: true }}
          icon={<Truck className="h-5 w-5" />}
          iconColor="indigo"
          isBangla={isBangla}
        />
        <KPICard
          title="Return Invoices"
          titleBn="রিটার্ন ইনভয়েস"
          value={stats.count}
          trend={{ value: 4, isPositive: true }}
          icon={<Receipt className="h-5 w-5" />}
          iconColor="warning"
          isBangla={isBangla}
        />
        <KPICard
          title="Refund Received"
          titleBn="রিফান্ড প্রাপ্তি"
          value={stats.totalRefund}
          prefix="৳"
          icon={<Banknote className="h-5 w-5" />}
          iconColor="emerald"
          isBangla={isBangla}
        />
      </div>

      {/* Filters */}
      <Card variant="elevated" padding="default">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground shrink-0" />
            <Input
              placeholder={
                isBangla
                  ? "রিটার্ন ইনভয়েস, সরবরাহকারী বা পণ্য খুঁজুন..."
                  : "Search return invoice, supplier, or product..."
              }
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full md:w-[160px]">
              <SelectValue placeholder={isBangla ? "স্ট্যাটাস" : "Status"} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{isBangla ? "সব" : "All"}</SelectItem>
              <SelectItem value="completed">
                {isBangla ? "সম্পন্ন" : "Completed"}
              </SelectItem>
              <SelectItem value="pending">
                {isBangla ? "অপেক্ষমান" : "Pending"}
              </SelectItem>
              <SelectItem value="approved">
                {isBangla ? "অনুমোদিত" : "Approved"}
              </SelectItem>
              <SelectItem value="rejected">
                {isBangla ? "বাতিল" : "Rejected"}
              </SelectItem>
              <SelectItem value="refunded">
                {isBangla ? "রিফান্ডেড" : "Refunded"}
              </SelectItem>
              <SelectItem value="processing">
                {isBangla ? "প্রক্রিয়াধীন" : "Processing"}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      {/* Purchase Returns Table */}
      <div className="rounded-xl border border-border dark:border-[#1e2738] bg-card dark:bg-[#131823] shadow-sm dark:shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-border dark:border-[#1f283c] flex items-center justify-between bg-card dark:bg-[#131823]">
          <h2 className="text-base font-bold text-foreground dark:text-slate-100 tracking-tight">
            {isBangla ? "পারচেজ রিটার্ন ইতিহাস" : "Purchase Return History"}
          </h2>
          <span className="text-xs font-medium text-muted-foreground dark:text-[#718296]">
            {filteredReturns.length} {isBangla ? "টি রিটার্ন" : "returns total"}
          </span>
        </div>

        <div>
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
            </div>
          ) : filteredReturns.length === 0 ? (
            <EmptyState
              icon={<RotateCcw className="h-8 w-8" />}
              title={
                isBangla
                  ? "কোনো পারচেজ রিটার্ন নেই"
                  : "No Purchase Returns Found"
              }
              description={
                isBangla
                  ? "সরবরাহকারীকে পণ্য ফেরত দিলে পারচেজ রিটার্ন রেকর্ড এখানে দেখা যাবে।"
                  : "Purchase return records will appear here after returning items to suppliers."
              }
              isBangla={isBangla}
              action={
                <Button onClick={() => router.push("/purchases/returns/new")}>
                  <Plus className="h-4 w-4 mr-2" />
                  <span className="whitespace-nowrap">
                    {isBangla ? "নতুন রিটার্ন" : "Create Purchase Return"}
                  </span>
                </Button>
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
                        {isBangla ? "রিটার্ন ইনভয়েস" : "Return Invoice"}
                      </th>
                      <th className="px-4 py-3.5 whitespace-nowrap">
                        {isBangla ? "সরবরাহকারী" : "Supplier"}
                      </th>
                      <th className="px-4 py-3.5 whitespace-nowrap">
                        {isBangla ? "রিটার্ন তারিখ" : "Return Date"}
                      </th>
                      <th className="px-4 py-3.5 whitespace-nowrap">
                        {isBangla ? "ফেরতকৃত পণ্য" : "Returned Items"}
                      </th>
                      <th className="px-4 py-3.5 whitespace-nowrap">
                        {isBangla ? "রিফান্ড পদ্ধতি" : "Refund Method"}
                      </th>
                      <th className="px-4 py-3.5 whitespace-nowrap">
                        {isBangla ? "রিফান্ড পরিমাণ" : "Refund Amount"}
                      </th>
                      <th className="px-4 py-3.5 whitespace-nowrap">
                        {isBangla ? "প্রাপ্তি" : "Received"}
                      </th>
                      <th className="px-4 py-3.5 whitespace-nowrap">
                        {isBangla ? "বকেয়া রিফান্ড" : "Pending Refund"}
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
                    {filteredReturns.map((ret: any, index: number) => {
                      const statusConfig: Record<
                        string,
                        { label: string; color: string }
                      > = {
                        completed: {
                          label: isBangla ? "সম্পন্ন" : "Completed",
                          color:
                            "text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-500/10 dark:border-emerald-500/20",
                        },
                        pending: {
                          label: isBangla ? "অপেক্ষমান" : "Pending",
                          color:
                            "text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-500/10 dark:border-amber-500/20",
                        },
                        approved: {
                          label: isBangla ? "অনুমোদিত" : "Approved",
                          color:
                            "text-blue-700 bg-blue-50 border-blue-200 dark:text-blue-400 dark:bg-blue-500/10 dark:border-blue-500/20",
                        },
                        rejected: {
                          label: isBangla ? "বাতিল" : "Rejected",
                          color:
                            "text-rose-700 bg-rose-50 border-rose-200 dark:text-rose-400 dark:bg-rose-500/10 dark:border-rose-500/20",
                        },
                        refunded: {
                          label: isBangla ? "রিফান্ডেড" : "Refunded",
                          color:
                            "text-indigo-700 bg-indigo-50 border-indigo-200 dark:text-indigo-400 dark:bg-indigo-500/10 dark:border-indigo-500/20",
                        },
                        processing: {
                          label: isBangla ? "প্রক্রিয়াধীন" : "Processing",
                          color:
                            "text-orange-700 bg-orange-50 border-orange-200 dark:text-orange-400 dark:bg-orange-500/10 dark:border-orange-500/20",
                        },
                        cancelled: {
                          label: isBangla ? "বাতিল" : "Cancelled",
                          color:
                            "text-rose-700 bg-rose-50 border-rose-200 dark:text-rose-400 dark:bg-rose-500/10 dark:border-rose-500/20",
                        },
                      };

                      const status =
                        statusConfig[ret.status] || statusConfig.completed;
                      const slNumber = String(index + 1).padStart(2, "0");
                      const invoiceNo =
                        ret.returnInvoiceNo ||
                        ret.invoiceNo ||
                        `PRET-${(ret.id || "").slice(-6)}`;
                      const supplierName =
                        ret.supplier?.name ||
                        ret.supplierName ||
                        ret.party?.name ||
                        (isBangla ? "সাধারণ সরবরাহকারী" : "Supplier");
                      const returnDate = ret.createdAt
                        ? formatDateTime(ret.createdAt)
                        : "—";
                      const itemsCount = ret.items?.length || 0;
                      const refundMethod =
                        ret.refundMethod || ret.paymentMethod || "Cash";
                      const totalRefund = ret.total || ret.refundAmount || 0;
                      const receivedAmount =
                        ret.paidAmount || ret.receivedAmount || totalRefund;
                      const dueAmount =
                        ret.dueAmount ||
                        Math.max(0, totalRefund - receivedAmount);

                      return (
                        <tr
                          key={ret.id || index}
                          className="hover:bg-muted/50 dark:hover:bg-[#1a2130]/80 transition-colors cursor-pointer"
                          onClick={() =>
                            router.push(`/purchases/returns/${ret.id}`)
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
                            {returnDate}
                          </td>
                          <td className="px-4 py-4 text-foreground/80 dark:text-slate-200 text-xs font-medium whitespace-nowrap">
                            {itemsCount} {isBangla ? "টি" : "item(s)"}
                          </td>
                          <td className="px-4 py-4 text-muted-foreground dark:text-slate-300 text-xs capitalize whitespace-nowrap">
                            {refundMethod}
                          </td>
                          <td className="px-4 py-4 font-bold text-foreground dark:text-slate-100 text-sm whitespace-nowrap">
                            {formatCurrency(totalRefund)}
                          </td>
                          <td className="px-4 py-4 font-bold text-emerald-600 dark:text-emerald-400 text-sm whitespace-nowrap">
                            {formatCurrency(receivedAmount)}
                          </td>
                          <td className="px-4 py-4 font-bold text-sm whitespace-nowrap">
                            <span
                              className={
                                dueAmount > 0
                                  ? "text-rose-600 dark:text-rose-400"
                                  : "text-muted-foreground dark:text-[#718296]"
                              }
                            >
                              {formatCurrency(dueAmount)}
                            </span>
                          </td>
                          <td className="px-4 py-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full border ${status.color}`}
                            >
                              <span className="h-1.5 w-1.5 rounded-full bg-current" />
                              {status.label}
                            </span>
                          </td>
                          <td
                            className="px-4 py-4 text-right whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                title={
                                  isBangla ? "রিটার্ন দেখুন" : "View Return"
                                }
                                className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted dark:text-[#718296] dark:hover:text-white dark:hover:bg-[#202738] transition-colors"
                                onClick={() =>
                                  router.push(`/purchases/returns/${ret.id}`)
                                }
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                title={
                                  isBangla
                                    ? "রিটার্ন প্রিন্ট করুন"
                                    : "Print Return"
                                }
                                className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted dark:text-[#718296] dark:hover:text-white dark:hover:bg-[#202738] transition-colors"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  router.push(`/purchases/returns/${ret.id}`);
                                }}
                              >
                                <Printer className="h-4 w-4" />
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
                {filteredReturns.map((ret: any, index: number) => {
                  const statusConfig: Record<
                    string,
                    { label: string; color: string }
                  > = {
                    completed: {
                      label: isBangla ? "সম্পন্ন" : "Completed",
                      color:
                        "text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-500/10 dark:border-emerald-500/20",
                    },
                    pending: {
                      label: isBangla ? "অপেক্ষমান" : "Pending",
                      color:
                        "text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-500/10 dark:border-amber-500/20",
                    },
                    approved: {
                      label: isBangla ? "অনুমোদিত" : "Approved",
                      color:
                        "text-blue-700 bg-blue-50 border-blue-200 dark:text-blue-400 dark:bg-blue-500/10 dark:border-blue-500/20",
                    },
                    rejected: {
                      label: isBangla ? "বাতিল" : "Rejected",
                      color:
                        "text-rose-700 bg-rose-50 border-rose-200 dark:text-rose-400 dark:bg-rose-500/10 dark:border-rose-500/20",
                    },
                    refunded: {
                      label: isBangla ? "রিফান্ডেড" : "Refunded",
                      color:
                        "text-indigo-700 bg-indigo-50 border-indigo-200 dark:text-indigo-400 dark:bg-indigo-500/10 dark:border-indigo-500/20",
                    },
                    processing: {
                      label: isBangla ? "প্রক্রিয়াধীন" : "Processing",
                      color:
                        "text-orange-700 bg-orange-50 border-orange-200 dark:text-orange-400 dark:bg-orange-500/10 dark:border-orange-500/20",
                    },
                    cancelled: {
                      label: isBangla ? "বাতিল" : "Cancelled",
                      color:
                        "text-rose-700 bg-rose-50 border-rose-200 dark:text-rose-400 dark:bg-rose-500/10 dark:border-rose-500/20",
                    },
                  };

                  const status =
                    statusConfig[ret.status] || statusConfig.completed;
                  const slNumber = String(index + 1).padStart(2, "0");
                  const invoiceNo =
                    ret.returnInvoiceNo ||
                    ret.invoiceNo ||
                    `PRET-${(ret.id || "").slice(-6)}`;
                  const supplierName =
                    ret.supplier?.name ||
                    ret.supplierName ||
                    ret.party?.name ||
                    (isBangla ? "সাধারণ সরবরাহকারী" : "Supplier");
                  const returnDate = ret.createdAt
                    ? formatDateTime(ret.createdAt)
                    : "—";
                  const items = ret.items || [];
                  const itemsCount = items.length;
                  const itemsSummary = items
                    .slice(0, 3)
                    .map(
                      (i: any) =>
                        `${i.itemName || i.item?.name || i.name || "Item"} (${i.quantity})`,
                    )
                    .join(", ");
                  const refundMethod =
                    ret.refundMethod || ret.paymentMethod || "Cash";
                  const totalRefund = ret.total || ret.refundAmount || 0;
                  const receivedAmount =
                    ret.paidAmount || ret.receivedAmount || totalRefund;
                  const dueAmount =
                    ret.dueAmount || Math.max(0, totalRefund - receivedAmount);

                  return (
                    <div
                      key={ret.id || index}
                      onClick={() =>
                        router.push(`/purchases/returns/${ret.id}`)
                      }
                      className="group relative bg-card dark:bg-[#151b27] border border-border/70 dark:border-[#1e2738] hover:border-primary/50 dark:hover:border-primary/50 rounded-xl p-3 shadow-2xs hover:shadow-xs transition-all duration-150 cursor-pointer flex flex-col justify-between gap-2.5"
                    >
                      {/* Top Header Row: Return Invoice No + Date & Status */}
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
                            {returnDate}
                          </span>
                        </div>

                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${status.color}`}
                        >
                          <span className="h-1 w-1 rounded-full bg-current" />
                          {status.label}
                        </span>
                      </div>

                      {/* Middle: Supplier & Returned Items */}
                      <div className="space-y-1.5 text-xs">
                        <div className="flex items-center justify-between gap-1 text-muted-foreground">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <User className="h-3.5 w-3.5 text-primary/80 shrink-0" />
                            <span className="font-semibold text-foreground truncate text-xs">
                              {supplierName}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="text-[10px] text-muted-foreground font-medium bg-muted/50 dark:bg-[#1c2436] px-1.5 py-0.5 rounded">
                              {itemsCount} {isBangla ? "টি পণ্য" : "items"}
                            </span>
                            <span className="text-[10px] text-muted-foreground font-medium bg-muted/50 dark:bg-[#1c2436] px-1.5 py-0.5 rounded capitalize">
                              {refundMethod}
                            </span>
                          </div>
                        </div>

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

                      {/* Bottom Row: Total Refund, Received/Due status & Action buttons */}
                      <div className="flex items-center justify-between pt-2 border-t border-border/50 dark:border-[#1e2738]/80">
                        <div className="flex items-baseline gap-1.5 min-w-0">
                          <span className="text-sm font-bold font-mono text-foreground group-hover:text-primary transition-colors">
                            {formatCurrency(totalRefund)}
                          </span>

                          {dueAmount > 0 ? (
                            <span className="text-[10px] font-bold font-mono text-rose-600 dark:text-rose-400 bg-rose-500/10 px-1.5 py-0.5 rounded border border-rose-500/20 shrink-0">
                              {isBangla ? "বকেয়া" : "Due"}{" "}
                              {formatCurrency(dueAmount)}
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20 inline-flex items-center gap-0.5 shrink-0">
                              <Check className="h-2.5 w-2.5" />
                              {isBangla ? "গৃহীত" : "Received"}
                            </span>
                          )}
                        </div>

                        {/* Compact Action buttons */}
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
                              router.push(`/purchases/returns/${ret.id}`)
                            }
                            className="h-7 w-7 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title={
                              isBangla ? "রিটার্ন প্রিন্ট করুন" : "Print Return"
                            }
                            onClick={() =>
                              router.push(`/purchases/returns/${ret.id}`)
                            }
                            className="h-7 w-7 rounded-lg border border-border/70 hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Printer className="h-3.5 w-3.5" />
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
