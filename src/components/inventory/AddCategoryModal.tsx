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
import { Textarea } from "@/components/ui/textarea";
import { useAppTranslation } from "@/hooks/useAppTranslation";
import { useCreateItemCategories } from "@/hooks/api/useItemCategories";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

export interface AddCategoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (category: any) => void;
}

export function AddCategoryModal({
  open,
  onOpenChange,
  onSuccess,
}: AddCategoryModalProps) {
  const { isBangla } = useAppTranslation();
  const queryClient = useQueryClient();
  const { mutate: createCategory, isPending } = useCreateItemCategories();

  const [name, setName] = useState("");
  const [nameBn, setNameBn] = useState("");
  const [description, setDescription] = useState("");

  const handleReset = () => {
    setName("");
    setNameBn("");
    setDescription("");
  };

  const handleClose = () => {
    handleReset();
    onOpenChange(false);
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!name.trim()) {
      toast.error(isBangla ? "ক্যাটাগরির নাম আবশ্যক" : "Category name is required");
      return;
    }

    createCategory(
      {
        name: name.trim(),
        nameBn: nameBn.trim() || undefined,
        description: description.trim() || undefined,
      },
      {
        onSuccess: (res: any) => {
          toast.success(
            res?.message ||
              (isBangla ? "ক্যাটাগরি যুক্ত হয়েছে" : "Category added successfully")
          );
          queryClient.invalidateQueries({ queryKey: ["itemsCategory"] });
          onSuccess?.(res?.data || res);
          handleClose();
        },
        onError: (err: any) => {
          toast.error(
            err?.response?.data?.message ||
              err?.message ||
              (isBangla ? "ক্যাটাগরি তৈরি করতে ব্যর্থ হয়েছে" : "Failed to create category")
          );
        },
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md z-[70] rounded-2xl">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className="text-base font-semibold">
              {isBangla ? "নতুন ক্যাটাগরি যোগ করুন" : "Add New Category"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-3">
            <div className="space-y-1.5">
              <Label htmlFor="category-name" className="text-xs font-medium">
                {isBangla ? "নাম" : "Name"} <span className="text-primary">*</span>
              </Label>
              <Input
                id="category-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={isBangla ? "ইংরেজিতে ক্যাটাগরির নাম" : "Enter category name"}
                className="h-10 text-xs rounded-xl"
                autoFocus
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="category-name-bn" className="text-xs font-medium">
                {isBangla ? "নাম (বাংলা)" : "Name (Bangla)"}
              </Label>
              <Input
                id="category-name-bn"
                value={nameBn}
                onChange={(e) => setNameBn(e.target.value)}
                placeholder={isBangla ? "বাংলায় ক্যাটাগরির নাম" : "Enter Bangla name"}
                className="h-10 text-xs rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="category-description" className="text-xs font-medium">
                {isBangla ? "বিবরণ" : "Description"}
              </Label>
              <Textarea
                id="category-description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={isBangla ? "সংক্ষিপ্ত বিবরণ..." : "Enter category description..."}
                className="text-xs resize-none rounded-xl"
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
              {isBangla ? "সংরক্ষণ করুন" : "Save Category"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default AddCategoryModal;

