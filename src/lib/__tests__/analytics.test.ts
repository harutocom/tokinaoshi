import { describe, expect, it } from "vitest";
import {
  initAnalytics,
  normalizeAnalyticsPath,
  trackEvent,
  trackPageView,
} from "@/lib/analytics";

describe("normalizeAnalyticsPath", () => {
  it("個別教材の UUID パスを /books/[id] へ正規化する", () => {
    expect(
      normalizeAnalyticsPath("/books/550e8400-e29b-41d4-a716-446655440000")
    ).toBe("/books/[id]");
    expect(normalizeAnalyticsPath("/books/abc123")).toBe("/books/[id]");
    expect(normalizeAnalyticsPath("/books")).toBe("/books/[id]");
  });

  it("静的ルート・空文字を適切に扱う", () => {
    expect(normalizeAnalyticsPath("/")).toBe("/");
    expect(normalizeAnalyticsPath("/app")).toBe("/app");
    expect(normalizeAnalyticsPath("/demo")).toBe("/demo");
    expect(normalizeAnalyticsPath("/review")).toBe("/review");
    expect(normalizeAnalyticsPath("/legal")).toBe("/legal");
    expect(normalizeAnalyticsPath("")).toBe("/");
  });
});

describe("analytics safe no-op", () => {
  it("NEXT_PUBLIC_POSTHOG_KEY 未設定時は例外を出さず No-Op になる", () => {
    expect(initAnalytics()).toBe(false);
    expect(() => trackPageView("/app")).not.toThrow();
    expect(() =>
      trackEvent("app_opened", { is_standalone: false, book_count: 0 })
    ).not.toThrow();
  });
});
