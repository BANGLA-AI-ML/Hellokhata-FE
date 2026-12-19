// Hello Khata OS - Reusable Export Items Modal
// Export items/entities to CSV, Excel, or PDF format

"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  Check,
} from "lucide-react";
import { useAppTranslation } from "@/hooks/useAppTranslation";
import { useSessionStore } from "@/stores/sessionStore";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export type ExportFormat = "csv" | "excel" | "pdf";

export interface ExportColumn<T = any> {
  header: string;
  headerBn?: string;
  key?: string;
  accessor?: (item: T) => any;
}

export interface ExportItemsModalProps<T = any> {
  isOpen: boolean;
  onClose: () => void;
  items: T[];
  // Reusable customization options
  title?: string;
  titleBn?: string;
  description?: string;
  descriptionBn?: string;
  fileName?: string;
  reportTitle?: string;
  columns?: ExportColumn<T>[];
  supportedFormats?: ExportFormat[];
  onCustomExport?: (format: ExportFormat, items: T[]) => Promise<void> | void;
}

const defaultInventoryColumns: ExportColumn[] = [
  { header: "Name", accessor: (item) => item.name || "" },
  { header: "NameBn", accessor: (item) => item.nameBn || "" },
  {
    header: "Category",
    accessor: (item) => item.category?.name || item.category || "",
  },
  { header: "SKU", accessor: (item) => item.sku || "" },
  { header: "Barcode", accessor: (item) => item.barcode || "" },
  { header: "Unit", accessor: (item) => item.unit || "" },
  { header: "Cost Price", accessor: (item) => item.costPrice ?? 0 },
  { header: "Selling Price", accessor: (item) => item.sellingPrice ?? 0 },
  { header: "Wholesale Price", accessor: (item) => item.wholesalePrice ?? "" },
  { header: "VIP Price", accessor: (item) => item.vipPrice ?? "" },
  { header: "Current Stock", accessor: (item) => item.currentStock ?? 0 },
  { header: "Min Stock", accessor: (item) => item.minStock ?? 0 },
];

