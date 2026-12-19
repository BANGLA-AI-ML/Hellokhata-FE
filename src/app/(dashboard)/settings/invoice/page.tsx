// Hello Khata OS - Invoice Settings Page
// হ্যালো খাতা - ইনভয়েস সেটিংস পেজ

"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Button,
} from "@/components/ui/premium";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useAppTranslation } from "@/hooks/useAppTranslation";
import {
  Hash,
  MessageSquare,
  Printer,
  Save,
  Loader2,
  Eye,
  Receipt,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/common";
import { InvoicePreviewWrapper } from "@/components/invoice/InvoiceActions";
import { InvoiceData } from "@/types/invoice";
import { amountToWords } from "@/utils/numberToWords";
import { useSessionStore } from "@/stores/sessionStore";
import { useBranchStore } from "@/stores/branchStore";
import { useGetBranches } from "@/hooks/api/useBranches";
import { resolveRealBusinessInfo } from "@/utils/buildInvoiceData";

const DEFAULT_INVOICE_TEXT = {
  bn: {
    businessName: "স্মার্টস্টোর",
    businessAddress: "ঢাকা, বাংলাদেশ",
    footerNote: "ধন্যবাদ আপনার কেনাকাটার জন্য!",
    customerName: "আব্দুর রহিম",
    customerAddress: "ধানমন্ডি, ঢাকা",
    returnPolicy:
      "পণ্য বিক্রয়ের ৭ দিনের মধ্যে ক্যাশ মেমোসহ পরিবর্তনযোগ্য। ব্যবহৃত বা ক্ষতিগ্রস্ত পণ্য ফেরতযোগ্য নয়।",
  },
  en: {
    businessName: "SmartStore",
    businessAddress: "Dhaka, Bangladesh",
    footerNote: "Thank you for shopping with us!",
    customerName: "Abdur Rahim",
    customerAddress: "Dhanmondi, Dhaka",
    returnPolicy:
      "Products can be exchanged within 7 days of purchase with the cash memo. Used or damaged items are non-returnable.",
  },
} as const;

// Settings input component using shadcn/ui Input with full width
const SettingsInput = ({
  label,
  icon: Icon,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  icon?: React.ElementType;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  type?: string;
}) => (
  <div className="w-full space-y-2">
    <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
    <div className="relative w-full">
      {Icon && (
        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none">
          <Icon className="h-4 w-4" />
        </div>
      )}
      <Input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn("h-11 w-full", Icon && "pl-10")}
      />
    </div>
  </div>
);

// Section header component
const SectionHeader = ({
  icon: Icon,
  title,
  description,
  iconColor = "primary",
}: {
  icon: React.ElementType;
  title: string;
  description?: string;
  iconColor?: "primary" | "indigo" | "warning" | "emerald";
}) => {
  const colorClasses = {
    primary: "bg-primary/10 text-primary",
    indigo: "bg-indigo/10 text-indigo",
    warning: "bg-warning/10 text-warning",
    emerald: "bg-emerald/10 text-emerald",
  };

  return (
    <div className="mb-6">
      <h2 className="text-lg font-semibold text-foreground flex items-center gap-3">
        <div
          className={cn(
            "h-8 w-8 rounded-lg flex items-center justify-center",
            colorClasses[iconColor],
          )}
        >
          <Icon className="h-4 w-4" />
        </div>
        {title}
      </h2>
      {description && (
        <p className="text-sm text-muted-foreground mt-1.5 ml-11">
          {description}
        </p>
      )}
    </div>
  );
};

