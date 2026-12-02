"use client";

import React from "react";
import { Send, ShoppingBag, Signal, Wifi, BatteryFull } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/premium";
import { useAppTranslation } from "@/hooks/useAppTranslation";
import { useSessionStore } from "@/stores/sessionStore";

export function calculateSmsSegments(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const isUnicode = /[^\x00-\x7F]/.test(trimmed);
  if (isUnicode) {
    return trimmed.length <= 70 ? 1 : Math.ceil(trimmed.length / 67);
  }
  return trimmed.length <= 160 ? 1 : Math.ceil(trimmed.length / 153);
}

interface SmsPhonePreviewProps {
  message: string;
  onMessageChange?: (text: string) => void;
  onQuickSendClick?: () => void;
}

export function SmsPhonePreview({
  message,
  onMessageChange,
  onQuickSendClick,
}: SmsPhonePreviewProps) {
  const { isBangla } = useAppTranslation();
  const { business } = useSessionStore();
  const segments = calculateSmsSegments(message);
  const charCount = message.trim().length;

  const placeholderText = isBangla
    ? "আপনার মেসেজ প্রিভিউ এখানে দেখা যাবে।"
    : "Your message preview will appear here.";

  return (
    <div className="flex flex-col items-center justify-center py-2">
      <div className="relative w-[300px] sm:w-[325px] h-[610px] sm:h-[640px] rounded-[48px] p-[11px] bg-gradient-to-b from-[#2e3545] via-[#151a26] to-[#1e2433] shadow-2xl border border-border/80 dark:border-slate-700/80">
        <span className="absolute -left-[3px] top-28 h-8 w-[3px] rounded-l-sm bg-slate-600" />
        <span className="absolute -left-[3px] top-40 h-12 w-[3px] rounded-l-sm bg-slate-600" />
        <span className="absolute -left-[3px] top-56 h-12 w-[3px] rounded-l-sm bg-slate-600" />
        <span className="absolute -right-[3px] top-44 h-16 w-[3px] rounded-r-sm bg-slate-600" />

        <div className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[38px] bg-card dark:bg-[#0d131f] text-foreground">
          <div className="relative flex items-center justify-between px-6 pt-3.5 pb-2 text-[11px] font-semibold select-none">
            <span>9:41</span>
            <div className="h-[22px] w-[92px] rounded-full bg-black flex items-center justify-end pr-2.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#1a2238] ring-1 ring-white/10" />
            </div>
            <div className="flex items-center gap-1">
              <Signal className="h-3 w-3" />
              <Wifi className="h-3 w-3" />
              <BatteryFull className="h-3.5 w-3.5" />
            </div>
          </div>

          <div className="px-4 py-2 border-b border-border/60 dark:border-[#1f283c] flex items-center justify-between text-[11px] text-muted-foreground">
            <span className="font-semibold text-foreground truncate">
              {business?.name || "HelloKhata Store"}
            </span>
            {charCount > 0 && (
              <Badge variant="default" size="sm">
                {charCount} · {segments} SMS
              </Badge>
            )}
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-5 space-y-3 bg-background/40 dark:bg-[#0B0F19]/60">
            <div className="flex items-start gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/15 border border-primary/25 text-primary dark:text-emerald-400 shadow-2xs">
                <ShoppingBag className="h-4 w-4" />
              </div>

              <div className="max-w-[215px] rounded-2xl rounded-tl-sm bg-card dark:bg-[#131823] border border-border dark:border-[#1e2738] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-foreground shadow-xs break-words whitespace-pre-wrap">
                {message.trim() ? message : placeholderText}
              </div>
            </div>
          </div>

          <div className="px-3.5 pb-5 pt-2.5 border-t border-border/60 dark:border-[#1f283c] bg-card dark:bg-[#0d131f]">
            <div className="flex items-center gap-2">
              <Input
                type="text"
                value={message}
                onChange={(e) => onMessageChange?.(e.target.value)}
                readOnly={!onMessageChange}
                placeholder={isBangla ? "আপনার মেসেজ..." : "Your Message..."}
                className="h-9 flex-1 rounded-full bg-background/80 border-border/60 px-3.5 text-xs focus-visible:ring-1 focus-visible:ring-primary/30"
              />
              <Button
                type="button"
                size="icon"
                onClick={onQuickSendClick}
                aria-label="Send preview message"
                className="h-9 w-9 shrink-0 rounded-full bg-primary text-primary-foreground shadow-xs hover:bg-primary-hover cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
              </Button>
            </div>
            <div className="mx-auto mt-3 h-1 w-28 rounded-full bg-foreground/25" />
          </div>
        </div>
      </div>
    </div>
  );
}
