export type SmsTemplateStatus = "Approved" | "Pending" | "Rejected";

export interface SmsTemplate {
  id: string;
  title: string;
  message: string;
  status: SmsTemplateStatus;
  rejectionReason?: string;
  createdAt: string;
}

export interface SmsRecipientMember {
  id: string;
  name: string;
  phone: string;
  email?: string;
}

export interface SmsGroup {
  id: string;
  name: string;
  members: SmsRecipientMember[];
  createdAt: string;
}

export interface DueReminderItem {
  id: string;
  tab: "invoice" | "custom";
  invoiceNo?: string;
  customerName: string;
  email: string;
  phone: string;
  totalDueAmount: number;
  dueDate?: string;
  status: "Pending" | "Reminded" | "Overdue";
}

export interface SmsPackageTier {
  id: string;
  name: string;
  smsCount: number;
  price: number;
  category: "standard" | "masking";
  validityDays: number;
}

export interface SmsPaymentRecord {
  id: string;
  dateTime: string;
  packageName: string;
  smsCount: number;
  amount: number;
  paymentMethod: string;
  status: "Paid" | "Pending" | "Failed";
}

export interface SmsHistoryRecord {
  id: string;
  recipientName: string;
  recipientPhone: string;
  category: "Quick Send" | "Group Send" | "Due Reminder" | "Scheduled";
  message: string;
  smsCount: number;
  dateTime: string;
  status: "Delivered" | "Sent" | "Scheduled" | "Failed";
}

export interface MonthlySmsStat {
  month: string;
  quickSend: number;
  dueReminder: number;
  emiReminder: number;
  groupSend: number;
}

export function calculateSmsSegments(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const isUnicode = /[^\x00-\x7F]/.test(trimmed);
  if (isUnicode) {
    return trimmed.length <= 70 ? 1 : Math.ceil(trimmed.length / 67);
  }
  return trimmed.length <= 160 ? 1 : Math.ceil(trimmed.length / 153);
}

export const DUMMY_SMS_OVERVIEW = {
  availableBalance: 380,
  totalPurchases: 500,
  usedSms: 120,
  maskingStatus: "None" as "None" | "Pending" | "Approved",
  maskingSenderId: "",
};

export const DUMMY_STATS_BY_YEAR: Record<number, MonthlySmsStat[]> = {
  2026: [
    { month: "Jan", quickSend: 18, dueReminder: 12, emiReminder: 4, groupSend: 25 },
    { month: "Feb", quickSend: 24, dueReminder: 19, emiReminder: 6, groupSend: 30 },
    { month: "Mar", quickSend: 32, dueReminder: 22, emiReminder: 8, groupSend: 45 },
    { month: "Apr", quickSend: 28, dueReminder: 26, emiReminder: 10, groupSend: 38 },
    { month: "May", quickSend: 40, dueReminder: 31, emiReminder: 12, groupSend: 52 },
    { month: "Jun", quickSend: 35, dueReminder: 28, emiReminder: 9, groupSend: 48 },
    { month: "Jul", quickSend: 46, dueReminder: 34, emiReminder: 14, groupSend: 64 },
    { month: "Aug", quickSend: 42, dueReminder: 30, emiReminder: 11, groupSend: 58 },
    { month: "Sep", quickSend: 54, dueReminder: 39, emiReminder: 15, groupSend: 72 },
    { month: "Oct", quickSend: 62, dueReminder: 44, emiReminder: 18, groupSend: 85 },
    { month: "Nov", quickSend: 74, dueReminder: 52, emiReminder: 20, groupSend: 96 },
    { month: "Dec", quickSend: 38, dueReminder: 29, emiReminder: 12, groupSend: 55 },
  ],
  2025: [
    { month: "Jan", quickSend: 12, dueReminder: 9, emiReminder: 3, groupSend: 16 },
    { month: "Feb", quickSend: 17, dueReminder: 14, emiReminder: 4, groupSend: 20 },
    { month: "Mar", quickSend: 22, dueReminder: 16, emiReminder: 5, groupSend: 29 },
    { month: "Apr", quickSend: 20, dueReminder: 19, emiReminder: 6, groupSend: 25 },
    { month: "May", quickSend: 28, dueReminder: 23, emiReminder: 7, groupSend: 34 },
    { month: "Jun", quickSend: 25, dueReminder: 21, emiReminder: 5, groupSend: 31 },
    { month: "Jul", quickSend: 32, dueReminder: 25, emiReminder: 8, groupSend: 42 },
    { month: "Aug", quickSend: 29, dueReminder: 22, emiReminder: 7, groupSend: 38 },
    { month: "Sep", quickSend: 38, dueReminder: 29, emiReminder: 9, groupSend: 47 },
    { month: "Oct", quickSend: 43, dueReminder: 33, emiReminder: 11, groupSend: 55 },
    { month: "Nov", quickSend: 52, dueReminder: 39, emiReminder: 12, groupSend: 62 },
    { month: "Dec", quickSend: 27, dueReminder: 22, emiReminder: 7, groupSend: 36 },
  ],
  2024: [
    { month: "Jan", quickSend: 8, dueReminder: 6, emiReminder: 2, groupSend: 10 },
    { month: "Feb", quickSend: 11, dueReminder: 9, emiReminder: 2, groupSend: 12 },
    { month: "Mar", quickSend: 14, dueReminder: 11, emiReminder: 3, groupSend: 18 },
    { month: "Apr", quickSend: 13, dueReminder: 13, emiReminder: 4, groupSend: 15 },
    { month: "May", quickSend: 18, dueReminder: 15, emiReminder: 5, groupSend: 21 },
    { month: "Jun", quickSend: 16, dueReminder: 14, emiReminder: 4, groupSend: 19 },
    { month: "Jul", quickSend: 21, dueReminder: 17, emiReminder: 6, groupSend: 26 },
    { month: "Aug", quickSend: 19, dueReminder: 15, emiReminder: 4, groupSend: 23 },
    { month: "Sep", quickSend: 24, dueReminder: 19, emiReminder: 6, groupSend: 29 },
    { month: "Oct", quickSend: 28, dueReminder: 22, emiReminder: 7, groupSend: 34 },
    { month: "Nov", quickSend: 33, dueReminder: 26, emiReminder: 8, groupSend: 38 },
    { month: "Dec", quickSend: 17, dueReminder: 14, emiReminder: 5, groupSend: 22 },
  ],
};

