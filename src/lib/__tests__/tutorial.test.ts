import { describe, expect, it } from "vitest";
import { TUTORIAL_BOOK, toggleTutorialNumber } from "@/lib/tutorial";

describe("tutorial helpers", () => {
  it("サンプル教材設定が 1〜15・しおり No.10 である", () => {
    expect(TUTORIAL_BOOK.startNumber).toBe(1);
    expect(TUTORIAL_BOOK.endNumber).toBe(15);
    expect(TUTORIAL_BOOK.bookmarkNumber).toBe(10);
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
