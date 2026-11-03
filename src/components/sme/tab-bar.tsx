"use client";
import { useSmeStore } from "./store";
import { usePathname } from "next/navigation";
import { SmeView } from "./types";
import { Home, ShoppingCart, Mic, BookOpen, LayoutGrid } from "lucide-react";
import { cn } from "@/lib/utils";
import { bn } from "./utils";

export function SmeTabBar() {
  const { currentView, setView, cart } = useSmeStore();
  const pathname = usePathname();

  // Hide tab bar when inside Hello Khata voice assistant view
  if (pathname === "/store/ai" || currentView === "ai") {
    return null;
  }

  const getActiveTab = (): "home" | "sell" | "khata" | "more" => {
    if (pathname) {
      if (pathname === "/store/sell" || pathname.startsWith("/store/sell/"))
        return "sell";
      if (
        pathname.startsWith("/store/khata") ||
        pathname.startsWith("/store/party")
      )
        return "khata";
      if (
        pathname.startsWith("/store/more") ||
        pathname.startsWith("/store/products") ||
        pathname.startsWith("/store/purchase") ||
        pathname.startsWith("/store/dayclose") ||
        pathname.startsWith("/store/reports") ||
        pathname.startsWith("/store/fixit") ||
        pathname.startsWith("/store/settings") ||
        pathname.startsWith("/store/history") ||
        pathname.startsWith("/store/sms")
      ) {
        return "more";
      }
    }
    if (currentView === "sell") return "sell";
    if (currentView === "khata" || currentView === "party") return "khata";
    if (
      [
        "more",
        "products",
        "purchase",
        "dayclose",
        "reports",
        "fixit",
        "settings",
        "history",
        "sms",
        "smslog",
      ].includes(currentView)
    ) {
      return "more";
    }
    return "home";
  };

  const activeTab = getActiveTab();
  const cartCount = cart.length;

  return (
    <nav
      className="fixed left-1/2 -translate-x-1/2 bottom-0 w-full max-w-[480px] bg-card/95 backdrop-blur-md border-t border-border flex justify-around items-center px-1.5 py-1.5 pb-[calc(6px+env(safe-area-inset-bottom,0px))] z-30 shadow-[0_-4px_16px_rgba(0,0,0,0.08)] select-none"
      aria-label="প্রধান মেনু"
    >
      {/* Home Tab */}
      <button
        type="button"
        onClick={() => setView("home")}
        className={cn(
          "flex flex-col items-center justify-center gap-1 flex-1 min-h-[50px] text-xs transition-all cursor-pointer",
          activeTab === "home"
            ? "text-primary font-bold"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        <span
          className={cn(
            "w-12 h-7 flex items-center justify-center rounded-full transition-all",
            activeTab === "home" && "bg-primary/15",
          )}
        >
          <Home
            className={cn("w-5 h-5", activeTab === "home" && "stroke-[2.4]")}
          />
        </span>
        <span className="text-[11px]">হোম</span>
      </button>

      {/* Sell Tab with Cart Badge */}
      <button
        type="button"
        onClick={() => setView("sell")}
        className={cn(
          "relative flex flex-col items-center justify-center gap-1 flex-1 min-h-[50px] text-xs transition-all cursor-pointer",
          activeTab === "sell"
            ? "text-primary font-bold"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        <span
          className={cn(
            "relative w-12 h-7 flex items-center justify-center rounded-full transition-all",
            activeTab === "sell" && "bg-primary/15",
          )}
        >
          <ShoppingCart
            className={cn("w-5 h-5", activeTab === "sell" && "stroke-[2.4]")}
          />
          {cartCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white font-bold text-[10px] flex items-center justify-center shadow-xs">
              {bn(cartCount)}
            </span>
          )}
        </span>
        <span className="text-[11px]">বিক্রি</span>
      </button>

      {/* Center AI Mic Button */}
      <button
        type="button"
        onClick={() => setView("ai")}
        className="flex flex-col items-center justify-center -mt-5 cursor-pointer group"
        aria-label="হ্যালো খাতাকে বলুন"
      >
        <div className="w-[54px] h-[54px] rounded-2xl bg-primary text-primary-foreground border-4 border-background flex items-center justify-center shadow-lg shadow-primary/30 group-hover:scale-105 active:scale-95 transition-all">
          <Mic className="w-6 h-6 stroke-[2.3]" />
        </div>
        <span className="text-[11px] font-bold text-foreground mt-0.5">
          বলুন
        </span>
      </button>

      {/* Khata Tab */}
      <button
        type="button"
        onClick={() => setView("khata")}
        className={cn(
          "flex flex-col items-center justify-center gap-1 flex-1 min-h-[50px] text-xs transition-all cursor-pointer",
          activeTab === "khata"
            ? "text-primary font-bold"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        <span
          className={cn(
            "w-12 h-7 flex items-center justify-center rounded-full transition-all",
            activeTab === "khata" && "bg-primary/15",
          )}
        >
          <BookOpen
            className={cn("w-5 h-5", activeTab === "khata" && "stroke-[2.4]")}
          />
        </span>
        <span className="text-[11px]">খাতা</span>
      </button>

      {/* More Tab */}
      <button
        type="button"
        onClick={() => setView("more")}
        className={cn(
          "flex flex-col items-center justify-center gap-1 flex-1 min-h-[50px] text-xs transition-all cursor-pointer",
          activeTab === "more"
            ? "text-primary font-bold"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        <span
          className={cn(
            "w-12 h-7 flex items-center justify-center rounded-full transition-all",
            activeTab === "more" && "bg-primary/15",
          )}
        >
          <LayoutGrid
            className={cn("w-5 h-5", activeTab === "more" && "stroke-[2.4]")}
          />
        </span>
        <span className="text-[11px]">আরো</span>
      </button>
    </nav>
  );
}
