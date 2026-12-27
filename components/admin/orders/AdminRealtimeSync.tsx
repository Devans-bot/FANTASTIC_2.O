"use client";

import { useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const SYNCED_TABLES = [
  "orders",
  "asin_orders",
  "brands",
  "products",
  "form_options",
  "profiles",
  "activity_logs",
  "buyer_logs",
] as const;

export default function AdminRealtimeSync() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const routerRef = useRef(router);

  useEffect(() => {
    routerRef.current = router;
  }, [router]);

  useEffect(() => {
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    let pollTimer: ReturnType<typeof setInterval> | null = null;
    let receivedAnyEvent = false;

    const triggerRefresh = () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        routerRef.current.refresh();
      }, 250);
    };

    const handleRealtimeEvent = () => {
      receivedAnyEvent = true;
      triggerRefresh();
    };

    const channel = supabase.channel("staff-portal-realtime");
    for (const table of SYNCED_TABLES) {
      channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table },
        handleRealtimeEvent
      );
    }
    channel.subscribe();

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        triggerRefresh();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    // Safety fallback poll if Realtime publication has not emitted any events yet
    pollTimer = setInterval(() => {
      if (!receivedAnyEvent && document.visibilityState === "visible") {
        routerRef.current.refresh();
      }
    }, 15000);

    return () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      if (pollTimer) clearInterval(pollTimer);
      document.removeEventListener("visibilitychange", handleVisibility);
      supabase.removeChannel(channel);
    };
  }, [supabase]);

  return null;
}
