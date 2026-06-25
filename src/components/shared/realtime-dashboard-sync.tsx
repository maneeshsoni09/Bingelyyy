"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function RealtimeDashboardSync() {
  const router = useRouter();

  useEffect(() => {
    console.log("Initializing Realtime Dashboard Sync...");

    const watchlistsChannel = supabase
      .channel("dashboard-watchlists-sync")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "watchlists",
        },
        (payload) => {
          console.log("Realtime: watchlists changed", payload);
          router.refresh();
        }
      )
      .subscribe();

    const membersChannel = supabase
      .channel("dashboard-members-sync")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "watchlist_members",
        },
        (payload) => {
          console.log("Realtime: watchlist_members changed", payload);
          router.refresh();
        }
      )
      .subscribe();

    const activitiesChannel = supabase
      .channel("dashboard-activities-sync")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "activities",
        },
        (payload) => {
          console.log("Realtime: activity inserted", payload);
          router.refresh();
        }
      )
      .subscribe();

    return () => {
      console.log("Cleaning up Realtime Dashboard Sync...");
      supabase.removeChannel(watchlistsChannel);
      supabase.removeChannel(membersChannel);
      supabase.removeChannel(activitiesChannel);
    };
  }, [router]);

  return null;
}
