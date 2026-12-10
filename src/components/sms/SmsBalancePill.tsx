"use client";

import React from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppTranslation } from "@/hooks/useAppTranslation";
import { useGetSmsStats } from "@/hooks/api/useSMS";
import { cn } from "@/lib/utils";

interface SmsBalancePillProps {
  balance?: number;
  className?: string;
}

export function SmsBalancePill({
  balance,
  className,
}: SmsBalancePillProps) {
  const { isBangla } = useAppTranslation();
  const { data: stats } = useGetSmsStats();
  const displayBalance = balance ?? stats?.remainingSms ?? 0;

  return (
    <div className={cn("flex items-center gap-3.5 shrink-0", className)}>
      <div className="text-center leading-tight px-2.5 py-1 rounded-xl bg-primary/10 border border-primary/20">
        <p className="text-xs sm:text-sm font-bold text-primary dark:text-emerald-400">
          {Number(displayBalance).toLocaleString()} SMS
        </p>
        <p className="text-[10px] sm:text-[11px] text-muted-foreground">
          {isBangla ? "বর্তমান ব্যালেন্স" : "Available Balance"}
        </p>
      </div>
      <Button
        asChild
        variant="outline"
        className="h-9 sm:h-10 px-3.5 sm:px-4 rounded-xl font-semibold border-border/80 hover:bg-muted/80 hover:border-primary/40 text-xs sm:text-sm cursor-pointer transition-all"
      >
        <Link href="/sms/sms-packages">
          <Plus className="h-3.5 w-3.5 text-primary dark:text-emerald-400" />
          <span>{isBangla ? "রিফিল করুন" : "Refill Now"}</span>
        </Link>
      </Button>
    </div>
  );
}
