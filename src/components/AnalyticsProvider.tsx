"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { initAnalytics, trackPageView } from "@/lib/analytics";

/**
 * PostHog の初期化とルート遷移時の正規化済み $pageview 送信を行うプロバイダー。
 */
export function AnalyticsProvider() {
  const pathname = usePathname();

  useEffect(() => {
    if (!initAnalytics()) return;
    trackPageView(pathname);
  }, [pathname]);

  return null;
}
