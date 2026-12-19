"use client";

import React, { useRef, useState, useEffect, useMemo } from "react";
import { useAppTranslation } from "@/hooks/useAppTranslation";
import { toast } from "@/hooks/use-toast";
import { useSessionStore } from "@/stores/sessionStore";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  User,
  Building2,
  Loader2,
  Save,
  Mail,
  Phone,
  MapPin,
  Camera,
  Trash2,
  Pencil,
  Store,
  Check,
  Upload,
  Image as ImageIcon,
  X,
} from "lucide-react";

import { Button, Input, Badge } from "@/components/ui/premium";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { useUpdateBusiness, useUpdateUser } from "@/hooks/api/useSettings";
import {
  useChangeBusinessTypes,
  useGetMasterBusinessTypes,
} from "@/hooks/api/useMasterItems";
import { useQueryClient } from "@tanstack/react-query";

interface MasterBusinessType {
  id: string;
  value: string;
  labelEn: string;
  labelBn: string;
  isDefault: boolean;
  isSelected: boolean;
}

export default function AccountSettingsPage() {
  const { isBangla } = useAppTranslation();
  const {
    user,
    business,
    updateUser: updateSessionUser,
    updateBusiness: updateSessionBusiness,
  } = useSessionStore();

  const { mutate: updateUser, isPending: isUpdatingUser } = useUpdateUser();
  const { mutate: updateBusiness, isPending: isUpdatingBusiness } =
    useUpdateBusiness();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const businessLogoInputRef = useRef<HTMLInputElement>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(
    (user as any)?.image || null,
  );
  const [businessLogo, setBusinessLogo] = useState<string | null>(
    business?.logo || null,
  );

  // 1. Personal Profile State
  const [personalForm, setPersonalForm] = useState({
    name: user?.name || "",
    email: user?.email || "",
  });
  const [isEditingPersonal, setIsEditingPersonal] = useState(false);

  // 2. Business Profile State
  const [businessForm, setBusinessForm] = useState({
    name: business?.name || "",
    nameBn: (business as any)?.nameBn || "",
    phone: (business as any)?.phone || "",
    address: (business as any)?.address || "",
  });

  const [isEditingBusiness, setIsEditingBusiness] = useState(false);

  // 3. Business Types State & Hooks
  const queryClient = useQueryClient();
  const { data: masterTypesData, isLoading: isLoadingMasterTypes } =
    useGetMasterBusinessTypes();
  const masterTypes: MasterBusinessType[] =
    masterTypesData?.businessTypes ?? [];
  const { mutate: changeMasterTypes, isPending: isLoadingMasterItemsChange } =
    useChangeBusinessTypes();
  const [userSelectedIds, setUserSelectedIds] = useState<string[] | null>(null);

  const selectedIds = useMemo(() => {
    if (userSelectedIds !== null) return userSelectedIds;
    return masterTypes.filter((type) => type.isSelected).map((type) => type.id);
  }, [userSelectedIds, masterTypes]);

  const toggleType = (id: string) => {
    setUserSelectedIds((prev) => {
      const current =
        prev !== null
          ? prev
          : masterTypes
              .filter((type) => type.isSelected)
              .map((type) => type.id);
      return current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id];
    });
  };

  const handleSaveBusinessTypes = () => {
    changeMasterTypes(selectedIds, {
      onSuccess: (data) => {
        if (data.success) {
          toast({
            title: isBangla
              ? "সফলভাবে আপডেট করা হয়েছে"
              : "Updated Successfully",
            description: isBangla
              ? "ব্যবসার ধরন সফলভাবে আপডেট হয়েছে"
              : "Business types updated successfully",
          });
          setUserSelectedIds(null);
          queryClient.invalidateQueries({
            queryKey: ["master-business-types"],
          });
        }
      },
    });
  };

  // Sync with sessionStore on load when not actively editing
  useEffect(() => {
    if (user && !isEditingPersonal) {
      setPersonalForm({
        name: user?.name || "",
        email: user?.email || "",
      });
      setPreviewImage((user as any)?.image || null);
    }
  }, [user, isEditingPersonal]);

  useEffect(() => {
    if (business && !isEditingBusiness) {
      setBusinessForm({
        name: business?.name || "",
        nameBn: (business as any)?.nameBn || "",
        phone: (business as any)?.phone || "",
        address: (business as any)?.address || "",
      });
      setBusinessLogo(business?.logo || null);
    }
  }, [business, isEditingBusiness]);

  // Handlers
  const handleSavePersonal = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    updateUser(personalForm, {
      onSuccess: () => {
        updateSessionUser?.(personalForm);
        setIsEditingPersonal(false);
        toast({
          title: isBangla ? "সফলভাবে আপডেট করা হয়েছে" : "Profile Updated",
          description: isBangla
            ? "ব্যক্তিগত তথ্য সফলভাবে আপডেট হয়েছে"
            : "Personal information saved successfully",
        });
      },
    });
  };

  const handleCancelPersonal = () => {
    setPersonalForm({
      name: user?.name || "",
      email: user?.email || "",
    });
    setPreviewImage((user as any)?.image || null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    setIsEditingPersonal(false);
  };

  const handleSaveBusiness = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    updateBusiness(businessForm, {
      onSuccess: () => {
        updateSessionBusiness?.(businessForm);
        setIsEditingBusiness(false);
        toast({
          title: isBangla ? "সফলভাবে আপডেট করা হয়েছে" : "Business Updated",
          description: isBangla
            ? "ব্যবসার তথ্য সফলভাবে আপডেট হয়েছে"
            : "Business details saved successfully",
        });
      },
    });
  };

  const handleCancelBusiness = () => {
    setBusinessForm({
      name: business?.name || "",
      nameBn: (business as any)?.nameBn || "",
      phone: (business as any)?.phone || "",
      address: (business as any)?.address || "",
    });
    setBusinessLogo(business?.logo || null);
    if (businessLogoInputRef.current) {
      businessLogoInputRef.current.value = "";
    }
    setIsEditingBusiness(false);
  };

  const handleBusinessLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      toast({
        title: isBangla ? "ফাইল বড় হয়েছে" : "File too large",
        description: isBangla
          ? "লোগো ২MB এর চেয়ে ছোট হতে হবে"
          : "Logo must be smaller than 2MB",
        variant: "destructive",
      });
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setBusinessLogo(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveBusinessLogo = () => {
    setBusinessLogo(null);
    if (businessLogoInputRef.current) {
      businessLogoInputRef.current.value = "";
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const imageUrl = URL.createObjectURL(file);
      setPreviewImage(imageUrl);
      setPersonalForm((prev) => ({ ...prev, image: imageUrl }));
    }
  };

  const handleRemoveImage = () => {
    setPreviewImage(null);
    setPersonalForm((prev) => ({ ...prev, image: null }));
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-6 mx-auto pb-10">
      {/* SECTION 1: PERSONAL PROFILE */}
      <form
        onSubmit={handleSavePersonal}
        className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm space-y-6"
      >
        {/* Hidden File Input */}
        <input
          type="file"
          ref={fileInputRef}
          accept="image/*"
          onChange={handleImageChange}
          className="hidden"
          disabled={!isEditingPersonal}
        />

        {/* Header with Integrated Interactive Avatar */}
        <div className="flex items-center justify-between pb-4 border-b border-border/40">
          <div className="flex items-center gap-4">
            {/* Interactive Avatar with Hover Overlay */}
            <div
              onClick={() => {
                if (isEditingPersonal) fileInputRef.current?.click();
              }}
              className={cn(
                "relative h-20 w-20 rounded-full overflow-hidden border-2 border-border/80 shadow-sm shrink-0 transition-all",
                isEditingPersonal
                  ? "group cursor-pointer hover:border-primary/50"
                  : "cursor-default",
              )}
              title={
                isEditingPersonal
                  ? isBangla
                    ? "ছবি আপলোড/পরিবর্তন করুন"
                    : "Upload or change photo"
                  : undefined
              }
            >
              <Avatar className="h-full w-full rounded-full">
                <AvatarImage
                  src={previewImage || ""}
                  alt="Profile"
                  className="object-cover h-full w-full rounded-full"
                />
                <AvatarFallback className="bg-primary/10 text-primary font-bold text-2xl rounded-full flex items-center justify-center">
                  {personalForm.name
                    ? personalForm.name.slice(0, 2).toUpperCase()
                    : "UI"}
                </AvatarFallback>
              </Avatar>

              {/* Hover Camera Overlay only in edit mode */}
              {isEditingPersonal && (
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white gap-1 backdrop-blur-[2px] rounded-full">
                  <Camera className="h-5 w-5" />
                  <span className="text-[10px] font-medium leading-none">
                    {isBangla ? "পরিবর্তন" : "Change"}
                  </span>
                </div>
              )}
            </div>

            {/* Section Title & Subtitle */}
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold text-foreground">
                  {isBangla ? "ব্যক্তিগত প্রোফাইল" : "Personal Profile"}
                </h2>
                {isEditingPersonal && previewImage && (
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="text-xs text-destructive hover:underline flex items-center gap-0.5 ml-1 cursor-pointer"
                    title={isBangla ? "ছবি মুছে ফেলুন" : "Remove image"}
                  >
                    <Trash2 className="h-3 w-3" />
                    {isBangla ? "রিমুভ" : "Remove"}
                  </button>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {isBangla
                  ? "আপনার ব্যক্তিগত তথ্য ও যোগাযোগের ঠিকানা"
                  : "Manage your personal identity details"}
              </p>
            </div>
          </div>

          {/* Top Right Edit Button */}
          {!isEditingPersonal && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsEditingPersonal(true)}
              className="rounded-xl h-8 text-xs gap-1.5 border-border/80 hover:bg-muted hover:text-primary hover:border-primary/40 transition-all duration-150 cursor-pointer shadow-xs active:scale-95"
            >
              <Pencil className="h-3.5 w-3.5" />
              {isBangla ? "এডিট করুন" : "Edit"}
            </Button>
          )}
        </div>

        {/* Input Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <User className="h-3.5 w-3.5" />
              {isBangla ? "পূর্ণ নাম" : "Full Name"}
            </Label>
            <Input
              type="text"
              disabled={!isEditingPersonal}
              value={personalForm.name}
              onChange={(e) =>
                setPersonalForm((prev) => ({ ...prev, name: e.target.value }))
              }
              placeholder={isBangla ? "আপনার নাম লিখুন" : "Enter full name"}
              className="h-10 disabled:opacity-75 disabled:cursor-not-allowed disabled:bg-muted/30"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5" />
              {isBangla ? "ইমেইল ঠিকানা" : "Email Address"}
            </Label>
            <Input
              type="email"
              disabled={!isEditingPersonal}
              value={personalForm.email}
              onChange={(e) =>
                setPersonalForm((prev) => ({ ...prev, email: e.target.value }))
              }
              placeholder={isBangla ? "ইমেইল লিখুন" : "Enter email address"}
              className="h-10 disabled:opacity-75 disabled:cursor-not-allowed disabled:bg-muted/30"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5" />
              {isBangla ? "ফোন নম্বর" : "Phone Number"}
            </Label>
            <Input
              type="text"
              disabled={true}
              value={user?.phone || ""}
              onChange={(e) =>
                setPersonalForm((prev) => ({ ...prev, phone: e.target.value }))
              }
              placeholder={isBangla ? "ফোন নম্বর লিখুন" : "Enter phone number"}
              className="h-10 disabled:opacity-75 disabled:cursor-not-allowed disabled:bg-muted/30"
            />
          </div>
        </div>

        {/* Bottom Right Save & Cancel Buttons */}
        {isEditingPersonal && (
          <div className="flex items-center justify-end gap-2 pt-4 border-t border-border/40">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCancelPersonal}
              disabled={isUpdatingUser}
              className="rounded-xl cursor-pointer hover:bg-muted hover:text-foreground transition-all duration-150 active:scale-95"
            >
              {isBangla ? "বাতিল করুন" : "Cancel"}
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isUpdatingUser}
              className="rounded-xl cursor-pointer hover:bg-primary/90 transition-all duration-150 active:scale-95 shadow-sm"
            >
              {isUpdatingUser ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              {isBangla ? "সংরক্ষণ করুন" : "Save"}
            </Button>
          </div>
        )}
      </form>

      {/* SECTION 2: BUSINESS PROFILE */}
      <form
        onSubmit={handleSaveBusiness}
        className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm space-y-6"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-border/40">
          <div className="flex items-center gap-4">
            {/* Section Title & Subtitle */}
            <div className="flex items-center gap-3">
              <div>
                <h2 className="text-lg font-semibold text-foreground">
                  {isBangla ? "ব্যবসার প্রোফাইল" : "Business Profile"}
                </h2>
                <p className="text-xs text-muted-foreground">
                  {isBangla
                    ? "আপনার প্রতিষ্ঠানের সাধারণ তথ্য"
                    : "Manage business details and contact options"}
                </p>
              </div>
            </div>
          </div>

          {/* Top Right Edit Button */}
          {!isEditingBusiness && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsEditingBusiness(true)}
              className="rounded-xl h-8 text-xs gap-1.5 border-border/80 hover:bg-muted hover:text-primary hover:border-primary/40 transition-all duration-150 cursor-pointer shadow-xs active:scale-95"
            >
              <Pencil className="h-3.5 w-3.5" />
              {isBangla ? "এডিট করুন" : "Edit"}
            </Button>
          )}
        </div>

        {/* Business Logo Upload */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 pb-4 border-b border-border/40">
          <div
            className={cn(
              "w-24 h-24 rounded-xl border-2 border-dashed flex items-center justify-center overflow-hidden shrink-0",
              businessLogo
                ? "border-primary/30 bg-primary/5"
                : "border-border bg-muted/30",
            )}
          >
            {businessLogo ? (
              <img
                src={businessLogo}
                alt="Business logo"
                className="w-full h-full object-contain p-2"
              />
            ) : (
              <div className="text-center px-2">
                <ImageIcon className="h-6 w-6 text-muted-foreground/40 mx-auto mb-1" />
                <span className="text-[10px] text-muted-foreground/60">
                  {isBangla ? "লোগো নেই" : "No logo"}
                </span>
              </div>
            )}
          </div>

          <div className="flex-1 space-y-2">
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                {isBangla ? "ব্যবসার লোগো" : "Business Logo"}
              </h3>
              <p className="text-xs text-muted-foreground">
                {isBangla
                  ? "ইনভয়েস এবং রসিদে দেখানোর জন্য ব্যবসার লোগো আপলোড করুন (PNG, JPG বা SVG • সর্বোচ্চ 2MB)"
                  : "Shown on invoices and receipts (PNG, JPG or SVG • Max 2MB)"}
              </p>
            </div>
            <input
              ref={businessLogoInputRef}
              type="file"
              accept="image/*"
              onChange={handleBusinessLogoUpload}
              className="hidden"
              disabled={!isEditingBusiness}
            />
            {isEditingBusiness && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => businessLogoInputRef.current?.click()}
                  className="rounded-xl h-9 text-xs cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5 mr-1.5" />
                  {isBangla ? "লোগো আপলোড করুন" : "Upload Logo"}
                </Button>
                {businessLogo && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleRemoveBusinessLogo}
                    className="rounded-xl h-9 text-xs text-destructive hover:bg-destructive/10 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5 mr-1.5" />
                    {isBangla ? "লোগো সরান" : "Remove Logo"}
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5" />
              {isBangla ? "প্রতিষ্ঠানের নাম (ইংরেজি)" : "Business Name (EN)"}
            </Label>
            <Input
              type="text"
              disabled={!isEditingBusiness}
              value={businessForm.name}
              onChange={(e) =>
                setBusinessForm((prev) => ({ ...prev, name: e.target.value }))
              }
              placeholder={
                isBangla ? "ইংরেজিতে ব্যবসার নাম" : "Business name in English"
              }
              className="h-10 disabled:opacity-75 disabled:cursor-not-allowed disabled:bg-muted/30"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5" />
              {isBangla ? "প্রতিষ্ঠানের নাম (বাংলা)" : "Business Name (BN)"}
            </Label>
            <Input
              type="text"
              disabled={!isEditingBusiness}
              value={businessForm.nameBn}
              onChange={(e) =>
                setBusinessForm((prev) => ({ ...prev, nameBn: e.target.value }))
              }
              placeholder={
                isBangla ? "বাংলায় ব্যবসার নাম" : "Business name in Bangla"
              }
              className="h-10 disabled:opacity-75 disabled:cursor-not-allowed disabled:bg-muted/30"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5" />
              {isBangla ? "ব্যবসার ফোন" : "Business Phone"}
            </Label>
            <Input
              type="text"
              disabled={!isEditingBusiness}
              value={businessForm.phone}
              onChange={(e) =>
                setBusinessForm((prev) => ({ ...prev, phone: e.target.value }))
              }
              placeholder={
                isBangla ? "ব্যবসার ফোন নম্বর" : "Business phone number"
              }
              className="h-10 disabled:opacity-75 disabled:cursor-not-allowed disabled:bg-muted/30"
            />
          </div>

          <div className="space-y-2 sm:col-span-2 lg:col-span-3">
            <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" />
              {isBangla ? "ঠিকানা" : "Address"}
            </Label>
            <Input
              type="text"
              disabled={!isEditingBusiness}
              value={businessForm.address}
              onChange={(e) =>
                setBusinessForm((prev) => ({
                  ...prev,
                  address: e.target.value,
                }))
              }
              placeholder={
                isBangla
                  ? "ব্যবসার পূর্ণ ঠিকানা"
                  : "Enter full business address"
              }
              className="h-10 disabled:opacity-75 disabled:cursor-not-allowed disabled:bg-muted/30"
            />
          </div>
        </div>

        {/* Bottom Right Save & Cancel Buttons */}
        {isEditingBusiness && (
          <div className="flex items-center justify-end gap-2 pt-4 border-t border-border/40">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCancelBusiness}
              disabled={isUpdatingBusiness}
              className="rounded-xl cursor-pointer hover:bg-muted hover:text-foreground transition-all duration-150 active:scale-95"
            >
              {isBangla ? "বাতিল করুন" : "Cancel"}
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isUpdatingBusiness}
              className="rounded-xl cursor-pointer hover:bg-primary/90 transition-all duration-150 active:scale-95 shadow-sm"
            >
              {isUpdatingBusiness ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              {isBangla ? "সংরক্ষণ করুন" : "Save"}
            </Button>
          </div>
        )}
      </form>

      {/* SECTION 3: BUSINESS TYPES */}
      <div className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border/40">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl flex items-center justify-center bg-primary/10 text-primary shrink-0">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                {isBangla
                  ? "ব্যবসায়ের ধরন কনফিগারেশন"
                  : "Business Type Configuration"}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {isBangla
                  ? "আপনার ব্যবসার সাথে প্রযোজ্য এক বা একাধিক ধরন নির্বাচন করুন"
                  : "Select one or more types that apply to your business"}
              </p>
            </div>
          </div>
          <Badge variant="secondary" size="lg">
            {selectedIds.length} {isBangla ? "নির্বাচিত" : "selected"}
          </Badge>
        </div>

        {/* Business Types Grid */}
        {isLoadingMasterTypes ? (
          <div className="flex items-center justify-center py-12 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {masterTypes.map((type) => {
              const isChecked = selectedIds.includes(type.id);
              return (
                <button
                  key={type.id}
                  type="button"
                  onClick={() => toggleType(type.id)}
                  className={cn(
                    "flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition-all cursor-pointer",
                    isChecked
                      ? "border-primary bg-primary/10 shadow-xs"
                      : "border-border/60 hover:bg-muted/50",
                  )}
                >
                  <Checkbox
                    checked={isChecked}
                    onCheckedChange={() => toggleType(type.id)}
                    className="pointer-events-none"
                  />
                  <span
                    className={cn(
                      "flex-1 text-sm font-medium",
                      isChecked ? "text-primary" : "text-foreground",
                    )}
                  >
                    {isBangla ? type.labelBn : type.labelEn}
                  </span>
                  {type.isDefault && (
                    <Badge
                      variant="secondary"
                      size="sm"
                      className="text-[10px] font-medium shrink-0"
                    >
                      {isBangla ? "ডিফল্ট" : "Default"}
                    </Badge>
                  )}
                  {isChecked && (
                    <Check className="h-4 w-4 text-primary shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Save button */}
        <div className="flex items-center justify-end gap-2 pt-4 border-t border-border/40">
          {userSelectedIds !== null && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setUserSelectedIds(null)}
              disabled={isLoadingMasterItemsChange}
              className="rounded-xl cursor-pointer hover:bg-muted hover:text-foreground transition-all duration-150 active:scale-95"
            >
              {isBangla ? "রিসেট" : "Reset"}
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            onClick={handleSaveBusinessTypes}
            disabled={isLoadingMasterItemsChange}
            className="rounded-xl cursor-pointer hover:bg-primary/90 transition-all duration-150 active:scale-95 shadow-sm"
          >
            {isLoadingMasterItemsChange ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            {isBangla ? "সংরক্ষণ করুন" : "Save"}
          </Button>
        </div>
      </div>
    </div>
  );
}
