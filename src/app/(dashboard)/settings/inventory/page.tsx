"use client";

import React, { useState, useMemo } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Button,
  Input,
  Badge,
} from "@/components/ui/premium";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useAppTranslation } from "@/hooks/useAppTranslation";
import { useGetItemsCategories } from "@/hooks/api/useItemCategories";
import { useGetUnits } from "@/hooks/api/useUnits";
import {
  AddCategoryModal,
  AddUnitModal,
  AddBrandModal,
  BrandItem,
} from "@/components/inventory";
import {
  Layers,
  Scale,
  Tag,
  Plus,
  Search,
  Loader2,
  Building2,
  ArrowRight,
  Pencil,
  Trash2,
  Sparkles,
  Inbox,
  X,
} from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

const INITIAL_BRANDS: BrandItem[] = [
  {
    id: "1",
    name: "Pran",
    nameBn: "প্রাণ",
    category: "Food & Beverage",
    country: "Bangladesh",
  },
  {
    id: "2",
    name: "Square",
    nameBn: "স্কয়ার",
    category: "Consumer & Healthcare",
    country: "Bangladesh",
  },
  {
    id: "3",
    name: "ACI",
    nameBn: "এসিআই",
    category: "Consumer Goods",
    country: "Bangladesh",
  },
  {
    id: "4",
    name: "Unilever",
    nameBn: "ইউনিলিভার",
    category: "Personal Care & Home",
    country: "International",
  },
  {
    id: "5",
    name: "Nestle",
    nameBn: "নেসলে",
    category: "Nutrition & Dairy",
    country: "International",
  },
  {
    id: "6",
    name: "Radhuni",
    nameBn: "রাঁধুনী",
    category: "Spices & Culinary",
    country: "Bangladesh",
  },
  {
    id: "7",
    name: "Teer",
    nameBn: "তীর",
    category: "Edible Oil & Flour",
    country: "Bangladesh",
  },
  {
    id: "8",
    name: "Fresh",
    nameBn: "ফ্রেশ",
    category: "Packaged Foods & Water",
    country: "Bangladesh",
  },
  {
    id: "9",
    name: "Bashundhara",
    nameBn: "বসুন্ধরা",
    category: "Paper & Commodities",
    country: "Bangladesh",
  },
  {
    id: "10",
    name: "Olympic",
    nameBn: "অলিম্পিক",
    category: "Biscuits & Confectionery",
    country: "Bangladesh",
  },
  {
    id: "11",
    name: "Akij",
    nameBn: "আকিজ",
    category: "Food & Beverages",
    country: "Bangladesh",
  },
  {
    id: "12",
    name: "Aarong",
    nameBn: "আড়ং",
    category: "Dairy & Lifestyle",
    country: "Bangladesh",
  },
];

