"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function RealtimeNotificationsSync() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    async function getSession() {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserId(user.id);
      }
    }
    getSession();
  }, []);

  useEffect(() => {
    if (!userId) return;

    console.log(`Subscribing to realtime notifications for user: ${userId}`);

    const channel = supabase
      .channel(`user-notifications-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          console.log("Realtime: user notifications changed", payload);
          router.refresh();
        }
      )
      .subscribe();

    return () => {
      console.log(`Unsubscribing from realtime notifications for user: ${userId}`);
      supabase.removeChannel(channel);
    };
  }, [userId, router]);

  return null;
}
