import { describe, expect, it } from "vitest";
import { getTodayDateStr } from "@/lib/date";
import { DEMO_BOOK_TITLE, buildDemoSeedData } from "@/lib/demo";
import { buildBookDailyQueue } from "@/lib/scheduler";

describe("buildDemoSeedData", () => {
  it("汎用サンプル教材としおり・当日キュー3問・卒業2問を生成する", () => {
    const now = new Date(2026, 11, 6, 10, 0, 0);
    const { book, problems } = buildDemoSeedData(now, {
      bookId: "demo-book",
      problemIds: ["p1", "p2", "p3", "p4", "p5"],
    });

    expect(book.id).toBe("demo-book");
    expect(book.title).toBe(DEMO_BOOK_TITLE);
    expect(book.bookmarkNumber).toBe(12);
    expect(book.graduationStreak).toBe(3);

    const active = problems.filter((p) => p.status === "active");
    const graduated = problems.filter((p) => p.status === "graduated");
    expect(active).toHaveLength(3);
    expect(graduated).toHaveLength(2);

    const todayStr = getTodayDateStr(now);
    const { queue } = buildBookDailyQueue(book, problems, 0, todayStr);
    expect(queue.map((p) => p.number)).toEqual([11, 8, 5]);
    expect(queue[2].streak).toBe(2); // あと1回 ○ で卒業
  });
});
