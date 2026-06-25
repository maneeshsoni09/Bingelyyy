"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";

export function useRealtimeSync(watchlistId: string) {
  const router = useRouter();

  useEffect(() => {
    if (!watchlistId || !isSupabaseConfigured()) {
      return;
    }

    console.log(`Subscribing to realtime updates for watchlist: ${watchlistId}`);

    // Subscribe to watch_items changes for this watchlist
    const itemsChannel = supabase
      .channel(`watchlist-items-${watchlistId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "watch_items",
          filter: `watchlist_id=eq.${watchlistId}`,
        },
        (payload: any) => {
          console.log("Realtime: watch_items table changed", payload);
          router.refresh();
        }
      )
      .subscribe();

    // Subscribe to activities changes for this watchlist
    const activitiesChannel = supabase
      .channel(`watchlist-activities-${watchlistId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "activities",
          filter: `watchlist_id=eq.${watchlistId}`,
        },
        (payload: any) => {
          console.log("Realtime: activities table inserted", payload);
          router.refresh();
        }
      )
      .subscribe();

    // Subscribe to comments changes (refreshes if any comment is added or deleted)
    const commentsChannel = supabase
      .channel(`watchlist-comments-${watchlistId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "comments",
        },
        (payload: any) => {
          console.log("Realtime: comments table changed", payload);
          router.refresh();
        }
      )
      .subscribe();

    // Subscribe to votes changes (refreshes if any vote is added or deleted)
    const votesChannel = supabase
      .channel(`watchlist-votes-${watchlistId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "votes",
        },
        (payload: any) => {
          console.log("Realtime: votes table changed", payload);
          router.refresh();
        }
      )
      .subscribe();

    return () => {
      console.log(`Unsubscribing from realtime updates for watchlist: ${watchlistId}`);
      supabase.removeChannel(itemsChannel);
      supabase.removeChannel(activitiesChannel);
      supabase.removeChannel(commentsChannel);
      supabase.removeChannel(votesChannel);
    };
  }, [watchlistId, router]);
}