export const DUMMY_TEMPLATES: SmsTemplate[] = [
  {
    id: "tpl-1",
    title: "Payment Due Reminder",
    message:
      "(HelloKhata Store) প্রিয় গ্রাহক, আপনার বকেয়া বিল ৳{amount} পরিশোধ করার জন্য বিনীত অনুরোধ করা হলো। ধন্যবাদ।",
    status: "Approved",
    createdAt: "12, November 2026 10:30 AM",
  },
  {
    id: "tpl-2",
    title: "New Arrival Offer",
    message:
      "(HelloKhata Store) নতুন কালেকশনে পাচ্ছেন সর্বোচ্চ ২০% পর্যন্ত বিশেষ ছাড়! আজই আমাদের শোরুমে ভিজিট করুন।",
    status: "Approved",
    createdAt: "18, November 2026 03:15 PM",
  },
  {
    id: "tpl-3",
    title: "Invoice Confirmation",
    message:
      "Dear Customer, thank you for shopping at HelloKhata Store! Your invoice total is BDT {amount}. Visit again!",
    status: "Pending",
    createdAt: "24, November 2026 01:45 PM",
  },
  {
    id: "tpl-4",
    title: "Promotional Flash Alert",
    message:
      "(HelloKhata Store) Flash Sale Alert! Unverified external shortlink bit.ly/promo-offer click now for instant prize.",
    status: "Rejected",
    rejectionReason:
      "Shortened URLs (bit.ly) and unverified prize claims are restricted under BTRC telecom guidelines.",
    createdAt: "28, November 2026 05:20 PM",
  },
];

export const DUMMY_GROUPS: SmsGroup[] = [
  {
    id: "grp-1",
    name: "VIP Regular Customers",
    members: [
      { id: "m-1", name: "Rahim Uddin", phone: "+8801711223344", email: "rahim@example.com" },
      { id: "m-2", name: "Karim Traders", phone: "+8801812334455", email: "karim@traders.bd" },
      { id: "m-3", name: "Nusrat Jahan", phone: "+8801915667788", email: "nusrat@gmail.com" },
    ],
    createdAt: "15, November 2026 11:20 AM",
  },
  {
    id: "grp-2",
    name: "Wholesale Buyers",
    members: [
      { id: "m-4", name: "Bismillah Store", phone: "+8801610998877", email: "bismillah@shop.bd" },
      { id: "m-5", name: "Mayer Doa Enterprise", phone: "+8801719445566", email: "mayerdoa@gmail.com" },
    ],
    createdAt: "20, November 2026 04:05 PM",
  },
  {
    id: "grp-3",
    name: "Monthly Credit Accounts",
    members: [
      { id: "m-6", name: "Tanvir Hasan", phone: "+8801521443322", email: "tanvir.h@outlook.com" },
    ],
    createdAt: "26, November 2026 09:40 AM",
  },
];

export const DUMMY_CUSTOMERS: SmsRecipientMember[] = [
  { id: "c-1", name: "Rahim Uddin", phone: "+8801711223344" },
  { id: "c-2", name: "Karim Traders", phone: "+8801812334455" },
  { id: "c-3", name: "Nusrat Jahan", phone: "+8801915667788" },
  { id: "c-4", name: "Bismillah Store", phone: "+8801610998877" },
  { id: "c-5", name: "Salma Begum", phone: "+8801914556677" },
];

