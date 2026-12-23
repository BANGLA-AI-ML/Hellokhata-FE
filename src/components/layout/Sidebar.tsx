"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { useSessionStore } from "@/stores/sessionStore";
import { useUiStore } from "@/stores/uiStore";
import { useAppTranslation } from "@/hooks/useAppTranslation";
import { navGroups } from "@/lib/nav-config";
import { ChevronLeft, ChevronDown, ChevronRight, Crown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";

export function Sidebar() {
  const { t, isBangla } = useAppTranslation();
  const { business, logout, plan, features } = useSessionStore();
  const { sidebarCollapsed, setSidebarCollapsed, currentPage, navigateTo } =
    useUiStore();
  const path = usePathname();
  const language = useUiStore((state) => state.language);

  const [openSubmenus, setOpenSubmenus] = useState<Record<string, boolean>>(
    () => {
      // Initialize with the submenu that is active based on path
      const initialOpen: Record<string, boolean> = {};
      navGroups.forEach((group) => {
        if (group.submenu && group.submenu.some((sub) => path === sub.page)) {
          initialOpen[group.labelKey] = true;
        }
      });
      return initialOpen;
    },
  );

  const toggleSubmenu = (labelKey: string) => {
    if (sidebarCollapsed) {
      setSidebarCollapsed(false);
      setOpenSubmenus((prev) => ({ ...prev, [labelKey]: true }));
      return;
    }
    setOpenSubmenus((prev) => ({
      ...prev,
      [labelKey]: !prev[labelKey],
    }));
  };

  return (
    <TooltipProvider>
      <aside
        className={cn(
          "fixed left-0 top-0 z-40 h-screen",
          "bg-sidebar border-r border-sidebar-border",
          "flex flex-col transition-all duration-300 ease-smooth",
          sidebarCollapsed ? "w-16" : "w-64",
        )}
      >
        {/* Header */}
        <div
          className={cn(
            "flex h-16 items-center border-b border-border-subtle px-4",
            sidebarCollapsed ? "justify-center" : "justify-between",
          )}
        >
          {!sidebarCollapsed && (
            <div className="flex items-center gap-3">
              <div className="flex flex-col">
                <Link href="/">
                  <Image
                    className="h-auto w-[140px] object-contain"
                    src="/logo.png"
                    width={150}
                    height={43}
                    alt="logo"
                  />
                </Link>
              </div>
            </div>
          )}
          <Button
            variant="ghost"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="h-8 w-8 text-muted-foreground hover:text-foreground p-0 flex items-center justify-center"
          >
            <ChevronLeft
              className={cn(
                "h-4 w-4 transition-transform duration-200",
                sidebarCollapsed && "rotate-180",
              )}
            />
          </Button>
        </div>

        {/* Main Navigation */}
        <ScrollArea className="flex-1 px-3 py-4 scrollbar-premium overflow-y-auto">
          <nav className="space-y-1.5">
            {navGroups.map((item, index) => {
              const isGroupActive = item.submenu
                ? item.submenu.some((sub) => path === sub.page) ||
                  (item.page && path === item.page)
                : path === item.page;

              const element = item.submenu ? (
                // Group with submenu
                <div className="space-y-1">
                  <Link
                    href={item.page || "#"}
                    onClick={(e) => {
                      toggleSubmenu(item.labelKey);
                      if (!item.page) {
                        e.preventDefault();
                      }
                    }}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 w-full text-left",
                      "relative group",
                      "text-muted-foreground hover:text-foreground hover:bg-muted/50",
                      isGroupActive &&
                        !openSubmenus[item.labelKey] &&
                        "text-primary bg-primary-subtle",
                      sidebarCollapsed && "justify-center px-2",
                    )}
                  >
                    {isGroupActive && !openSubmenus[item.labelKey] && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-primary rounded-r-full" />
                    )}
                    <item.icon
                      className={cn(
                        "h-5 w-5 flex-shrink-0 transition-all duration-200",
                        isGroupActive && "text-primary",
                        "group-hover:scale-105",
                      )}
                    />
                    {!sidebarCollapsed && (
                      <>
                        <span className="truncate">
                          {language === "en" ? item.labelKey : item.labelBn}
                        </span>
                        <span className="ml-auto flex-shrink-0">
                          {openSubmenus[item.labelKey] ? (
                            <ChevronDown className="h-4 w-4 text-muted-foreground group-hover:text-foreground" />
                          ) : (
                            <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground" />
                          )}
                        </span>
                      </>
                    )}
                  </Link>

                  {/* Submenu list */}
                  {!sidebarCollapsed && openSubmenus[item.labelKey] && (
                    <div className="mt-1 ml-4 pl-3 border-l border-sidebar-border space-y-1">
                      {item.submenu.map((subItem) => (
                        <Link
                          key={subItem.page}
                          href={subItem.page}
                          className={cn(
                            "flex items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium transition-all duration-200 w-full relative group",
                            "text-muted-foreground hover:text-foreground hover:bg-muted/30",
                            path === subItem.page &&
                              "text-primary bg-primary-subtle font-semibold",
                          )}
                        >
                          {path === subItem.page && (
                            <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-4 bg-primary rounded-r-full" />
                          )}
                          {subItem.icon && (
                            <subItem.icon
                              className={cn(
                                "h-4 w-4 flex-shrink-0 transition-all duration-200",
                                path === subItem.page && "text-primary",
                              )}
                            />
                          )}
                          <span className="truncate">
                            {language === "en"
                              ? subItem.labelKey
                              : subItem.labelBn}
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ) : item.disabled ? (
                // Disabled Direct Link
                <div
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium w-full select-none cursor-not-allowed opacity-50 text-muted-foreground",
                    sidebarCollapsed && "justify-center px-2",
                  )}
                >
                  <item.icon
                    className="h-5 w-5 flex-shrink-0"
                  />
                  {!sidebarCollapsed && (
                    <div className="flex items-center justify-between w-full min-w-0">
                      <span className="truncate">
                        {language === "en" ? item.labelKey : item.labelBn}
                      </span>
                      <span className="text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded bg-muted/60 text-muted-foreground ml-auto border border-border/40">
                        {language === "en" ? "Soon" : "শীঘ্রই"}
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                // Direct Link
                <Link
                  href={item.page || "/"}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 w-full",
                    "relative group",
                    "text-muted-foreground hover:text-foreground hover:bg-muted/50",
                    path === item.page && "text-primary bg-primary-subtle",
                    sidebarCollapsed && "justify-center px-2",
                  )}
                >
                  {path === item.page && (
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-primary rounded-r-full" />
                  )}
                  <item.icon
                    className={cn(
                      "h-5 w-5 flex-shrink-0 transition-all duration-200",
                      path === item.page && "text-primary",
                      "group-hover:scale-105",
                    )}
                  />
                  {!sidebarCollapsed && (
                    <span className="truncate">
                      {language === "en" ? item.labelKey : item.labelBn}
                    </span>
                  )}
                </Link>
              );

              return (
                <div
                  key={item.labelKey}
                  className="stagger-item"
                  style={{ animationDelay: `${index * 30}ms` }}
                >
                  {sidebarCollapsed ? (
                    <Tooltip delayDuration={0}>
                      <TooltipTrigger asChild>
                        <div className="w-full">{element}</div>
                      </TooltipTrigger>
                      <TooltipContent
                        side="right"
                        className="bg-popover border border-border text-popover-foreground"
                      >
                        <div className="flex flex-col gap-1">
                          <span className="font-semibold text-xs">
                            {language === "en" ? item.labelKey : item.labelBn}
                          </span>
                          {item.submenu && (
                            <div className="flex flex-col gap-0.5 pl-2 border-l border-border text-[11px] text-muted-foreground">
                              {item.submenu.map((sub) => (
                                <span key={sub.page}>
                                  •{" "}
                                  {language === "en"
                                    ? sub.labelKey
                                    : sub.labelBn}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </TooltipContent>
                    </Tooltip>
                  ) : (
                    element
                  )}
                </div>
              );
            })}
          </nav>
        </ScrollArea>

        {/* Bottom Go Premium Card */}
        <div className="p-3 border-t border-border-subtle">
          {sidebarCollapsed ? (
            <Tooltip delayDuration={0}>
              <TooltipTrigger asChild>
                <Link
                  href="/plans"
                  className={cn(
                    "flex items-center justify-center rounded-xl p-2.5 transition-all duration-200 w-full",
                    "bg-[#BD984B] text-primary hover:bg-[#BD984B]/90",
                  )}
                >
                  <Crown className="h-5 w-5 text-primary" />
                </Link>
              </TooltipTrigger>
              <TooltipContent
                side="right"
                className="bg-popover border border-border text-popover-foreground"
              >
                <span className="font-semibold text-xs">
                  {language === "en" ? "Go Premium" : "প্রিমিয়াম নিন"}
                </span>
              </TooltipContent>
            </Tooltip>
          ) : (
            <div className="rounded-sm bg-[#BD984B] border border-[#BD984B] p-3.5 space-y-2.5 shadow-xs">
              <div className="flex items-center gap-2">
                <Crown className="h-4 w-4 text-[#052B20] fill-primary/20 shrink-0" />
                <span className="text-xs font-bold text-[#052B20] mt-1">
                  {language === "en" ? "Go Premium" : "প্রিমিয়াম নিন"}
                </span>
              </div>
              <p className="text-[11px] text-[#052B20] leading-relaxed font-medium">
                {language === "en"
                  ? "Unlock more features and grow your business."
                  : "আরও ফিচার আনলক করুন এবং আপনার ব্যবসা বৃদ্ধি করুন।"}
              </p>
              <Link
                href="/plans"
                className="block w-full text-center rounded-sm bg-[#052B20] hover:bg-primary/90 text-primary-foreground text-xs font-semibold py-2 px-3 transition-colors shadow-xs"
              >
                {language === "en" ? "Upgrade Now" : "আপগ্রেড করুন"}
              </Link>
            </div>
          )}
        </div>
      </aside>
    </TooltipProvider>
  );
}
