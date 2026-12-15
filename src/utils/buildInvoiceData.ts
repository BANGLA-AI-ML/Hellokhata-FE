import { BusinessInfo, InvoiceData, InvoiceItem } from "@/types/invoice";
import { amountToWords } from "@/utils/numberToWords";

export interface SavedInvoiceSettings {
  businessName?: string;
  businessAddress?: string;
  businessPhone?: string;
  logoUrl?: string | null;
  returnPolicy?: string;
  footerNote?: string;
  paperSize?: "A4" | "A5";
  printerType?: "normal" | "thermal";
}

export function getSavedInvoiceSettings(): SavedInvoiceSettings {
  if (typeof window === "undefined") return {};
  try {
    const saved = localStorage.getItem("hk_invoice_settings");
    return saved ? JSON.parse(saved) : {};
  } catch {
    return {};
  }
}

export function extractUnitLabel(unit: any, nestedUnit?: any): string {
  const target = unit ?? nestedUnit;
  if (!target) return "";
  if (typeof target === "string") return target;
  if (typeof target === "object") {
    return target.symbol || target.name || "";
  }
  return "";
}

export interface RealBusinessSources {
  sessionBusiness?: any;
  sessionUser?: any;
  branch?: any;
  txBusiness?: any;
  txBranch?: any;
  settings?: SavedInvoiceSettings;
  isBangla?: boolean;
}

const isRealPhone = (val?: string | null) =>
  Boolean(val && val.trim() && !/^01x+$/i.test(val.trim()));

export function resolveRealBusinessInfo({
  sessionBusiness,
  sessionUser,
  branch,
  txBusiness,
  txBranch,
  settings,
  isBangla = false,
}: RealBusinessSources): BusinessInfo {
  const invoiceSettings = settings ?? getSavedInvoiceSettings();

  const name =
    (isBangla ? sessionBusiness?.nameBn || txBusiness?.nameBn : undefined) ||
    sessionBusiness?.name ||
    txBusiness?.name ||
    txBranch?.name ||
    branch?.name ||
    invoiceSettings.businessName ||
    "";

  const address =
    sessionBusiness?.address ||
    txBusiness?.address ||
    txBranch?.address ||
    branch?.address ||
    invoiceSettings.businessAddress ||
    "";

  const phone =
    (isRealPhone(sessionBusiness?.phone) ? sessionBusiness.phone : "") ||
    (isRealPhone(txBusiness?.phone) ? txBusiness.phone : "") ||
    (isRealPhone(txBranch?.phone) ? txBranch.phone : "") ||
    (isRealPhone(branch?.phone) ? branch.phone : "") ||
    (isRealPhone(invoiceSettings.businessPhone)
      ? invoiceSettings.businessPhone
      : "") ||
    (isRealPhone(sessionUser?.phone) ? sessionUser.phone : "") ||
    "";

  const email =
    sessionBusiness?.email ||
    txBusiness?.email ||
    txBranch?.email ||
    branch?.email ||
    sessionUser?.email ||
    undefined;

  const logoUrl =
    sessionBusiness?.logo ||
    txBusiness?.logo ||
    invoiceSettings.logoUrl ||
    null;

  return {
    name,
    address,
    phone,
    email,
    logoUrl,
  };
}

interface BuildInvoiceParams {
  documentType: "sale" | "purchase" | "sale_return" | "purchase_return";
  invoiceNumber: string;
  date: string;
  party?: {
    name?: string;
    phone?: string;
    address?: string;
  };
  items: InvoiceItem[];
  subtotal: number;
  discount?: number;
  tax?: number;
  additionalCharges?: number;
  paidAmount?: number;
  dueAmount?: number;
  changeAmount?: number;
  notes?: string;
  settings?: SavedInvoiceSettings;
  businessFallback?: {
    name?: string;
    address?: string;
    phone?: string;
    email?: string;
    logoUrl?: string | null;
  };
  business?: BusinessInfo;
}

export function buildInvoiceData({
  documentType,
  invoiceNumber,
  date,
  party,
  items,
  subtotal,
  discount = 0,
  tax = 0,
  additionalCharges = 0,
  paidAmount = 0,
  dueAmount = 0,
  changeAmount = 0,
  notes,
  settings,
  businessFallback,
  business,
}: BuildInvoiceParams): InvoiceData {
  const invoiceSettings = settings ?? getSavedInvoiceSettings();

  const status: "PAID" | "DUE" | "PARTIAL" =
    dueAmount <= 0 ? "PAID" : paidAmount > 0 ? "PARTIAL" : "DUE";

  const paidBn = paidAmount > 0 ? amountToWords(paidAmount, true) : undefined;
  const paidEn = paidAmount > 0 ? amountToWords(paidAmount, false) : undefined;

  return {
    documentType,
    invoiceNumber,
    date,
    status,
    business: business ?? {
      name: businessFallback?.name || invoiceSettings.businessName || "",
      address:
        businessFallback?.address || invoiceSettings.businessAddress || "",
      phone: businessFallback?.phone || invoiceSettings.businessPhone || "",
      email: businessFallback?.email || undefined,
      logoUrl: businessFallback?.logoUrl ?? invoiceSettings.logoUrl ?? null,
    },
    customer: {
      name: party?.name || "",
      phone: party?.phone && party.phone !== "—" ? party.phone : undefined,
      address:
        party?.address && party.address !== "—" ? party.address : undefined,
    },
    items,
    subtotal,
    discount,
    tax,
    additionalCharges,
    paidAmount,
    dueAmount,
    changeAmount,
    returnPolicy:
      documentType === "sale"
        ? invoiceSettings.returnPolicy || undefined
        : undefined,
    footerNote: notes || invoiceSettings.footerNote || undefined,
    paperSize: invoiceSettings.paperSize || "A4",
    printerType: invoiceSettings.printerType || "normal",
    inWordsBn: paidBn,
    inWordsEn: paidEn,
  };
}
