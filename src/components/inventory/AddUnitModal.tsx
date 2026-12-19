"use client";

import React, { useState } from "react";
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
import { useCreateUnits } from "@/hooks/api/useUnits";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

export interface AddUnitModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (unit: any) => void;
}

export function AddUnitModal({
  open,
  onOpenChange,
  onSuccess,
}: AddUnitModalProps) {
  const { isBangla } = useAppTranslation();
  const queryClient = useQueryClient();
  const { mutate: createUnit, isPending } = useCreateUnits();

  const [name, setName] = useState("");
  const [nameBn, setNameBn] = useState("");
  const [symbol, setSymbol] = useState("");

  const handleReset = () => {
    setName("");
    setNameBn("");
    setSymbol("");
  };

  const handleClose = () => {
    handleReset();
    onOpenChange(false);
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!name.trim()) {
      toast.error(isBangla ? "এককের নাম আবশ্যক" : "Unit name is required");
      return;
    }

    createUnit(
      {
        name: name.trim(),
        nameBn: nameBn.trim() || undefined,
        symbol: symbol.trim() || undefined,
      },
      {
        onSuccess: (res: any) => {
          toast.success(
            res?.message ||
              (isBangla
                ? "পরিমাপ একক সফলভাবে তৈরি হয়েছে"
                : "Unit created successfully"),
          );
          queryClient.invalidateQueries({ queryKey: ["units"] });
          onSuccess?.(res?.data || res);
          handleClose();
        },
        onError: (err: any) => {
          toast.error(
            err?.response?.data?.message ||
              err?.message ||
              (isBangla ? "একক তৈরি করতে ব্যর্থ হয়েছে" : "Failed to create unit")
          );
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md z-[70] rounded-2xl">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className="text-base font-semibold">
              {isBangla ? "নতুন পরিমাপ একক যোগ করুন" : "Add New Unit"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-3">
            <div className="space-y-1.5">
              <Label htmlFor="unit-name" className="text-xs font-medium">
                {isBangla ? "এককের নাম (ইংরেজি)" : "Unit Name (EN)"}{" "}
                <span className="text-primary">*</span>
              </Label>
              <Input
                id="unit-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={
                  isBangla
                    ? "যেমন: Kilogram, Piece, Litre"
                    : "e.g. Kilogram, Piece, Litre"
                }
                className="h-10 text-xs rounded-xl"
                autoFocus
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="unit-name-bn" className="text-xs font-medium">
                {isBangla ? "এককের নাম (বাংলা)" : "Unit Name (BN)"}
              </Label>
              <Input
                id="unit-name-bn"
                value={nameBn}
                onChange={(e) => setNameBn(e.target.value)}
                placeholder={
                  isBangla
                    ? "যেমন: কিলোগ্রাম, পিস, লিটার"
                    : "e.g. কিলোগ্রাম, পিস, লিটার"
                }
                className="h-10 text-xs rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="unit-symbol" className="text-xs font-medium">
                {isBangla ? "প্রতীক / সিম্বল" : "Symbol"}
              </Label>
              <Input
                id="unit-symbol"
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
                placeholder={
                  isBangla
                    ? "যেমন: kg, pcs, l, box"
                    : "e.g. kg, pcs, l, box"
                }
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
            <Button
              type="submit"
              size="sm"
              disabled={isPending}
              className="rounded-xl text-xs gap-1.5"
            >
              {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {isBangla ? "সংরক্ষণ করুন" : "Save Unit"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default AddUnitModal;
