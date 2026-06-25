import React from "react";
import Sidebar from "@/components/layout/sidebar";
import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import RealtimeNotificationsSync from "@/components/shared/realtime-notifications-sync";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Check if profile exists and onboarding is complete
  const { data: profile } = await supabase
    .from("profiles")
    .select("onboarding_completed")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || !profile.onboarding_completed) {
    redirect("/onboarding");
  }


  return (
    <div className="min-h-screen bg-[#0b071e] text-white flex flex-col md:flex-row relative overflow-hidden">
      {/* Decorative backdrop glow elements */}
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-[#9B5DE5]/5 rounded-full blur-[140px] pointer-events-none -z-10" />
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-[#00BBF9]/5 rounded-full blur-[120px] pointer-events-none -z-10" />

      <RealtimeNotificationsSync />
      <Sidebar />
      <main className="flex-1 md:pl-64 min-h-screen z-10">
        <div className="p-4 sm:p-6 md:p-8 max-w-7xl mx-auto space-y-8">
          {children}
        </div>
      </main>
    </div>
  );
}

