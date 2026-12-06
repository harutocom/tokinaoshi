import posthog from "posthog-js";
import type { ReviewMode } from "@/types/models";

export interface AnalyticsEventMap {
  lp_cta_clicked: {
    cta: "start_app" | "try_tutorial" | "header_open" | "bottom_start";
  };
  app_opened: {
    is_standalone: boolean;
    book_count: number;
  };
  onboarding_step_viewed: {
    step: 1 | 2;
    is_standalone: boolean;
  };
  pwa_install_prompt_result: {
    outcome: "accepted" | "dismissed";
    source: "onboarding" | "tutorial";
  };
  pwa_guide_skipped: {
    source: "onboarding" | "tutorial_done" | "tutorial_pwa";
  };
  tutorial_step_completed: {
    step:
      | "register"
      | "grid_mark"
      | "grid_next_day"
      | "review_graduate"
      | "pwa_step";
  };
  tutorial_skipped: {
    from_stage: "register" | "grid" | "review" | "done" | "pwa";
  };
  book_created: {
    mode: ReviewMode;
    has_sections: boolean;
    section_count: number;
    graduation_streak: number;
    daily_limit: number;
  };
  problem_marked_wrong: {
    has_sections: boolean;
  };
  review_session_started: {
    queue_count: number;
    scope: "all" | "book";
  };
  review_answer_recorded: {
    result: "correct" | "wrong";
    graduated: boolean;
  };
  review_session_completed: {
    completed_count: number;
    correct_count: number;
    wrong_count: number;
    graduated_count: number;
  };
  review_result_shared_x: {
    completed_count: number;
    graduated_count: number;
  };
  backup_exported: {
    book_count: number;
    problem_count: number;
  };
  backup_imported: {
    book_count: number;
    problem_count: number;
  };
  external_link_clicked: {
    target: "x" | "feedback" | "support" | "legal";
  };
}

const DEFAULT_POSTHOG_HOST = "https://us.i.posthog.com";
let analyticsInitialized = false;

/**
 * 個別教材の UUID 等を含めないようパスを正規化する。
 */
export function normalizeAnalyticsPath(pathname: string): string {
  const trimmed = pathname.trim();
  if (!trimmed) return "/";
  if (trimmed === "/books" || trimmed.startsWith("/books/")) {
    return "/books/[id]";
  }
  return trimmed;
}

/**
 * NEXT_PUBLIC_POSTHOG_KEY が設定されている場合のみ PostHog を初期化する。
 * 教材名・問題番号等の個人学習内容は一切送らない（autocapture・録画無効）。
 */
export function initAnalytics(): boolean {
  if (typeof window === "undefined") return false;
  if (analyticsInitialized) return true;

  const apiKey = process.env.NEXT_PUBLIC_POSTHOG_KEY?.trim();
  if (!apiKey) return false;

  const host =
    process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim() || DEFAULT_POSTHOG_HOST;

  try {
    posthog.init(apiKey, {
      api_host: host,
      person_profiles: "identified_only",
      capture_pageview: false,
      capture_pageleave: true,
      autocapture: false,
      disable_session_recording: true,
    });
    analyticsInitialized = true;
    return true;
  } catch {
    return false;
  }
}

/**
 * ページ閲覧を正規化パスで送信する（未設定・未初期化時は No-Op）。
 */
export function trackPageView(pathname: string): void {
  if (!analyticsInitialized || typeof window === "undefined") return;
  const normalizedPath = normalizeAnalyticsPath(pathname);
  try {
    posthog.capture("$pageview", {
      normalized_path: normalizedPath,
      $current_url: `${window.location.origin}${normalizedPath}`,
    });
  } catch {
    // 計測エラーでアプリ操作を止めない
  }
}

/**
 * 型安全な匿名行動イベントを送信する（未設定・未初期化時は No-Op）。
 */
export function trackEvent<K extends keyof AnalyticsEventMap>(
  event: K,
  properties: AnalyticsEventMap[K]
): void {
  if (!analyticsInitialized) return;
  try {
    posthog.capture(event, properties);
  } catch {
    // 計測エラーでアプリ操作を止めない
  }
}
