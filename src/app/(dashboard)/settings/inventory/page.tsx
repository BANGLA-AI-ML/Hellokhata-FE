'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle, Button } from "@/components/ui/premium";
import { useAppTranslation } from "@/hooks/useAppTranslation";
import { ArrowRight, Building2, Store } from "lucide-react";
import Link from "next/link";

const InventorySettings = () => {
    const { isBangla } = useAppTranslation();

    return (
        <Card className="w-full border-0 !shadow-none bg-transparent">
            <CardHeader className="!px-0 !pt-0">
                <CardTitle>{isBangla ? "ইনভেন্টরি সেটিংস" : "Inventory Settings"}</CardTitle>
                <CardDescription>
                    {isBangla
                        ? "ইনভেন্টরি ও ব্যবসার ধরন সংক্রান্ত সেটিংস পরিচালনা করুন"
                        : "Manage your inventory preferences and business settings."}
                </CardDescription>
            </CardHeader>
            <CardContent className="px-0 !pb-0">
                <div className="w-full rounded-2xl p-6 bg-card border border-border/60 shadow-sm space-y-5">
                    <div className="flex items-start gap-4">
                        <div className="h-10 w-10 rounded-xl flex items-center justify-center bg-primary/10 text-primary shrink-0">
                            <Store className="h-5 w-5" />
                        </div>
                        <div className="space-y-1">
                            <h3 className="text-base font-semibold text-foreground">
                                {isBangla
                                    ? "ব্যবসার ধরন প্রোফাইল সেটিংসে স্থানান্তরিত হয়েছে"
                                    : "Business Types Moved to Business Profile"}
                            </h3>
                            <p className="text-sm text-muted-foreground">
                                {isBangla
                                    ? "ব্যবসার ধরন এখন অ্যাকাউন্ট সেটিংসের বিজনেস প্রোফাইল সেকশন থেকে পরিচালনা করা যায়।"
                                    : "Business types are now managed under the Business Profile section in Account Settings."}
                            </p>
                        </div>
                    </div>

                    <div className="pt-2">
                        <Link href="/settings/accounts">
                            <Button className="rounded-xl gap-2 cursor-pointer shadow-sm">
                                <Building2 className="h-4 w-4" />
                                {isBangla ? "বিজনেস প্রোফাইলে যান" : "Go to Business Profile"}
                                <ArrowRight className="h-4 w-4" />
                            </Button>
                        </Link>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};

export default InventorySettings;
