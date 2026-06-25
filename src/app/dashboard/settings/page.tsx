import React from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { Settings } from "lucide-react";
import CombinedSettingsForm from "@/components/shared/combined-settings-form";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile) {
    redirect("/onboarding");
  }

  return (
    <div className="space-y-6 text-white">
      <div className="flex justify-between items-center bg-gradient-to-r from-[#2A1B5D] to-[#161032] p-6 rounded-[32px] border border-white/10 shadow-2xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-32 h-32 bg-[#00F5D4]/10 rounded-full filter blur-2xl opacity-60 -mr-10 -mt-10 pointer-events-none" />

        <div className="space-y-1 z-10">
          <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight font-heading flex items-center gap-2">
            <Settings className="w-5 h-5 text-[#00F5D4]" />
            Settings & Preferences
          </h1>
          <p className="text-xs text-gray-300 font-semibold font-heading">
            Manage your account preferences, notifications, and profile details.
          </p>
        </div>
      </div>

      <CombinedSettingsForm profile={profile} />
    </div>
  );
}