// Settings card component with full width
const SettingsCard = ({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) => (
  <div
    className={cn(
      "w-full rounded-2xl p-6",
      "bg-card border border-border",
      className,
    )}
  >
    {children}
  </div>
);

export default function InvoiceSettingsPage() {
  const { isBangla } = useAppTranslation();
  const { toast } = useToast();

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

  const langDefaults = isBangla
    ? DEFAULT_INVOICE_TEXT.bn
    : DEFAULT_INVOICE_TEXT.en;

  // Form state
  const [invoicePrefix, setInvoicePrefix] = useState("INV-");
  const [footerNote, setFooterNote] = useState<string>(langDefaults.footerNote);
  const [returnPolicy, setReturnPolicy] = useState<string>(
    langDefaults.returnPolicy,
  );
  const [paperSize, setPaperSize] = useState<"A4" | "A5">("A4");
  const [printerType, setPrinterType] = useState<"normal" | "thermal">("normal");
  const [isSaving, setIsSaving] = useState(false);

  // Sync untouched default preview values when language switches between Bangla and English
  useEffect(() => {
    const next = isBangla ? DEFAULT_INVOICE_TEXT.bn : DEFAULT_INVOICE_TEXT.en;
    const prev = isBangla ? DEFAULT_INVOICE_TEXT.en : DEFAULT_INVOICE_TEXT.bn;

    setFooterNote((val) => (val === prev.footerNote ? next.footerNote : val));
    setReturnPolicy((val) =>
      val === prev.returnPolicy ? next.returnPolicy : val,
    );
  }, [isBangla]);

  // Load saved settings from localStorage if available
  useEffect(() => {
    try {
      if (typeof window !== "undefined") {
        const saved = localStorage.getItem("hk_invoice_settings");
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed.invoicePrefix) setInvoicePrefix(parsed.invoicePrefix);
          if (parsed.footerNote) setFooterNote(parsed.footerNote);
          if (parsed.returnPolicy) setReturnPolicy(parsed.returnPolicy);
          if (parsed.paperSize) setPaperSize(parsed.paperSize);
          if (parsed.printerType) setPrinterType(parsed.printerType);
        }
      }
    } catch (e) {
      console.error("Error reading saved invoice settings:", e);
    }
  }, []);

  // Mock data for live invoice preview
  const sampleItems = [
    {
      id: 1,
      name: isBangla ? "স্মার্টফোন এক্স" : "Smartphone X",
      qty: 1,
      unit: isBangla ? "পিস" : "pc",
      price: 25000,
    },
    {
      id: 2,
      name: isBangla ? "ওয়্যারলেস ইয়ারবাড" : "Wireless Earbuds",
      qty: 2,
      unit: isBangla ? "পিস" : "pc",
      price: 2500,
    },
  ];
  const subtotal = sampleItems.reduce(
    (acc, item) => acc + item.qty * item.price,
    0,
  );

  const realBusiness = useMemo(
    () =>
      resolveRealBusinessInfo({
        sessionBusiness,
        sessionUser,
        branch: activeBranch,
        isBangla,
      }),
    [sessionBusiness, sessionUser, activeBranch, isBangla],
  );

  // Constructed Invoice Data Object
  const previewInvoiceData: InvoiceData = {
    invoiceNumber: `${invoicePrefix || "INV-"}20260715-0001`,
    date: new Date().toLocaleDateString(isBangla ? "bn-BD" : "en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
    status: "DUE",
    business: realBusiness,
    customer: {
      name: langDefaults.customerName,
      phone: "01711223344",
      address: langDefaults.customerAddress,
    },
    items: sampleItems,
    subtotal: subtotal,
    discount: 0,
    tax: 0,
    paidAmount: 0,
    dueAmount: subtotal,
    changeAmount: 0,
    returnPolicy: returnPolicy,
    footerNote: footerNote,
    paperSize: paperSize,
    printerType: printerType,
    inWords: amountToWords(subtotal, isBangla),
  };

  // Save settings
  const handleSave = async () => {
    setIsSaving(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 600));
      if (typeof window !== "undefined") {
        const settings = {
          invoicePrefix,
          footerNote,
          returnPolicy,
          paperSize,
          printerType,
        };
        localStorage.setItem("hk_invoice_settings", JSON.stringify(settings));
      }
      toast({
        title: isBangla ? "সফল হয়েছে" : "Success",
        description: isBangla
          ? "ইনভয়েস সেটিংস সংরক্ষিত হয়েছে"
          : "Invoice settings saved successfully",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="w-full mx-auto px-4 sm:px-6 py-6">
      {/* Page Header */}
      <PageHeader
        title={isBangla ? "ইনভয়েস কাস্টমাইজেশন" : "Invoice Customization"}
        subtitle={isBangla
          ? "আপনার ইনভয়েস টেমপ্লেট কাস্টমাইজ করুন এবং লাইভ প্রিভিউ দেখুন"
          : "Customize your invoice template and view real-time preview"}
        showBack
      />

      {/* Main Grid Layout (60% / 40%) */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
        {/* Left Side: Settings Forms (60% = 3/5 cols) */}
        <div className="lg:col-span-3 space-y-6">
          {/* Invoice Settings Section */}
          <SettingsCard>
            <SectionHeader
              icon={Hash}
              title={isBangla ? "ইনভয়েস নম্বর ও সাইজ" : "Invoice Formatting"}
              description={
                isBangla
                  ? "প্রিফিক্স এবং প্রিন্টার সাইজ নির্বাচন করুন"
                  : "Set prefix and printer size"
              }
              iconColor="primary"
            />

            <div className="w-full space-y-4">
              <SettingsInput
                label={isBangla ? "ইনভয়েস প্রিফিক্স" : "Invoice Prefix"}
                icon={Hash}
                value={invoicePrefix}
                onChange={setInvoicePrefix}
                placeholder="INV-"
              />

              {/* Printer Size Selector */}
              <div className="space-y-2">
                <Label className="text-xs font-medium text-muted-foreground">
                  {isBangla ? "প্রিন্টার সাইজ" : "Printer Size"}
                </Label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaperSize("A4")}
                    className={cn(
                      "h-11 rounded-xl border font-medium text-sm transition-all flex items-center justify-center gap-2",
                      paperSize === "A4"
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border text-muted-foreground hover:bg-muted/50",
                    )}
                  >
                    <Printer className="h-4 w-4" />{" "}
                    {isBangla ? "A4 সাইজ" : "A4 Size"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaperSize("A5")}
                    className={cn(
                      "h-11 rounded-xl border font-medium text-sm transition-all flex items-center justify-center gap-2",
                      paperSize === "A5"
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border text-muted-foreground hover:bg-muted/50",
                    )}
                  >
                    <Printer className="h-4 w-4" />{" "}
                    {isBangla ? "A5 সাইজ" : "A5 Size"}
                  </button>
                </div>
              </div>
            </div>
          </SettingsCard>

          {/* Footer Note Section */}
          <SettingsCard>
            <SectionHeader
              icon={MessageSquare}
              title={isBangla ? "ফুটার নোট" : "Footer Note"}
              description={
                isBangla
                  ? "ইনভয়েসের নিচে দেখানোর জন্য"
                  : "Shown at the bottom of invoices"
              }
              iconColor="warning"
            />

            <div className="w-full space-y-2">
              <Label className="text-xs font-medium text-muted-foreground">
                {isBangla ? "ফুটার বার্তা" : "Footer Message"}
              </Label>
              <Textarea
                value={footerNote}
                onChange={(e) => setFooterNote(e.target.value)}
                placeholder={isBangla ? "ফুটার নোট লিখুন" : "Enter footer note"}
                rows={3}
                className="w-full resize-none"
              />
            </div>
          </SettingsCard>

          {/* Return & Exchange Policy Section */}
          <SettingsCard>
            <SectionHeader
              icon={RotateCcw}
              title={isBangla ? "রিটার্ন ও এক্সচেঞ্জ পলিসি" : "Return & Exchange Policy"}
              description={
                isBangla
                  ? "ইনভয়েসের নিচে দেখানোর পলিসি নির্দেশিকা"
                  : "Return & exchange guidelines shown on invoice"
              }
              iconColor="indigo"
            />

            <div className="w-full space-y-2">
              <Label className="text-xs font-medium text-muted-foreground">
                {isBangla ? "পলিসি বিবরণ" : "Policy Terms"}
              </Label>
              <Textarea
                value={returnPolicy}
                onChange={(e) => setReturnPolicy(e.target.value)}
                placeholder={
                  isBangla
                    ? "রিটার্ন ও এক্সচেঞ্জ পলিসি লিখুন"
                    : "Enter return & exchange policy"
                }
                rows={3}
                className="w-full resize-none text-xs"
              />
            </div>
          </SettingsCard>

          {/* Save Button */}
          <div className="flex justify-end pt-2">
            <Button
              onClick={handleSave}
              disabled={isSaving}
              className="h-11 px-8 rounded-xl font-medium text-sm w-full sm:w-auto"
            >
              {isSaving ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              {isBangla ? "সংরক্ষণ করুন" : "Save Settings"}
            </Button>
          </div>
        </div>

        {/* Right Side: Live Invoice Preview (40% = 2/5 cols) */}
        <div className="lg:col-span-2 lg:sticky lg:top-6 space-y-3">
          <div className="flex items-center px-1">
            <span className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Eye className="h-4 w-4 text-primary" />
              {isBangla ? "লাইভ প্রিভিউ" : "Live Preview"}
            </span>
          </div>

          {/* Format Selector Buttons */}
          <div className="grid grid-cols-2 gap-2 w-full">
            <button
              type="button"
              onClick={() => setPrinterType("normal")}
              className={cn(
                "h-10 rounded-xl border text-xs font-medium transition-all flex items-center justify-center gap-2 px-3 w-full shadow-2xs cursor-pointer",
                printerType === "normal"
                  ? "border-primary bg-primary/10 text-primary font-semibold shadow-xs"
                  : "border-border text-muted-foreground bg-card hover:bg-muted/50",
              )}
            >
              <Printer className="h-3.5 w-3.5" />
              <span>{isBangla ? "নরমাল ইনভয়েস" : "Normal Invoice"}</span>
            </button>
            <button
              type="button"
              onClick={() => setPrinterType("thermal")}
              className={cn(
                "h-10 rounded-xl border text-xs font-medium transition-all flex items-center justify-center gap-2 px-3 w-full shadow-2xs cursor-pointer",
                printerType === "thermal"
                  ? "border-primary bg-primary/10 text-primary font-semibold shadow-xs"
                  : "border-border text-muted-foreground bg-card hover:bg-muted/50",
              )}
            >
              <Receipt className="h-3.5 w-3.5" />
              <span>{isBangla ? "থার্মাল রসিদ" : "Thermal Receipt"}</span>
            </button>
          </div>

          {/* Paper Mockup Container with Reusable Invoice Preview & Download PDF Button */}
          <div className="w-full bg-slate-100 dark:bg-slate-900/50 rounded-2xl border border-border shadow-inner p-4 min-h-[580px] max-h-[calc(100vh-100px)] overflow-y-auto">
            <InvoicePreviewWrapper data={previewInvoiceData} isBangla={isBangla} />
          </div>
        </div>
      </div>
    </div>
  );
}
