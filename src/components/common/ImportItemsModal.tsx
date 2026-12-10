// Hello Khata OS - Reusable Import Items Modal
// CSV/Excel file selection modal for bulk import

"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Upload, FileSpreadsheet, Download, Loader2, X } from "lucide-react";
import { useAppTranslation } from "@/hooks/useAppTranslation";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export interface ImportModalResult {
  formData: FormData;
  file: File;
}

export interface ImportItemsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (formData: FormData, file: File) => Promise<void> | void;
  isLoading?: boolean;
  title?: string;
  titleBn?: string;
  description?: string;
  descriptionBn?: string;
  accept?: string;
  showTemplateDownload?: boolean;
  templateData?: string;
  templateFileName?: string;
  onDownloadTemplate?: () => void;
}

export default function ImportItemsModal({
  isOpen,
  onClose,
  onSuccess,
  isLoading = false,
  title,
  titleBn,
  description,
  descriptionBn,
  accept = ".csv",
  showTemplateDownload = false,
  templateData,
  templateFileName = "import_template.csv",
  onDownloadTemplate,
}: ImportItemsModalProps) {
  const { isBangla } = useAppTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isBusy = isLoading || isSubmitting;

  const displayTitle = isBangla
    ? titleBn || "পণ্য আমদানি করুন"
    : title || "Import Items";

  const displayDescription = isBangla
    ? descriptionBn || "CSV ফাইল থেকে একবারে একাধিক পণ্য যোগ করুন"
    : description || "Add multiple items at once from a CSV file";

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (
        accept === ".csv" &&
        !selectedFile.name.toLowerCase().endsWith(".csv")
      ) {
        toast.error(
          isBangla
            ? "শুধুমাত্র CSV ফাইল সমর্থিত"
            : "Only CSV files are supported",
        );
        return;
      }
      setFile(selectedFile);
    }
  };

  const handleDownloadTemplate = () => {
    if (onDownloadTemplate) {
      onDownloadTemplate();
      return;
    }

    if (!templateData) return;

    const content = templateData.startsWith("\ufeff")
      ? templateData
      : "\ufeff" + templateData;
    const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = templateFileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(
      isBangla
        ? "টেমপ্লেট ডাউনলোড সম্পন্ন হয়েছে"
        : "Template downloaded successfully",
    );
  };

  const handleImport = async () => {
    if (!file) {
      toast.error(
        isBangla
          ? "দয়া করে একটি ফাইল নির্বাচন করুন"
          : "Please select a file to import",
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      if (onSuccess) {
        await onSuccess(formData, file);
      }
      handleClose();
    } catch (error: any) {
      console.error("Import error:", error);
      const errorMsg =
        error?.response?.data?.message ||
        error?.message ||
        (isBangla ? "আমদানি ব্যর্থ হয়েছে" : "Import failed");
      toast.error(errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setFile(null);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5 text-primary" />
            {displayTitle}
          </DialogTitle>
          <DialogDescription>{displayDescription}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Optional Template Download (shown only if configured) */}
          {showTemplateDownload && (templateData || onDownloadTemplate) && (
            <div className="flex items-center justify-between p-3 rounded-xl bg-muted/40 border border-border/60">
              <div className="flex items-center gap-3">
                <FileSpreadsheet className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm font-medium">
                    {isBangla ? "টেমপ্লেট ডাউনলোড করুন" : "Download Template"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {isBangla
                      ? "সঠিক ফরম্যাটে ফাইল তৈরি করুন"
                      : "Create file in correct format"}
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownloadTemplate}
                className="h-8 px-3 rounded-lg text-xs"
              >
                <Download className="h-3.5 w-3.5 mr-1.5" />
                {isBangla ? "ডাউনলোড" : "Download"}
              </Button>
            </div>
          )}

          {/* File Upload Zone */}
          <div>
            <Label className="mb-2 block text-xs font-medium">
              {isBangla ? "ফাইল নির্বাচন করুন" : "Select File"}
            </Label>
            <input
              ref={fileInputRef}
              type="file"
              accept={accept}
              onChange={handleFileChange}
              className="hidden"
            />
            <div
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                "border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all",
                file
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/50 hover:bg-muted/30",
              )}
            >
              {file ? (
                <div className="flex items-center justify-center gap-3">
                  <FileSpreadsheet className="h-8 w-8 text-primary shrink-0" />
                  <div className="text-left flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{file.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {(file.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 shrink-0 hover:bg-destructive/10 hover:text-destructive"
                    onClick={(e) => {
                      e.stopPropagation();
                      setFile(null);
                    }}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <>
                  <Upload className="h-9 w-9 mx-auto mb-2 text-muted-foreground" />
                  <p className="text-sm font-medium">
                    {isBangla ? "ফাইল নির্বাচন করুন" : "Click to select file"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {isBangla
                      ? `${accept} ফরম্যাট সমর্থিত`
                      : `Supports ${accept} format`}
                  </p>
                </>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="outline" onClick={handleClose} disabled={isBusy}>
              {isBangla ? "বাতিল" : "Cancel"}
            </Button>
            <Button onClick={handleImport} disabled={!file || isBusy}>
              {isBusy ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  {isBangla ? "প্রক্রিয়াকরণ হচ্ছে..." : "Processing..."}
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-2" />
                  {isBangla ? "আমদানি করুন" : "Import"}
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
