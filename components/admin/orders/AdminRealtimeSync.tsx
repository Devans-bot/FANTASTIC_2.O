"use client";

import { useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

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
    let isSubscribed = false;

    const triggerRefresh = () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        routerRef.current.refresh();
      }, 250);
    };

    const channel = supabase
      .channel("admin-orders-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        triggerRefresh
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "asin_orders" },
        triggerRefresh
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "brands" },
        triggerRefresh
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "products" },
        triggerRefresh
      )
      .subscribe((status) => {
        isSubscribed = status === "SUBSCRIBED";
      });

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        triggerRefresh();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    // Fallback sync only if Supabase Realtime publication is not active
    pollTimer = setInterval(() => {
      if (!isSubscribed && document.visibilityState === "visible") {
        routerRef.current.refresh();
      }
    }, 12000);

    return () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      if (pollTimer) clearInterval(pollTimer);
      document.removeEventListener("visibilitychange", handleVisibility);
      supabase.removeChannel(channel);
    };
  }, [supabase]);

  return null;
}
