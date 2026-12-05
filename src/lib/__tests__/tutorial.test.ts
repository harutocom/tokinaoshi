import { describe, expect, it } from "vitest";
import {
  TUTORIAL_DEFAULTS,
  clampTutorialEndNumber,
  toggleTutorialNumber,
} from "@/lib/tutorial";

describe("tutorial helpers", () => {
  it("チュートリアル初期値が 1〜15・タイトル お試し問題集 である", () => {
    expect(TUTORIAL_DEFAULTS.title).toBe("お試し問題集");
    expect(TUTORIAL_DEFAULTS.startNumber).toBe(1);
    expect(TUTORIAL_DEFAULTS.endNumber).toBe(15);
  });

  it("問題数上限を 5〜30 に安全にクランプする", () => {
    expect(clampTutorialEndNumber(10)).toBe(10);
    expect(clampTutorialEndNumber(2)).toBe(5);
    expect(clampTutorialEndNumber(99)).toBe(30);
    expect(clampTutorialEndNumber(Number.NaN)).toBe(15);
  });

  it("番号選択を昇順で追加・解除でき、元配列を破壊しない", () => {
    const initial = [8] as const;
    const added = toggleTutorialNumber(initial, 3);
    expect(added).toEqual([3, 8]);
    expect(initial).toEqual([8]);

    const addedMore = toggleTutorialNumber(added, 12);
    expect(addedMore).toEqual([3, 8, 12]);

    const removed = toggleTutorialNumber(addedMore, 8);
    expect(removed).toEqual([3, 12]);
  });
});
