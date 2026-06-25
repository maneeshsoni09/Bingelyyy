"use client";

import { useRealtimeSync } from "@/hooks/useRealtimeSync";

export default function RealtimeSyncClient({ watchlistId }: { watchlistId: string }) {
  useRealtimeSync(watchlistId);
  return null;
}