export const DUMMY_DUE_REMINDERS: DueReminderItem[] = [
  {
    id: "due-1",
    tab: "invoice",
    invoiceNo: "INV-2026-089",
    customerName: "Rahim Uddin",
    email: "rahim.uddin@gmail.com",
    phone: "+8801711223344",
    totalDueAmount: 2450,
    dueDate: "25 Nov 2026",
    status: "Overdue",
  },
  {
    id: "due-2",
    tab: "invoice",
    invoiceNo: "INV-2026-094",
    customerName: "Karim Traders",
    email: "billing@karimtraders.bd",
    phone: "+8801812334455",
    totalDueAmount: 8500,
    dueDate: "29 Nov 2026",
    status: "Pending",
  },
  {
    id: "due-3",
    tab: "invoice",
    invoiceNo: "INV-2026-102",
    customerName: "Salma Begum",
    email: "salma.b@yahoo.com",
    phone: "+8801914556677",
    totalDueAmount: 1200,
    dueDate: "02 Dec 2026",
    status: "Reminded",
  },
  {
    id: "due-4",
    tab: "custom",
    customerName: "Bismillah Store",
    email: "bismillah@shop.bd",
    phone: "+8801610998877",
    totalDueAmount: 4300,
    dueDate: "05 Dec 2026",
    status: "Pending",
  },
  {
    id: "due-5",
    tab: "custom",
    customerName: "Tanvir Hasan",
    email: "tanvir.h@outlook.com",
    phone: "+8801521443322",
    totalDueAmount: 950,
    dueDate: "30 Nov 2026",
    status: "Overdue",
  },
];

export const STANDARD_PACKAGES: SmsPackageTier[] = [
  { id: "std-nano", name: "Nano", smsCount: 25, price: 15, category: "standard", validityDays: 30 },
  { id: "std-micro", name: "Micro", smsCount: 50, price: 29, category: "standard", validityDays: 30 },
  { id: "std-starter", name: "Starter", smsCount: 100, price: 55, category: "standard", validityDays: 60 },
  { id: "std-mini", name: "Mini", smsCount: 200, price: 105, category: "standard", validityDays: 90 },
  { id: "std-basic", name: "Basic", smsCount: 500, price: 245, category: "standard", validityDays: 180 },
  { id: "std-growth", name: "Growth", smsCount: 1000, price: 460, category: "standard", validityDays: 180 },
  { id: "std-business", name: "Business", smsCount: 2000, price: 880, category: "standard", validityDays: 365 },
  { id: "std-premium-plus", name: "Premium Plus", smsCount: 3500, price: 1330, category: "standard", validityDays: 365 },
  { id: "std-corporate", name: "Corporate", smsCount: 4000, price: 1480, category: "standard", validityDays: 365 },
  { id: "std-corporate-plus", name: "Corporate Plus", smsCount: 4500, price: 1620, category: "standard", validityDays: 365 },
  { id: "std-enterprise", name: "Enterprise", smsCount: 5000, price: 1750, category: "standard", validityDays: 365 },
];

export const MASKING_PACKAGES: SmsPackageTier[] = [
  { id: "msk-starter", name: "Masking Starter", smsCount: 500, price: 375, category: "masking", validityDays: 90 },
  { id: "msk-growth", name: "Masking Growth", smsCount: 1000, price: 720, category: "masking", validityDays: 180 },
  { id: "msk-business", name: "Masking Business", smsCount: 2500, price: 1700, category: "masking", validityDays: 365 },
  { id: "msk-corporate", name: "Masking Corporate", smsCount: 5000, price: 3250, category: "masking", validityDays: 365 },
  { id: "msk-enterprise", name: "Masking Enterprise", smsCount: 10000, price: 6200, category: "masking", validityDays: 365 },
];

export const DUMMY_PAYMENT_HISTORY: SmsPaymentRecord[] = [
  {
    id: "pay-1",
    dateTime: "10, November 2026 02:30 PM",
    packageName: "Basic",
    smsCount: 500,
    amount: 245,
    paymentMethod: "bKash",
    status: "Paid",
  },
];

export const DUMMY_SMS_HISTORY: SmsHistoryRecord[] = [
  {
    id: "hist-1",
    recipientName: "Rahim Uddin",
    recipientPhone: "+8801711223344",
    category: "Due Reminder",
    message:
      "(HelloKhata Store) প্রিয় গ্রাহক, আপনার বকেয়া বিল ৳2,450 পরিশোধ করার জন্য বিনীত অনুরোধ করা হলো। ধন্যবাদ।",
    smsCount: 2,
    dateTime: "29, November 2026 04:12 PM",
    status: "Delivered",
  },
  {
    id: "hist-2",
    recipientName: "VIP Regular Customers (3)",
    recipientPhone: "3 Recipients",
    category: "Group Send",
    message:
      "(HelloKhata Store) নতুন কালেকশনে পাচ্ছেন সর্বোচ্চ ২০% পর্যন্ত বিশেষ ছাড়! আজই আমাদের শোরুমে ভিজিট করুন।",
    smsCount: 6,
    dateTime: "27, November 2026 11:05 AM",
    status: "Delivered",
  },
  {
    id: "hist-3",
    recipientName: "Karim Traders",
    recipientPhone: "+8801812334455",
    category: "Quick Send",
    message: "Your order #INV-2026-094 has been dispatched via courier. Thank you!",
    smsCount: 1,
    dateTime: "25, November 2026 06:40 PM",
    status: "Delivered",
  },
];
