"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAppTranslation } from "@/hooks/useAppTranslation";
import { cn } from "@/lib/utils";

interface SmsPaginationFooterProps {
  totalItems: number;
  page: number;
  pageSize: number;
  pageSizeOptions?: number[];
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

export function SmsPaginationFooter({
  totalItems,
  page,
  pageSize,
  pageSizeOptions = [10, 20, 50],
  onPageChange,
  onPageSizeChange,
}: SmsPaginationFooterProps) {
  const { isBangla } = useAppTranslation();
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const startEntry = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const endEntry = Math.min(page * pageSize, totalItems);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between px-4 md:px-6 py-4 border-t border-border dark:border-[#1f283c] bg-card dark:bg-[#131823] text-xs text-muted-foreground">
      <div className="flex flex-wrap items-center gap-2.5">
        <span>{isBangla ? "দেখান" : "Show"}</span>
        <Select
          value={String(pageSize)}
          onValueChange={(val) => {
            onPageSizeChange(Number(val));
            onPageChange(1);
          }}
        >
          <SelectTrigger
            size="sm"
            className="w-[72px] rounded-lg bg-background/80 hover:bg-background border-border/60 text-xs font-medium cursor-pointer"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {pageSizeOptions.map((opt) => (
              <SelectItem key={opt} value={String(opt)}>
                {opt}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span>
          {isBangla
            ? `মোট ${totalItems} টির মধ্যে ${startEntry} থেকে ${endEntry} দেখানো হচ্ছে`
            : `Showing ${startEntry} to ${endEntry} of ${totalItems} entries`}
        </span>
      </div>

      <div className="flex items-center gap-1.5 self-end sm:self-auto">
        <Button
          type="button"
          variant="outline"
          size="icon"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
          className="h-8 w-8 rounded-lg border-border/70 bg-background/60 hover:bg-muted cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>

        {Array.from({ length: totalPages }, (_, idx) => idx + 1)
          .slice(Math.max(0, page - 3), Math.min(totalPages, page + 2))
          .map((pageNum) => (
            <Button
              key={pageNum}
              type="button"
              variant={pageNum === page ? "default" : "outline"}
              size="sm"
              onClick={() => onPageChange(pageNum)}
              className={cn(
                "h-8 min-w-8 px-2.5 rounded-lg text-xs font-semibold cursor-pointer",
                pageNum !== page &&
                  "border-border/70 bg-background/60 text-foreground hover:bg-muted",
              )}
            >
              {pageNum}
            </Button>
          ))}

        <Button
          type="button"
          variant="outline"
          size="icon"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
          className="h-8 w-8 rounded-lg border-border/70 bg-background/60 hover:bg-muted cursor-pointer"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