export default function ExportItemsModal<T = any>({
  isOpen,
  onClose,
  items,
  title,
  titleBn,
  description,
  descriptionBn,
  fileName = "export",
  reportTitle,
  columns,
  supportedFormats = ["csv", "excel", "pdf"],
  onCustomExport,
}: ExportItemsModalProps<T>) {
  const { isBangla } = useAppTranslation();
  const { business } = useSessionStore();

  const [format, setFormat] = useState<ExportFormat>(
    supportedFormats[0] || "csv",
  );
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);

  const itemsToExport = items || [];
  const activeColumns =
    columns && columns.length > 0 ? columns : defaultInventoryColumns;

  const displayTitle = isBangla
    ? titleBn || "তথ্য রপ্তানি করুন"
    : title || "Export Data";

  const displayDescription = isBangla
    ? descriptionBn || `${itemsToExport.length}টি রেকর্ড রপ্তানি করুন`
    : description || `Export ${itemsToExport.length} records`;

  const formatConfig = {
    csv: {
      icon: FileText,
      label: "CSV",
      labelBn: "CSV",
      description: "Comma-separated values (.csv)",
    },
    excel: {
      icon: FileSpreadsheet,
      label: "Excel",
      labelBn: "এক্সেল",
      description: "Microsoft Excel format (.xls)",
    },
    pdf: {
      icon: FileText,
      label: "PDF",
      labelBn: "PDF",
      description: "Printable / PDF format",
    },
  };

  const handleExport = async () => {
    setIsExporting(true);
    setExportSuccess(false);

    try {
      if (onCustomExport) {
        await onCustomExport(format, itemsToExport);
        setExportSuccess(true);
        toast.success(isBangla ? "রপ্তানি সফল হয়েছে" : "Export successful");
        setTimeout(() => onClose(), 1500);
        return;
      }

      if (format === "csv") {
        // Generate CSV
        const headers = activeColumns.map((col) =>
          isBangla && col.headerBn ? col.headerBn : col.header,
        );

        const csvRows = [
          headers.join(","),
          ...itemsToExport.map((item) =>
            activeColumns
              .map((col) => {
                const val = col.accessor
                  ? col.accessor(item)
                  : col.key
                    ? (item as any)[col.key]
                    : "";
                const strVal = String(val ?? "");
                return `"${strVal.replace(/"/g, '""')}"`;
              })
              .join(","),
          ),
        ];

        const csvContent = "\ufeff" + csvRows.join("\n"); // Add UTF-8 BOM
        const blob = new Blob([csvContent], {
          type: "text/csv;charset=utf-8;",
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${fileName}_${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      } else if (format === "excel") {
        // Generate Excel (HTML table format)
        const headers = activeColumns.map((col) =>
          isBangla && col.headerBn ? col.headerBn : col.header,
        );

        const html = `
          <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
            <head><meta charset="UTF-8"></head>
            <body>
              <table border="1">
                <thead>
                  <tr>
                    ${headers.map((h) => `<th>${h}</th>`).join("")}
                  </tr>
                </thead>
                <tbody>
                  ${itemsToExport
                    .map(
                      (item) => `
                    <tr>
                      ${activeColumns
                        .map((col) => {
                          const val = col.accessor
                            ? col.accessor(item)
                            : col.key
                              ? (item as any)[col.key]
                              : "";
                          return `<td>${val ?? ""}</td>`;
                        })
                        .join("")}
                    </tr>
                  `,
                    )
                    .join("")}
                </tbody>
              </table>
            </body>
          </html>
        `;

        const blob = new Blob([html], {
          type: "application/vnd.ms-excel;charset=utf-8;",
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${fileName}_${new Date().toISOString().slice(0, 10)}.xls`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      } else if (format === "pdf") {
        // Create printable HTML
        const headers = activeColumns.map((col) =>
          isBangla && col.headerBn ? col.headerBn : col.header,
        );

        const printWindow = window.open("", "_blank");
        if (printWindow) {
          printWindow.document.write(`
            <!DOCTYPE html>
            <html>
              <head>
                <title>${reportTitle || `${business?.name || "Hello Khata"} - Report`}</title>
                <style>
                  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; padding: 24px; color: #1e293b; }
                  h1 { color: #0f172a; font-size: 20px; font-weight: 700; margin-bottom: 4px; }
                  .meta { font-size: 12px; color: #64748b; margin-bottom: 20px; }
                  table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 11px; }
                  th, td { border: 1px solid #e2e8f0; padding: 6px 10px; text-align: left; }
                  th { background-color: #f8fafc; font-weight: 600; color: #475569; }
                  tr:nth-child(even) { background-color: #fcfdfe; }
                </style>
              </head>
              <body>
                <h1>${reportTitle || `${business?.name || "Hello Khata"} - Report`}</h1>
                <div class="meta">
                  <span>Generated: ${new Date().toLocaleString()}</span> | 
                  <span>Business: ${business?.name || ""}</span> | 
                  <span>Total Records: ${itemsToExport.length}</span>
                </div>
                <table>
                  <thead>
                    <tr>
                      ${headers.map((h) => `<th>${h}</th>`).join("")}
                    </tr>
                  </thead>
                  <tbody>
                    ${itemsToExport
                      .map(
                        (item) => `
                      <tr>
                        ${activeColumns
                          .map((col) => {
                            const val = col.accessor
                              ? col.accessor(item)
                              : col.key
                                ? (item as any)[col.key]
                                : "";
                            return `<td>${val ?? ""}</td>`;
                          })
                          .join("")}
                      </tr>
                    `,
                      )
                      .join("")}
                  </tbody>
                </table>
                <script>window.print();</script>
              </body>
            </html>
          `);
          printWindow.document.close();
        }
      }

      setExportSuccess(true);
      toast.success(isBangla ? "রপ্তানি সফল হয়েছে" : "Export successful");

      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (error) {
      console.error("Export error:", error);
      toast.error(isBangla ? "রপ্তানি ব্যর্থ হয়েছে" : "Export failed");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Download className="h-5 w-5 text-primary" />
            {displayTitle}
          </DialogTitle>
          <DialogDescription>{displayDescription}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-3">
          {/* Format Selection */}
          <div
            className={cn(
              "grid gap-2",
              supportedFormats.length === 1
                ? "grid-cols-1"
                : supportedFormats.length === 2
                  ? "grid-cols-2"
                  : "grid-cols-3",
            )}
          >
            {supportedFormats.map((fmt) => {
              const config = formatConfig[fmt];
              if (!config) return null;
              const Icon = config.icon;
              const isSelected = format === fmt;

              return (
                <button
                  key={fmt}
                  onClick={() => setFormat(fmt)}
                  className={cn(
                    "flex flex-col items-center gap-2 p-3 rounded-xl border transition-all cursor-pointer",
                    isSelected
                      ? "border-primary bg-primary/10 text-primary shadow-xs"
                      : "border-border hover:border-primary/50 hover:bg-muted/30",
                  )}
                >
                  <Icon className="h-5 w-5" />
                  <span className="text-xs font-semibold">
                    {isBangla ? config.labelBn : config.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Selected Format Description */}
          {formatConfig[format] && (
            <div className="p-2.5 rounded-lg bg-muted/40 text-xs text-muted-foreground text-center border border-border/50">
              {formatConfig[format].description}
            </div>
          )}

          {/* Export Success Banner */}
          {exportSuccess && (
            <div className="flex items-center justify-center gap-2 p-3 rounded-xl bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 text-sm font-medium">
              <Check className="h-4 w-4" />
              <span>{isBangla ? "রপ্তানি সম্পন্ন!" : "Export complete!"}</span>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="outline" onClick={onClose}>
              {isBangla ? "বাতিল" : "Cancel"}
            </Button>
            <Button
              onClick={handleExport}
              disabled={isExporting || itemsToExport.length === 0}
            >
              {isExporting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  {isBangla ? "রপ্তানি হচ্ছে..." : "Exporting..."}
                </>
              ) : (
                <>
                  <Download className="h-4 w-4 mr-2" />
                  {isBangla ? "রপ্তানি করুন" : "Export"}
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export { ExportItemsModal, ExportItemsModal as ExportModal };
