// Hello Khata - Global 404 Not Found Page
// হ্যালো খাতা - গ্লোবাল ৪০৪ পৃষ্ঠা

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Home,
  ArrowLeft,
  Store,
  Compass,
  CreditCard,
  Boxes,
  Users,
  Search,
  BookOpen,
  Sparkles,
  HelpCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { useAppTranslation } from "@/hooks/useAppTranslation";
import { cn } from "@/lib/utils";

export default function GlobalNotFound() {
  const router = useRouter();
  const { language, changeLanguage } = useAppTranslation();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // By default shown in Bangla; if app language is English then show English
  const isEn = mounted && language === "en";

  const handleGoBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  };

  const quickLinks = [
    {
      title: "ড্যাশবোর্ড",
      titleEn: "Dashboard",
      desc: "সার্বিক ব্যবসার মূল চিত্র ও পরিসংখ্যান",
      href: "/",
      icon: Home,
      color: "text-emerald-600 dark:text-emerald-400",
      bgColor: "bg-emerald-500/10 dark:bg-emerald-500/15",
      borderColor: "border-emerald-500/20 dark:border-emerald-500/30",
    },
    {
      title: "এসএমই মুদি খাতা",
      titleEn: "SME Store POS",
      desc: "ছোট দোকান ও দ্রুত খুচরা বিক্রির মোবাইল অ্যাপ",
      href: "/store",
      icon: Store,
      color: "text-teal-600 dark:text-teal-400",
      bgColor: "bg-teal-500/10 dark:bg-teal-500/15",
      borderColor: "border-teal-500/20 dark:border-teal-500/30",
    },
    {
      title: "অর্থ ও লেনদেন",
      titleEn: "Finance & Accounts",
      desc: "পাওনা, দেনা, ক্যাশ ফ্লো ও আর্থিক খতিয়ান",
      href: "/finance/transactions",
      icon: CreditCard,
      color: "text-blue-600 dark:text-blue-400",
      bgColor: "bg-blue-500/10 dark:bg-blue-500/15",
      borderColor: "border-blue-500/20 dark:border-blue-500/30",
    },
    {
      title: "পণ্য ও ইনভেন্টরি",
      titleEn: "Inventory & Stock",
      desc: "স্টক হিসাব, নতুন পণ্য যোগ ও গুদাম ট্র্যাকিং",
      href: "/inventory/products",
      icon: Boxes,
      color: "text-amber-600 dark:text-amber-400",
      bgColor: "bg-amber-500/10 dark:bg-amber-500/15",
      borderColor: "border-amber-500/20 dark:border-amber-500/30",
    },
  ];

  return (
    <div className="min-h-screen w-full relative flex flex-col justify-between overflow-hidden bg-background text-foreground transition-colors duration-300">
      {/* Background Decorative Ambient Lights & Grid */}
      <div
        className="absolute inset-0 pointer-events-none -z-10 overflow-hidden"
        aria-hidden="true"
      >
        {/* Subtle Grid Dot Pattern */}
        <div className="absolute inset-0 bg-[radial-gradient(#94a3b8_1px,transparent_1px)] dark:bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:28px_28px] opacity-40 dark:opacity-30" />

        {/* Ambient Top Glow Orbs */}
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[720px] h-[480px] bg-gradient-to-b from-emerald-500/20 via-teal-500/15 to-transparent dark:from-emerald-500/15 dark:via-cyan-500/10 dark:to-transparent rounded-full blur-3xl opacity-75" />
        <div className="absolute top-1/3 -left-32 w-80 h-80 bg-blue-500/15 dark:bg-blue-600/10 rounded-full blur-3xl" />
        <div className="absolute bottom-10 -right-28 w-80 h-80 bg-teal-500/15 dark:bg-teal-500/10 rounded-full blur-3xl" />
      </div>

      {/* Top Header Bar */}
      <header className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 flex items-center justify-between gap-4 z-10">
        <Link
          href="/"
          className="flex items-center gap-2.5 group cursor-pointer select-none transition-transform active:scale-95"
          aria-label="HelloKhata হোমপেজে যান"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-lg shadow-emerald-500/25 group-hover:shadow-emerald-500/40 transition-shadow">
            <BookOpen className="w-5 h-5 stroke-[2.4]" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-base sm:text-lg tracking-tight text-foreground">
                HelloKhata
              </span>
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 dark:bg-emerald-500/20 px-1.5 py-0.5 rounded-md">
                ERP
              </span>
            </div>
            <span className="text-[11px] text-muted-foreground font-medium -mt-1">
              {isEn ? "Smart Business OS" : "হ্যালো খাতা স্মার্ট বিজনেস ওএস"}
            </span>
          </div>
        </Link>

        {/* Top Right Actions */}
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => changeLanguage(isEn ? "bn" : "en")}
            className="rounded-xl border-border/80 bg-card/60 backdrop-blur-md shadow-xs hover:bg-accent font-semibold text-xs px-2.5 h-9 cursor-pointer"
            aria-label="ভাষা পরিবর্তন করুন / Change Language"
          >
            {isEn ? "বাং" : "EN"}
          </Button>
          <ThemeToggle
            variant="outline"
            className="rounded-xl border-border/80 bg-card/60 backdrop-blur-md shadow-xs hover:bg-accent"
          />
          <Link href="/">
            <Button
              variant="outline"
              size="sm"
              className="rounded-xl border-border/80 bg-card/60 backdrop-blur-md hidden sm:inline-flex items-center gap-1.5 hover:bg-accent font-semibold text-xs"
            >
              <Home className="w-3.5 h-3.5" />
              {isEn ? "Dashboard" : "ড্যাশবোর্ড"}
            </Button>
          </Link>
        </div>
      </header>

      {/* Main 404 Hero Content */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 lg:px-8 py-8 sm:py-12 max-w-4xl mx-auto text-center z-10">
        {/* Status Pill Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/15 border border-emerald-500/25 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs sm:text-sm font-semibold mb-6 shadow-xs animate-in fade-in slide-in-from-top-4 duration-500">
          <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 animate-pulse" />
          <span>
            {isEn
              ? "Error 404 · Page Not Found"
              : "ত্রুটি ৪০৪ · পৃষ্ঠাটি খুঁজে পাওয়া যায়নি"}
          </span>
        </div>

        {/* 404 Big Gradient Number */}
        <div className="relative select-none my-2 sm:my-3">
          <h1 className="text-8xl sm:text-9xl md:text-[13rem] font-black tracking-tighter leading-none bg-gradient-to-b from-foreground via-foreground/80 to-foreground/30 dark:from-white dark:via-zinc-200 dark:to-zinc-600 bg-clip-text text-transparent drop-shadow-sm">
            404
          </h1>
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <span className="text-8xl sm:text-9xl md:text-[13rem] font-black tracking-tighter leading-none bg-gradient-to-r from-emerald-500/20 via-teal-500/20 to-cyan-500/20 bg-clip-text text-transparent blur-sm">
              404
            </span>
          </div>
        </div>

        {/* Primary Message */}
        <div className="mx-auto space-y-3">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-foreground tracking-tight">
            {isEn
              ? "Oops! Page Not Found"
              : "দুঃখিত! এই পৃষ্ঠাটির সন্ধান মিলছে না"}
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            {isEn
              ? "The page you are looking for might have been removed, had its name changed, or is temporarily unavailable. Please verify the URL or return to the main dashboard."
              : "আপনি যে পৃষ্ঠাটি খুঁজছেন তা হয়তো সরানো হয়েছে, নাম পরিবর্তন করা হয়েছে অথবা ভুল লিঙ্ক ব্যবহার করা হয়েছে। অনুগ্রহ করে ইউআরএলটি পরীক্ষা করুন অথবা নিচের বোতাম ব্যবহার করে মূল পৃষ্ঠায় ফিরে যান।"}
          </p>
          <p className="text-xs text-muted-foreground/80 italic font-mono">
            {isEn
              ? "Page Not Found: The requested URL is not available on this workspace."
              : "Page Not Found: The requested URL is not available on this workspace."}
          </p>
        </div>

        {/* Primary Action Buttons */}
        <div className="flex items-center justify-center gap-3 sm:gap-4 mt-8 w-full max-w-md">
          <Button
            type="button"
            onClick={handleGoBack}
            variant="outline"
            className="flex-1 min-w-[140px] h-11 rounded-xl border-border bg-card hover:bg-accent font-semibold text-xs sm:text-sm shadow-xs cursor-pointer gap-2 transition-transform active:scale-95"
          >
            <ArrowLeft className="w-4 h-4" />
            {isEn ? "Go Back" : "পূর্ববর্তী পৃষ্ঠা"}
          </Button>

          <Link href="/" className="flex-1 min-w-[140px]">
            <Button
              type="button"
              className="w-full h-11 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs sm:text-sm shadow-lg shadow-primary/25 cursor-pointer gap-2 transition-transform active:scale-95"
            >
              <Home className="w-4 h-4" />
              {isEn ? "Main Dashboard" : "মূল ড্যাশবোর্ড"}
            </Button>
          </Link>
        </div>

        {/* Quick Suggestions Section */}
        {/* <section
          className="w-full mt-12 sm:mt-16 pt-8 sm:pt-10 border-t border-border/60"
          aria-label="জনপ্রিয় ও দরকারি পৃষ্ঠাগুলো"
        >
          <div className="flex items-center justify-center gap-2 mb-6">
            <Compass className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-muted-foreground">
              প্রয়োজনীয় মডিউলগুলো সরাসরি ব্রাউজ করুন
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 text-left">
            {quickLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group relative p-4 rounded-2xl bg-card/70 hover:bg-card border border-border/80 hover:border-emerald-500/40 dark:hover:border-emerald-500/50 shadow-xs hover:shadow-md transition-all duration-200 backdrop-blur-md flex flex-col gap-2.5 cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <div
                      className={cn(
                        "w-9 h-9 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105",
                        item.bgColor,
                        item.color,
                      )}
                    >
                      <Icon className="w-4 h-4 stroke-[2.2]" />
                    </div>
                    <span className="text-[10px] text-muted-foreground font-mono opacity-60 group-hover:opacity-100 transition-opacity">
                      {item.titleEn}
                    </span>
                  </div>

                  <div>
                    <h4 className="font-bold text-sm text-foreground group-hover:text-primary transition-colors flex items-center gap-1">
                      {item.title}
                    </h4>
                    <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5 leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section> */}
      </main>

      {/* Footer Support Info */}
      <footer className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 border-t border-border/40 text-center text-xs text-muted-foreground flex flex-col sm:flex-row items-center justify-between gap-2 z-10">
        <p className="flex items-center gap-1.5 justify-center">
          <span>
            &copy; {new Date().getFullYear()} HelloKhata ERP.{" "}
            {isEn ? "All rights reserved." : "সর্বস্বত্ব সংরক্ষিত।"}
          </span>
        </p>
        <p className="flex items-center gap-1 justify-center text-muted-foreground/80">
          <HelpCircle className="w-3.5 h-3.5" />
          <span>
            {isEn
              ? "Need assistance? Contact your administrator or support center"
              : "সহায়তার জন্য অ্যাডমিন বা সাপোর্ট সেন্টারে যোগাযোগ করুন"}
          </span>
        </p>
      </footer>
    </div>
  );
}