export default function InventorySettings() {
  const { isBangla } = useAppTranslation();

  // Active Tab
  const [activeTab, setActiveTab] = useState<"categories" | "units" | "brands">(
    "categories",
  );

  // Search queries
  const [categorySearch, setCategorySearch] = useState("");
  const [unitSearch, setUnitSearch] = useState("");
  const [brandSearch, setBrandSearch] = useState("");

  // Modal open states
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isUnitModalOpen, setIsUnitModalOpen] = useState(false);
  const [isBrandModalOpen, setIsBrandModalOpen] = useState(false);
  const [editingBrand, setEditingBrand] = useState<BrandItem | null>(null);

  // ----------------------------------------------------
  // 1. CATEGORIES (Real API)
  // ----------------------------------------------------
  const { data: rawCategories, isLoading: isLoadingCategories } =
    useGetItemsCategories();

  const categoriesList = useMemo(() => {
    if (!rawCategories) return [];
    if (Array.isArray(rawCategories)) return rawCategories;
    if (Array.isArray((rawCategories as any).categories))
      return (rawCategories as any).categories;
    if (Array.isArray((rawCategories as any).data))
      return (rawCategories as any).data;
    return [];
  }, [rawCategories]);

  const filteredCategories = useMemo(() => {
    if (!categorySearch.trim()) return categoriesList;
    const q = categorySearch.toLowerCase();
    return categoriesList.filter(
      (cat: any) =>
        cat.name?.toLowerCase().includes(q) ||
        cat.nameBn?.toLowerCase().includes(q) ||
        cat.description?.toLowerCase().includes(q),
    );
  }, [categoriesList, categorySearch]);

  // ----------------------------------------------------
  // 2. UNITS (Real API)
  // ----------------------------------------------------
  const { data: rawUnits, isLoading: isLoadingUnits } = useGetUnits();

  const unitsList = useMemo(() => {
    if (!rawUnits) return [];
    if (Array.isArray(rawUnits)) return rawUnits;
    if (Array.isArray((rawUnits as any).units)) return (rawUnits as any).units;
    if (Array.isArray((rawUnits as any).data)) return (rawUnits as any).data;
    return [];
  }, [rawUnits]);

  const filteredUnits = useMemo(() => {
    if (!unitSearch.trim()) return unitsList;
    const q = unitSearch.toLowerCase();
    return unitsList.filter(
      (u: any) =>
        u.name?.toLowerCase().includes(q) ||
        u.nameBn?.toLowerCase().includes(q) ||
        u.symbol?.toLowerCase().includes(q) ||
        u.id?.toString().toLowerCase().includes(q),
    );
  }, [unitsList, unitSearch]);

  // ----------------------------------------------------
  // 3. BRANDS (Static Data with Local State Management)
  // ----------------------------------------------------
  const [brands, setBrands] = useState<BrandItem[]>(INITIAL_BRANDS);

  const filteredBrands = useMemo(() => {
    if (!brandSearch.trim()) return brands;
    const q = brandSearch.toLowerCase();
    return brands.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.nameBn?.toLowerCase().includes(q) ||
        b.category?.toLowerCase().includes(q) ||
        b.country?.toLowerCase().includes(q),
    );
  }, [brands, brandSearch]);

  const handleOpenBrandModal = (brand?: BrandItem) => {
    setEditingBrand(brand || null);
    setIsBrandModalOpen(true);
  };

  const handleBrandSuccess = (brandPayload: BrandItem) => {
    if (editingBrand) {
      setBrands((prev) =>
        prev.map((b) => (b.id === editingBrand.id ? brandPayload : b)),
      );
      toast.success(
        isBangla ? "ব্র্যান্ড আপডেট হয়েছে" : "Brand updated successfully",
      );
    } else {
      setBrands((prev) => [brandPayload, ...prev]);
      toast.success(
        isBangla ? "ব্র্যান্ড যুক্ত হয়েছে" : "Brand added successfully",
      );
    }
  };

  const handleDeleteBrand = (id: string, name: string) => {
    setBrands((prev) => prev.filter((b) => b.id !== id));
    toast.success(
      isBangla
        ? `"${name}" ব্র্যান্ডটি মুছে ফেলা হয়েছে`
        : `Brand "${name}" removed`,
    );
  };

  return (
    <div className="space-y-6">
      {/* Main Tabs Card */}
      <Card className="border border-border/60 shadow-sm rounded-2xl bg-card overflow-hidden">
        <CardHeader className="p-6 border-b border-border/40 pb-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle className="text-lg font-bold text-foreground">
                {isBangla ? "ইনভেন্টরি সেটিংস" : "Inventory Settings"}
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground mt-1">
                {isBangla
                  ? "আপনার পণ্যের ক্যাটাগরি, পরিমাপের একক ও ব্র্যান্ড পরিচালনা করুন"
                  : "Manage product categories, measurement units, and product brands"}
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-6 space-y-6">
          <Tabs
            value={activeTab}
            onValueChange={(val) =>
              setActiveTab(val as "categories" | "units" | "brands")
            }
            className="w-full space-y-6"
          >
            {/* Tab Triggers */}
            <TabsList className="bg-muted/60 p-1 rounded-xl h-auto flex flex-wrap sm:inline-flex gap-1 border border-border/40">
              <TabsTrigger
                value="categories"
                className="rounded-lg px-4 py-2 text-xs font-medium gap-2 data-[state=active]:bg-card data-[state=active]:shadow-xs transition-all"
              >
                <Layers className="h-4 w-4" />
                {isBangla ? "ক্যাটাগরি" : "Categories"}
                <Badge
                  variant="secondary"
                  size="sm"
                  className="ml-1 text-[11px] px-1.5 py-0 h-5"
                >
                  {categoriesList.length}
                </Badge>
              </TabsTrigger>

              <TabsTrigger
                value="units"
                className="rounded-lg px-4 py-2 text-xs font-medium gap-2 data-[state=active]:bg-card data-[state=active]:shadow-xs transition-all"
              >
                <Scale className="h-4 w-4" />
                {isBangla ? "পরিমাপ একক" : "Units"}
                <Badge
                  variant="secondary"
                  size="sm"
                  className="ml-1 text-[11px] px-1.5 py-0 h-5"
                >
                  {unitsList.length}
                </Badge>
              </TabsTrigger>

              <TabsTrigger
                value="brands"
                className="rounded-lg px-4 py-2 text-xs font-medium gap-2 data-[state=active]:bg-card data-[state=active]:shadow-xs transition-all"
              >
                <Tag className="h-4 w-4" />
                {isBangla ? "ব্র্যান্ড" : "Brands"}
                <Badge
                  variant="secondary"
                  size="sm"
                  className="ml-1 text-[11px] px-1.5 py-0 h-5"
                >
                  {brands.length}
                </Badge>
              </TabsTrigger>
            </TabsList>

            {/* ========================================================= */}
            {/* 1. CATEGORIES TAB CONTENT */}
            {/* ========================================================= */}
            <TabsContent
              value="categories"
              className="space-y-4 focus-visible:outline-none"
            >
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="relative flex-1 min-w-0 w-full">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/70 pointer-events-none z-10" />
                  <Input
                    type="text"
                    placeholder={
                      isBangla ? "ক্যাটাগরি খুঁজুন..." : "Search categories..."
                    }
                    value={categorySearch}
                    onChange={(e) => setCategorySearch(e.target.value)}
                    className="pl-10 pr-9 h-10 text-xs sm:text-sm rounded-xl w-full"
                  />
                  {categorySearch && (
                    <button
                      type="button"
                      onClick={() => setCategorySearch("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5 cursor-pointer z-10"
                      title={isBangla ? "মুছুন" : "Clear"}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <Button
                  onClick={() => setIsCategoryModalOpen(true)}
                  size="sm"
                  className="rounded-xl h-10 gap-1.5 text-xs shadow-xs shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  {isBangla ? "নতুন ক্যাটাগরি" : "Add Category"}
                </Button>
              </div>

              {isLoadingCategories ? (
                <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                  <Loader2 className="h-6 w-6 animate-spin mb-2 text-primary" />
                  <p className="text-xs">
                    {isBangla ? "লোড হচ্ছে..." : "Loading categories..."}
                  </p>
                </div>
              ) : filteredCategories.length === 0 ? (
                <div className="w-full flex flex-col items-center justify-center py-16 text-center border border-dashed border-border/80 rounded-2xl bg-muted/10 p-6">
                  <div className="h-12 w-12 rounded-2xl bg-muted/60 flex items-center justify-center text-muted-foreground mb-3">
                    <Inbox className="h-6 w-6" />
                  </div>
                  <h3 className="text-sm sm:text-base font-semibold text-foreground w-full text-center">
                    {categorySearch
                      ? isBangla
                        ? "কোন ক্যাটাগরি পাওয়া যায়নি"
                        : "No categories matched"
                      : isBangla
                        ? "এখনো কোন ক্যাটাগরি নেই"
                        : "No categories created yet"}
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground w-full mt-1 mb-4 leading-relaxed text-center">
                    {categorySearch
                      ? isBangla
                        ? `"${categorySearch}" এর সাথে মিলে এমন কোন ক্যাটাগরি পাওয়া যায়নি।`
                        : `No categories found matching "${categorySearch}".`
                      : isBangla
                        ? "নতুন ক্যাটাগরি তৈরি করে পণ্য শ্রেণীবদ্ধ করুন।"
                        : "Create categories to easily group and filter your products."}
                  </p>
                  {categorySearch ? (
                    <Button
                      variant="outline"
                      onClick={() => setCategorySearch("")}
                      size="sm"
                      className="rounded-xl text-xs gap-1.5"
                    >
                      {isBangla ? "সার্চ মুছুন" : "Clear Search"}
                    </Button>
                  ) : (
                    <Button
                      onClick={() => setIsCategoryModalOpen(true)}
                      size="sm"
                      className="rounded-xl text-xs gap-1.5"
                    >
                      <Plus className="h-4 w-4" />
                      {isBangla ? "ক্যাটাগরি যুক্ত করুন" : "Create Category"}
                    </Button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
                  {filteredCategories.map((cat: any) => (
                    <div
                      key={cat.id || cat.name}
                      className="rounded-xl border border-border/60 bg-card p-4 hover:border-primary/40 hover:shadow-xs transition-all flex flex-col justify-between gap-3 group"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                            <Layers className="h-4 w-4" />
                          </div>
                          {cat.nameBn && (
                            <Badge
                              variant="secondary"
                              size="sm"
                              className="text-[11px] font-medium"
                            >
                              {cat.nameBn}
                            </Badge>
                          )}
                        </div>
                        <h4 className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                          {cat.name}
                        </h4>
                        {cat.description && (
                          <p className="text-xs text-muted-foreground line-clamp-2">
                            {cat.description}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* ========================================================= */}
            {/* 2. UNITS TAB CONTENT */}
            {/* ========================================================= */}
            <TabsContent
              value="units"
              className="space-y-4 focus-visible:outline-none"
            >
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="relative flex-1 min-w-0 w-full">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/70 pointer-events-none z-10" />
                  <Input
                    type="text"
                    placeholder={
                      isBangla ? "পরিমাপ একক খুঁজুন..." : "Search units..."
                    }
                    value={unitSearch}
                    onChange={(e) => setUnitSearch(e.target.value)}
                    className="pl-10 pr-9 h-10 text-xs sm:text-sm rounded-xl w-full"
                  />
                  {unitSearch && (
                    <button
                      type="button"
                      onClick={() => setUnitSearch("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5 cursor-pointer z-10"
                      title={isBangla ? "মুছুন" : "Clear"}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <Button
                  onClick={() => setIsUnitModalOpen(true)}
                  size="sm"
                  className="rounded-xl h-10 gap-1.5 text-xs shadow-xs shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  {isBangla ? "নতুন একক" : "Add Unit"}
                </Button>
              </div>

              {isLoadingUnits ? (
                <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                  <Loader2 className="h-6 w-6 animate-spin mb-2 text-primary" />
                  <p className="text-xs">
                    {isBangla ? "লোড হচ্ছে..." : "Loading units..."}
                  </p>
                </div>
              ) : filteredUnits.length === 0 ? (
                <div className="w-full flex flex-col items-center justify-center py-16 text-center border border-dashed border-border/80 rounded-2xl bg-muted/10 p-6">
                  <div className="h-12 w-12 rounded-2xl bg-muted/60 flex items-center justify-center text-muted-foreground mb-3">
                    <Scale className="h-6 w-6" />
                  </div>
                  <h3 className="text-sm sm:text-base font-semibold text-foreground w-full text-center">
                    {unitSearch
                      ? isBangla
                        ? "কোন একক পাওয়া যায়নি"
                        : "No units matched"
                      : isBangla
                        ? "কোন পরিমাপ একক তৈরি হয়নি"
                        : "No units created yet"}
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground w-full mt-1 mb-4 leading-relaxed text-center">
                    {unitSearch
                      ? isBangla
                        ? `"${unitSearch}" এর সাথে মিলে এমন কোন পরিমাপ একক পাওয়া যায়নি।`
                        : `No measurement units found matching "${unitSearch}".`
                      : isBangla
                        ? "পণ্য বিক্রয় ও ওজনের জন্য একক (যেমন: কেজি, পিস, লিটার) যোগ করুন।"
                        : "Add standard units of measure (e.g. kg, pcs, litre, box) for products."}
                  </p>
                  {unitSearch ? (
                    <Button
                      variant="outline"
                      onClick={() => setUnitSearch("")}
                      size="sm"
                      className="rounded-xl text-xs gap-1.5"
                    >
                      {isBangla ? "সার্চ মুছুন" : "Clear Search"}
                    </Button>
                  ) : (
                    <Button
                      onClick={() => setIsUnitModalOpen(true)}
                      size="sm"
                      className="rounded-xl text-xs gap-1.5"
                    >
                      <Plus className="h-4 w-4" />
                      {isBangla ? "একক যুক্ত করুন" : "Create Unit"}
                    </Button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                  {filteredUnits.map((u: any) => (
                    <div
                      key={u.id || u.name}
                      className="rounded-xl border border-border/60 bg-card p-3.5 hover:border-primary/40 hover:shadow-xs transition-all flex items-center justify-between gap-2 group"
                    >
                      <div className="flex items-center gap-2.5 overflow-hidden">
                        <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                          <Scale className="h-4 w-4" />
                        </div>
                        <div className="truncate">
                          <p className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                            {u.name}
                          </p>
                          {u.nameBn && (
                            <p className="text-[11px] text-muted-foreground truncate">
                              {u.nameBn}
                            </p>
                          )}
                        </div>
                      </div>
                      <Badge
                        variant="outline"
                        size="sm"
                        className="text-[10px] shrink-0 font-medium font-mono"
                      >
                        {u.symbol || "Unit"}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* ========================================================= */}
            {/* 3. BRANDS TAB CONTENT */}
            {/* ========================================================= */}
            <TabsContent
              value="brands"
              className="space-y-4 focus-visible:outline-none"
            >
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="relative flex-1 min-w-0 w-full">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/70 pointer-events-none z-10" />
                  <Input
                    type="text"
                    placeholder={
                      isBangla ? "ব্র্যান্ড খুঁজুন..." : "Search brands..."
                    }
                    value={brandSearch}
                    onChange={(e) => setBrandSearch(e.target.value)}
                    className="pl-10 pr-9 h-10 text-xs sm:text-sm rounded-xl w-full"
                  />
                  {brandSearch && (
                    <button
                      type="button"
                      onClick={() => setBrandSearch("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5 cursor-pointer z-10"
                      title={isBangla ? "মুছুন" : "Clear"}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <Button
                  onClick={() => handleOpenBrandModal()}
                  size="sm"
                  className="rounded-xl h-10 gap-1.5 text-xs shadow-xs shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  {isBangla ? "নতুন ব্র্যান্ড" : "Add Brand"}
                </Button>
              </div>

              {filteredBrands.length === 0 ? (
                <div className="w-full flex flex-col items-center justify-center py-16 text-center border border-dashed border-border/80 rounded-2xl bg-muted/10 p-6">
                  <div className="h-12 w-12 rounded-2xl bg-muted/60 flex items-center justify-center text-muted-foreground mb-3">
                    <Tag className="h-6 w-6" />
                  </div>
                  <h3 className="text-sm sm:text-base font-semibold text-foreground w-full text-center">
                    {brandSearch
                      ? isBangla
                        ? "কোন ব্র্যান্ড পাওয়া যায়নি"
                        : "No brands matched"
                      : isBangla
                        ? "কোন ব্র্যান্ড নেই"
                        : "No brands available"}
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground w-full mt-1 mb-4 leading-relaxed text-center">
                    {brandSearch
                      ? isBangla
                        ? `"${brandSearch}" এর সাথে মিলে এমন কোন ব্র্যান্ড পাওয়া যায়নি।`
                        : `No brands found matching "${brandSearch}".`
                      : isBangla
                        ? "আপনার পণ্যের বিভিন্ন ব্র্যান্ড তৈরি ও পরিচালনা করুন।"
                        : "Create and organize manufacturer brands for your inventory."}
                  </p>
                  {brandSearch ? (
                    <Button
                      variant="outline"
                      onClick={() => setBrandSearch("")}
                      size="sm"
                      className="rounded-xl text-xs gap-1.5"
                    >
                      {isBangla ? "সার্চ মুছুন" : "Clear Search"}
                    </Button>
                  ) : (
                    <Button
                      onClick={() => handleOpenBrandModal()}
                      size="sm"
                      className="rounded-xl text-xs gap-1.5"
                    >
                      <Plus className="h-4 w-4" />
                      {isBangla ? "ব্র্যান্ড যুক্ত করুন" : "Add Brand"}
                    </Button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
                  {filteredBrands.map((brand) => (
                    <div
                      key={brand.id}
                      className="rounded-xl border border-border/60 bg-card p-4 hover:border-primary/40 hover:shadow-xs transition-all flex flex-col justify-between gap-3 group"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                            <Sparkles className="h-4 w-4" />
                          </div>
                          <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                            <button
                              type="button"
                              onClick={() => handleOpenBrandModal(brand)}
                              className="p-1 hover:bg-muted rounded-md text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
                              title={isBangla ? "এডিট করুন" : "Edit"}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleDeleteBrand(brand.id, brand.name)
                              }
                              className="p-1 hover:bg-destructive/10 rounded-md text-muted-foreground hover:text-destructive cursor-pointer transition-colors"
                              title={isBangla ? "মুছে ফেলুন" : "Delete"}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex items-baseline gap-2 flex-wrap">
                          <h4 className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                            {brand.name}
                          </h4>
                          {brand.nameBn && (
                            <span className="text-xs text-muted-foreground">
                              ({brand.nameBn})
                            </span>
                          )}
                        </div>

                        {brand.category && (
                          <p className="text-xs text-muted-foreground">
                            {brand.category}
                          </p>
                        )}
                      </div>

                      {brand.country && (
                        <div className="pt-2 border-t border-border/30 flex items-center justify-between text-[11px] text-muted-foreground">
                          <span>{brand.country}</span>
                          <Badge
                            variant="secondary"
                            size="sm"
                            className="text-[10px] px-1.5 py-0 h-4 font-normal"
                          >
                            Brand
                          </Badge>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* REUSABLE MODALS */}
      <AddCategoryModal
        open={isCategoryModalOpen}
        onOpenChange={setIsCategoryModalOpen}
      />

      <AddUnitModal open={isUnitModalOpen} onOpenChange={setIsUnitModalOpen} />

      <AddBrandModal
        open={isBrandModalOpen}
        onOpenChange={setIsBrandModalOpen}
        initialData={editingBrand}
        onSuccess={handleBrandSuccess}
      />
    </div>
  );
}
