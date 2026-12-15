"use client";

import React, { forwardRef } from "react";
import { InvoiceData } from "@/types/invoice";
import { cn } from "@/lib/utils";
import { useCurrency } from "@/hooks/useAppTranslation";

interface InvoiceTemplateProps {
  data: InvoiceData;
  isBangla?: boolean;
  className?: string;
}

export const InvoiceTemplate = forwardRef<HTMLDivElement, InvoiceTemplateProps>(
  ({ data, isBangla = true, className }, ref) => {
    const { formatCurrency, formatNumber } = useCurrency();
    const {
      documentType = "sale",
      invoiceNumber,
      date,
      status = "DUE",
      business,
      customer,
      items,
      subtotal,
      discount = 0,
      tax = 0,
      additionalCharges = 0,
      paidAmount = 0,
      dueAmount = 0,
      changeAmount = 0,
      returnPolicy,
      footerNote,
      paperSize = "A4",
      printerType = "normal",
      inWords,
      inWordsBn,
      inWordsEn,
    } = data;

    const isThermal = printerType === "thermal";
    const isPurchase =
      documentType === "purchase" || documentType === "purchase_return";
    const isReturn =
      documentType === "sale_return" || documentType === "purchase_return";
    const netTotal = Math.max(0, subtotal - discount + tax + (additionalCharges || 0));

    const statusConfig = {
      PAID: {
        bg: "bg-[#ecfdf5] text-[#059669] border-[#a7f3d0]",
        thermalText: "text-[#059669]",
        label: isBangla ? "পরিশোধিত" : "PAID",
      },
      PARTIAL: {
        bg: "bg-[#fffbeb] text-[#d97706] border-[#fde68a]",
        thermalText: "text-[#d97706]",
        label: isBangla ? "আংশিক" : "PARTIAL",
      },
      DUE: {
        bg: "bg-[#fff1f2] text-[#e11d48] border-[#fecdd3]",
        thermalText: "text-[#e11d48]",
        label: isBangla ? "বকেয়া" : "DUE",
      },
    };
    const currentStatus = statusConfig[status] || statusConfig.DUE;

    if (isThermal) {
      return (
        <div
          ref={ref}
          className={cn(
            "thermal-receipt w-full max-w-[290px] mx-auto bg-[#ffffff] text-[#0f172a] p-4 text-[11px] font-mono space-y-3 relative",
            className
          )}
        >
          {/* Thermal Header */}
          <div className="text-center space-y-1 pb-2">
            {business.logoUrl && (
              <img
                src={business.logoUrl}
                alt="Business logo"
                className="h-8 max-w-[100px] object-contain mx-auto mb-1 grayscale contrast-125"
              />
            )}
            <h2 className="font-bold text-sm text-[#0f172a] uppercase tracking-tight">
              {business.name || (isBangla ? "ব্যবসার নাম" : "Business Name")}
            </h2>
            {business.address && (
              <p className="text-[10px] text-[#475569] font-sans">
                {business.address}
              </p>
            )}
            {business.phone && (
              <p className="text-[10px] text-[#475569] font-sans">
                {isBangla ? "মোবাইল: " : "Tel: "}
                {business.phone}
              </p>
            )}
            {business.email && (
              <p className="text-[10px] text-[#475569] font-sans">
                {business.email}
              </p>
            )}
          </div>

          {/* Metadata */}
          <div className="space-y-0.5 text-[10.5px]">
            <div className="flex justify-between">
              <span className="text-[#64748b]">
                {isReturn
                  ? isBangla
                    ? "রিটার্ন নং:"
                    : "RET:"
                  : isPurchase
                    ? isBangla
                      ? "ক্রয় নং:"
                      : "GRN/INV:"
                    : isBangla
                      ? "ইনভয়েস:"
                      : "INV:"}
              </span>
              <span className="font-semibold text-[#0f172a]">{invoiceNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748b]">{isBangla ? "তারিখ:" : "Date:"}</span>
              <span className="text-[#0f172a]">{date}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748b]">{isBangla ? "অবস্থা:" : "Status:"}</span>
              <span className={cn("font-bold uppercase", currentStatus.thermalText)}>
                {currentStatus.label}
              </span>
            </div>
          </div>

          {/* Customer Info */}
          {(customer?.name || customer?.phone) && (
            <div className="space-y-0.5 text-[10px] bg-[#f8fafc] p-1.5 rounded">
              <div className="flex justify-between">
                <span className="text-[#64748b]">
                  {isPurchase
                    ? isBangla
                      ? "সরবরাহকারী:"
                      : "Supplier:"
                    : isBangla
                      ? "গ্রাহক:"
                      : "Customer:"}
                </span>
                <span className="font-semibold text-[#1e293b]">{customer.name || "-"}</span>
              </div>
              {customer.phone && (
                <div className="flex justify-between">
                  <span className="text-[#64748b]">{isBangla ? "মোবাইল:" : "Phone:"}</span>
                  <span className="text-[#334155]">{customer.phone}</span>
                </div>
              )}
              {customer.address && (
                <div className="flex justify-between">
                  <span className="text-[#64748b]">{isBangla ? "ঠিকানা:" : "Address:"}</span>
                  <span className="text-[#334155] truncate max-w-[130px]">
                    {customer.address}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Items Listing */}
          <div className="space-y-2 text-[10.5px]">
            <div className="flex justify-between font-bold pb-1 text-[#334155]">
              <span>{isBangla ? "বিবরণ" : "ITEM"}</span>
              <span>{isBangla ? "মোট" : "AMOUNT"}</span>
            </div>
            {items.map((item, idx) => (
              <div key={item.id || idx} className="space-y-0.5">
                <div className="font-medium text-[#1e293b]">{item.name}</div>
                <div className="flex justify-between text-[10px] text-[#475569]">
                  <span>
                    {formatNumber(item.qty)} x {formatCurrency(item.price)}
                  </span>
                  <span className="font-semibold text-[#0f172a]">
                    {formatCurrency(item.qty * item.price)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Totals */}
          <div className="space-y-1 text-[10.5px]">
            <div className="flex justify-between text-[#0f172a]">
              <span>{isBangla ? "মোট:" : "Subtotal:"}</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-[#e11d48]">
                <span>{isBangla ? "ডিসকাউন্ট:" : "Discount:"}</span>
                <span>-{formatCurrency(discount)}</span>
              </div>
            )}
            {tax > 0 && (
              <div className="flex justify-between text-[#0f172a]">
                <span>{isBangla ? "ট্যাক্স:" : "Tax:"}</span>
                <span>{formatCurrency(tax)}</span>
              </div>
            )}
            {additionalCharges > 0 && (
              <div className="flex justify-between text-[#0f172a]">
                <span>{isBangla ? "অতিরিক্ত চার্জ:" : "Additional:"}</span>
                <span>+{formatCurrency(additionalCharges)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-xs pt-1 text-[#0f172a]">
              <span>{isBangla ? "সর্বমোট:" : "NET TOTAL:"}</span>
              <span>{formatCurrency(netTotal)}</span>
            </div>
            <div className="flex justify-between text-[#475569]">
              <span>{isBangla ? "পরিশোধ:" : "Paid:"}</span>
              <span className="font-semibold text-[#059669]">
                {formatCurrency(paidAmount)}
              </span>
            </div>
            <div className="flex justify-between font-semibold text-[#e11d48]">
              <span>{isBangla ? "বকেয়া:" : "Due:"}</span>
              <span>{formatCurrency(dueAmount)}</span>
            </div>
            {changeAmount > 0 && (
              <div className="flex justify-between text-[#d97706]">
                <span>{isBangla ? "ফেরত:" : "Change:"}</span>
                <span>{formatCurrency(changeAmount)}</span>
              </div>
            )}
          </div>

          {/* Paid in Words in Thermal */}
          {(inWordsBn || inWordsEn || inWords) && (
            <div className="pt-1.5 space-y-0.5 text-[9.5px]">
              {inWordsBn && (
                <div className="text-[#334155] leading-tight">
                  <span className="text-[#64748b] font-medium">
                    {isBangla ? "পরিশোধ (বাংলা): " : "Paid (BN): "}
                  </span>
                  <span className="font-semibold">{inWordsBn}</span>
                </div>
              )}
              {inWordsEn && (
                <div className="text-[#334155] leading-tight">
                  <span className="text-[#64748b] font-medium">
                    {isBangla ? "পরিশোধ (ইংরেজি): " : "Paid (EN): "}
                  </span>
                  <span className="italic">{inWordsEn}</span>
                </div>
              )}
              {!inWordsBn && !inWordsEn && inWords && (
                <div className="text-[#334155] leading-tight">
                  <span className="text-[#64748b]">{isBangla ? "কথায়: " : "In Words: "}</span>
                  <span className="italic">{inWords}</span>
                </div>
              )}
            </div>
          )}

          {/* Thermal Barcode & Footer */}
          <div className="text-center space-y-1.5 pt-1">
            {returnPolicy && (
              <div className="pt-2 text-center space-y-0.5">
                <p className="text-[9.5px] font-bold text-[#334155]">
                  {isBangla ? "রিটার্ন ও এক্সচেঞ্জ পলিসি:" : "Return & Exchange Policy:"}
                </p>
                <p className="text-[9px] text-[#475569] font-sans leading-tight">
                  {returnPolicy}
                </p>
              </div>
            )}
            <svg
              className="w-3/5 h-10 mx-auto"
              viewBox="0 0 200 40"
              preserveAspectRatio="none"
            >
              <rect width="200" height="40" fill="#ffffff" />
              <path
                d="M 5 0 V 40 M 8 0 V 40 M 12 0 V 40 M 18 0 V 40 M 20 0 V 40 M 26 0 V 40 M 30 0 V 40 M 32 0 V 40 M 38 0 V 40 M 42 0 V 40 M 48 0 V 40 M 50 0 V 40 M 56 0 V 40 M 60 0 V 40 M 64 0 V 40 M 70 0 V 40 M 72 0 V 40 M 78 0 V 40 M 82 0 V 40 M 88 0 V 40 M 90 0 V 40 M 96 0 V 40 M 100 0 V 40 M 104 0 V 40 M 110 0 V 40 M 114 0 V 40 M 118 0 V 40 M 124 0 V 40 M 128 0 V 40 M 132 0 V 40 M 138 0 V 40 M 142 0 V 40 M 148 0 V 40 M 150 0 V 40 M 156 0 V 40 M 160 0 V 40 M 164 0 V 40 M 170 0 V 40 M 174 0 V 40 M 180 0 V 40 M 184 0 V 40 M 188 0 V 40 M 194 0 V 40"
                stroke="#0f172a"
                strokeWidth="2"
              />
            </svg>
            <p className="font-mono text-[10px] text-[#475569] tracking-wider">
              {invoiceNumber}
            </p>
            {footerNote && (
              <p className="text-[10.5px] text-[#64748b] italic pt-2">
                {footerNote}
              </p>
            )}
            <p className="text-[9px] text-[#94a3b8] font-sans pt-1">
              *** {isBangla ? "ধন্যবাদ, আবার আসবেন" : "Thank You, Come Again"} ***
            </p>
          </div>
        </div>
      );
    }

    // Normal A4/A5 Printable Invoice Component
    return (
      <div
        ref={ref}
        className={cn(
          "normal-invoice w-full bg-[#ffffff] text-[#0f172a] p-4 space-y-1.5 text-[11px] mx-auto",
          paperSize === "A5" ? "max-w-[400px]" : "max-w-[550px]",
          className
        )}
      >
        {/* Business Header */}
        <div
          data-pdf-block="true"
          className="text-center space-y-0.5 pb-1.5"
        >
          {business.logoUrl && (
            <img
              src={business.logoUrl}
              alt="Business logo"
              className="h-8 max-w-[110px] object-contain mx-auto mb-0.5"
            />
          )}
          <h2 className="font-bold text-sm text-[#0f172a] leading-tight">
            {business.name || (isBangla ? "ব্যবসার নাম" : "Business Name")}
          </h2>
          {(business.address || business.phone || business.email) && (
            <p className="text-[10px] text-[#64748b] leading-tight">
              {[business.address, business.phone, business.email]
                .filter(Boolean)
                .join(" • ")}
            </p>
          )}
        </div>

        {/* Customer & Invoice Details */}
        <div
          data-pdf-block="true"
          className="grid grid-cols-2 gap-2 text-[10px] bg-[#f8fafc] px-2.5 py-2 rounded-md"
        >
          <div className="space-y-0.5">
            <h3 className="font-semibold text-[#1e293b] text-[11px] leading-tight">
              {isPurchase
                ? isBangla
                  ? "সরবরাহকারীর তথ্য:"
                  : "Supplier Details:"
                : isBangla
                  ? "গ্রাহকের তথ্য:"
                  : "Bill To / Customer:"}
            </h3>
            <p className="font-medium text-[#0f172a] leading-tight">
              {customer?.name ||
                (isPurchase
                  ? isBangla
                    ? "সাধারণ সরবরাহকারী"
                    : "General Supplier"
                  : isBangla
                    ? "সাধারণ গ্রাহক"
                    : "Walk-in Customer")}
            </p>
            {customer?.phone && (
              <p className="text-[#475569] text-[10px] leading-tight">
                {customer.phone}
              </p>
            )}
            {customer?.address && (
              <p className="text-[#475569] text-[10px] leading-tight">
                {customer.address}
              </p>
            )}
          </div>

          <div className="space-y-0.5 text-right">
            <h3 className="font-semibold text-[#1e293b] text-[11px] leading-tight">
              {documentType === "purchase_return"
                ? isBangla
                  ? "ক্রয় ফেরত তথ্য"
                  : "Purchase Return"
                : documentType === "sale_return"
                  ? isBangla
                    ? "বিক্রয় ফেরত তথ্য"
                    : "Sales Return"
                  : isPurchase
                    ? isBangla
                      ? "ক্রয় ইনভয়েস তথ্য"
                      : "Purchase Invoice"
                    : isBangla
                      ? "ইনভয়েস তথ্য"
                      : "Invoice Info"}
            </h3>
            <p className="text-[#475569] font-mono text-[10px] leading-tight">
              <span className="text-[#94a3b8] font-sans">
                {isReturn
                  ? isBangla
                    ? "রিটার্ন নম্বর:"
                    : "Return No:"
                  : isPurchase
                    ? isBangla
                      ? "ক্রয় নম্বর:"
                      : "GRN / Invoice No:"
                    : isBangla
                      ? "ইনভয়েস নম্বর:"
                      : "Invoice No:"}
              </span>{" "}
              {invoiceNumber}
            </p>
            <p className="text-[10px] leading-tight">
              <span className="text-[#94a3b8]">
                {isBangla ? "স্ট্যাটাস:" : "Status:"}
              </span>{" "}
              <span
                className={cn(
                  "font-bold uppercase",
                  currentStatus.thermalText
                )}
              >
                {currentStatus.label}
              </span>
            </p>
            <p className="text-[#64748b] text-[10px] leading-tight">
              <span className="text-[#94a3b8]">
                {isBangla ? "তারিখ:" : "Date:"}
              </span>{" "}
              {date}
            </p>
          </div>
        </div>

        {/* Products Table */}
        <div className="space-y-1">
          <h3
            data-pdf-block="true"
            className="font-semibold text-[#1e293b] text-[11px] leading-tight"
          >
            {isBangla ? "পণ্যসমূহ" : "Products"}
          </h3>
          <div className="rounded-md">
            <table className="w-full border-collapse text-[10px]">
              <thead>
                <tr
                  data-pdf-block="true"
                  className="bg-[#f8fafc] text-[#475569] text-[10px] font-semibold"
                >
                  <th className="text-left px-2 py-1 font-semibold w-[44%]">
                    {isBangla ? "পণ্য" : "Product"}
                  </th>
                  <th className="text-right px-2 py-1 font-semibold w-[20%]">
                    {isBangla ? "একক মূল্য" : "Unit Price"}
                  </th>
                  <th className="text-center px-2 py-1 font-semibold w-[16%]">
                    {isBangla ? "পরিমাণ" : "Qty"}
                  </th>
                  <th className="text-right px-2 py-1 font-semibold w-[20%]">
                    {isBangla ? "মোট" : "Total"}
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => (
                  <tr
                    key={item.id || idx}
                    data-pdf-block="true"
                    className="text-[#334155]"
                  >
                    <td className="px-2 py-1 font-medium break-words align-middle leading-tight">
                      {item.name}
                    </td>
                    <td className="px-2 py-1 text-right align-middle leading-tight whitespace-nowrap">
                      {formatCurrency(item.price)}
                    </td>
                    <td className="px-2 py-1 text-center align-middle leading-tight whitespace-nowrap">
                      {formatNumber(item.qty)}
                      {item.unit ? ` ${item.unit}` : ""}
                    </td>
                    <td className="px-2 py-1 text-right font-medium text-[#0f172a] align-middle leading-tight whitespace-nowrap">
                      {formatCurrency(item.qty * item.price)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Subtotal & Calculations */}
        <div data-pdf-block="true" className="space-y-0.5 text-[10px]">
          <div className="flex justify-between text-[#475569] leading-tight">
            <span>{isBangla ? "সাবটোটাল" : "Subtotal"}</span>
            <span>{formatCurrency(subtotal)}</span>
          </div>
          {discount > 0 && (
            <div className="flex justify-between text-[#f43f5e] leading-tight">
              <span>{isBangla ? "ডিসকাউন্ট" : "Discount"}</span>
              <span>-{formatCurrency(discount)}</span>
            </div>
          )}
          {tax > 0 && (
            <div className="flex justify-between text-[#475569] leading-tight">
              <span>{isBangla ? "ট্যাক্স" : "Tax"}</span>
              <span>{formatCurrency(tax)}</span>
            </div>
          )}
          {additionalCharges > 0 && (
            <div className="flex justify-between text-[#475569] leading-tight">
              <span>{isBangla ? "অতিরিক্ত চার্জ" : "Additional Charge"}</span>
              <span>+{formatCurrency(additionalCharges)}</span>
            </div>
          )}

          <div className="flex justify-between font-bold text-[#0f172a] text-xs pt-1 mt-0.5 leading-tight">
            <span>{isBangla ? "সর্বমোট" : "Grand Total"}</span>
            <span className="text-[#0f172a]">
              {formatCurrency(netTotal)}
            </span>
          </div>

          <div className="pt-0.5 space-y-0.5 text-[10px]">
            <div className="flex justify-between text-[#475569] leading-tight">
              <span>{isBangla ? "পরিশোধিত:" : "Paid Amount:"}</span>
              <span className="text-[#059669] font-semibold">
                {formatCurrency(paidAmount)}
              </span>
            </div>
            <div className="flex justify-between text-[#475569] leading-tight">
              <span>{isBangla ? "বকেয়া:" : "Due Amount:"}</span>
              <span className="text-[#e11d48] font-semibold">
                {formatCurrency(dueAmount)}
              </span>
            </div>
            {changeAmount > 0 && (
              <div className="flex justify-between text-[#475569] leading-tight">
                <span>{isBangla ? "ফেরত দেওয়া পরিমাণ:" : "Change Amount:"}</span>
                <span className="text-[#d97706] font-semibold">
                  {formatCurrency(changeAmount)}
                </span>
              </div>
            )}
          </div>

          {/* Paid in words in both Bangla and English */}
          {(inWordsBn || inWordsEn || inWords) && (
            <div className="mt-1 space-y-0.5 bg-[#f8fafc] px-2 py-1 rounded">
              {inWordsBn && (
                <div className="flex flex-col sm:flex-row sm:justify-between text-[9.5px] gap-0.5 leading-tight">
                  <span className="font-medium text-[#64748b] shrink-0">
                    {isBangla ? "পরিশোধিত কথায় (বাংলা):" : "Paid in Words (BN):"}
                  </span>
                  <span className="font-semibold text-[#065f46] text-right">
                    {inWordsBn}
                  </span>
                </div>
              )}
              {inWordsEn && (
                <div className="flex flex-col sm:flex-row sm:justify-between text-[9.5px] gap-0.5 leading-tight">
                  <span className="font-medium text-[#64748b] shrink-0">
                    {isBangla ? "পরিশোধিত কথায় (ইংরেজি):" : "Paid in Words (EN):"}
                  </span>
                  <span className="italic font-medium text-[#065f46] text-right">
                    {inWordsEn}
                  </span>
                </div>
              )}
              {!inWordsBn && !inWordsEn && inWords && (
                <div className="flex flex-col sm:flex-row sm:justify-between text-[9.5px] gap-0.5 leading-tight">
                  <span className="font-medium text-[#64748b] shrink-0">
                    {isBangla ? "কথায়:" : "In Words:"}
                  </span>
                  <span className="italic font-medium text-[#334155] text-right">
                    {inWords}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Policy */}
        {returnPolicy && (
          <div
            data-pdf-block="true"
            className="pt-1.5 space-y-0.5"
          >
            <h4 className="font-semibold text-[10px] text-[#334155] leading-tight">
              {isBangla ? "রিটার্ন ও এক্সচেঞ্জ পলিসি:" : "Return & Exchange Policy:"}
            </h4>
            <p className="text-[9.5px] text-[#64748b] leading-snug bg-[#f8fafc] px-2 py-1 rounded">
              {returnPolicy}
            </p>
          </div>
        )}

        {/* Barcode */}
        <div
          data-pdf-block="true"
          className="pt-1.5 text-center space-y-0.5"
        >
          <div className="inline-block w-full max-w-[230px]">
            <svg className="w-full h-8" viewBox="0 0 200 40" preserveAspectRatio="none">
              <rect width="200" height="40" fill="#ffffff" />
              <path
                d="M 5 0 V 40 M 8 0 V 40 M 12 0 V 40 M 18 0 V 40 M 20 0 V 40 M 26 0 V 40 M 30 0 V 40 M 32 0 V 40 M 38 0 V 40 M 42 0 V 40 M 48 0 V 40 M 50 0 V 40 M 56 0 V 40 M 60 0 V 40 M 64 0 V 40 M 70 0 V 40 M 72 0 V 40 M 88 0 V 40 M 90 0 V 40 M 96 0 V 40 M 100 0 V 40 M 104 0 V 40 M 110 0 V 40 M 114 0 V 40 M 118 0 V 40 M 124 0 V 40 M 128 0 V 40 M 132 0 V 40 M 138 0 V 40 M 142 0 V 40 M 148 0 V 40 M 150 0 V 40 M 156 0 V 40 M 160 0 V 40 M 164 0 V 40 M 170 0 V 40 M 174 0 V 40 M 180 0 V 40 M 184 0 V 40 M 188 0 V 40 M 194 0 V 40"
                stroke="#0f172a"
                strokeWidth="2"
              />
            </svg>
          </div>
          <p className="font-mono text-[9.5px] text-[#475569] tracking-wider leading-tight">
            {invoiceNumber}
          </p>
        </div>

        {/* Footer Note */}
        {footerNote && (
          <div
            data-pdf-block="true"
            className="pt-1.5 text-center"
          >
            <p className="text-[9.5px] text-[#64748b] italic leading-tight">{footerNote}</p>
          </div>
        )}
      </div>
    );
  }
);

InvoiceTemplate.displayName = "InvoiceTemplate";
