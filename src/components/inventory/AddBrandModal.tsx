"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button, Input } from "@/components/ui/premium";
import { Label } from "@/components/ui/label";
import { useAppTranslation } from "@/hooks/useAppTranslation";
import { toast } from "sonner";

export interface BrandItem {
  id: string;
  name: string;
  nameBn?: string;
  category?: string;
  country?: string;
}

export interface AddBrandModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: BrandItem | null;
  onSuccess?: (brand: BrandItem) => void;
}

export function AddBrandModal({
  open,
  onOpenChange,
  initialData,
  onSuccess,
}: AddBrandModalProps) {
  const { isBangla } = useAppTranslation();

  const [name, setName] = useState("");
  const [nameBn, setNameBn] = useState("");
  const [category, setCategory] = useState("");
  const [country, setCountry] = useState("");

  useEffect(() => {
    if (initialData) {
      setName(initialData.name || "");
      setNameBn(initialData.nameBn || "");
      setCategory(initialData.category || "");
      setCountry(initialData.country || "");
    } else {
      setName("");
      setNameBn("");
      setCategory("");
      setCountry("");
    }
  }, [initialData, open]);

  const handleReset = () => {
    setName("");
    setNameBn("");
    setCategory("");
    setCountry("");
  };

  const handleClose = () => {
    handleReset();
    onOpenChange(false);
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!name.trim()) {
      toast.error(isBangla ? "ব্র্যান্ডের নাম আবশ্যক" : "Brand name is required");
      return;
    }

    const brandPayload: BrandItem = {
      id: initialData?.id || String(Date.now()),
      name: name.trim(),
      nameBn: nameBn.trim() || undefined,
      category: category.trim() || undefined,
      country: country.trim() || "Bangladesh",
    };

    onSuccess?.(brandPayload);
    handleClose();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md z-[70] rounded-2xl">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className="text-base font-semibold">
              {initialData
                ? isBangla
                  ? "ব্র্যান্ড সম্পাদনা করুন"
                  : "Edit Brand"
                : isBangla
                ? "নতুন ব্র্যান্ড যোগ করুন"
                : "Add New Brand"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-3">
            <div className="space-y-1.5">
              <Label htmlFor="brand-name" className="text-xs font-medium">
                {isBangla ? "ব্র্যান্ডের নাম (ইংরেজি)" : "Brand Name (EN)"} <span className="text-primary">*</span>
              </Label>
              <Input
                id="brand-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={isBangla ? "যেমন: Pran" : "e.g. Pran"}
                className="h-10 text-xs rounded-xl"
                autoFocus
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="brand-name-bn" className="text-xs font-medium">
                {isBangla ? "ব্র্যান্ডের নাম (বাংলা)" : "Brand Name (BN)"}
              </Label>
              <Input
                id="brand-name-bn"
                value={nameBn}
                onChange={(e) => setNameBn(e.target.value)}
                placeholder={isBangla ? "যেমন: প্রাণ" : "e.g. প্রাণ"}
                className="h-10 text-xs rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="brand-category" className="text-xs font-medium">
                {isBangla ? "ক্যাটাগরি / ধরন" : "Category / Type"}
              </Label>
              <Input
                id="brand-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder={isBangla ? "যেমন: Food & Beverage" : "e.g. Food & Beverage"}
                className="h-10 text-xs rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="brand-country" className="text-xs font-medium">
                {isBangla ? "দেশ / উৎস" : "Origin / Country"}
              </Label>
              <Input
                id="brand-country"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder={isBangla ? "যেমন: Bangladesh" : "e.g. Bangladesh"}
                className="h-10 text-xs rounded-xl"
              />
            </div>
          </div>

          <DialogFooter className="pt-2 gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleClose}
              className="rounded-xl text-xs"
            >
              {isBangla ? "বাতিল" : "Cancel"}
            </Button>
            <Button type="submit" size="sm" className="rounded-xl text-xs">
              {isBangla ? "সংরক্ষণ করুন" : "Save Brand"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default AddBrandModal;

