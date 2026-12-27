"use client";

import { useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const CATALOG_TABLES = [
  "brands",
  "products",
  "asin_orders",
  "form_options",
] as const;

export default function BuyerRealtimeSync({ userId }: { userId: string }) {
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

    const channel = supabase
      .channel(`buyer-portal-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
          filter: `buyer_id=eq.${userId}`,
        },
        handleRealtimeEvent
      );

    for (const table of CATALOG_TABLES) {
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
  }, [userId, supabase]);

  return null;
}
