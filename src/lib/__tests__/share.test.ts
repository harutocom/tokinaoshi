import { describe, expect, it } from "vitest";
import { buildReviewShareText, buildReviewShareUrl } from "@/lib/share";

describe("review share helpers", () => {
  it("卒業ありの本文に完了件数・卒業件数・ハッシュタグが含まれる", () => {
    const text = buildReviewShareText({ completedCount: 8, graduatedCount: 2 });
    expect(text).toContain("今日の復習 8問 完了！（2問 卒業🎉）");
    expect(text).toContain("#トキナオシ");
  });

  it("卒業なしの本文に卒業表記が入らない", () => {
    const text = buildReviewShareText({ completedCount: 5, graduatedCount: 0 });
    expect(text).toContain("今日の復習 5問 完了！");
    expect(text).not.toContain("卒業");
    expect(text).toContain("#トキナオシ");
  });

  it("X Intent URL が正しいエンドポイントとパラメータを持つ", () => {
    const urlStr = buildReviewShareUrl({
      completedCount: 3,
      graduatedCount: 1,
      siteUrl: "https://tokinaoshi.example",
    });
    const parsed = new URL(urlStr);
    expect(parsed.origin + parsed.pathname).toBe(
      "https://twitter.com/intent/tweet"
    );
    expect(parsed.searchParams.get("url")).toBe("https://tokinaoshi.example");
    expect(parsed.searchParams.get("text")).toContain("今日の復習 3問 完了！");
  });
});
