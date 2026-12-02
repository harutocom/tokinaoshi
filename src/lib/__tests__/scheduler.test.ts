import { describe, expect, it } from "vitest";
import { addDays, formatRelativeDays, getTodayDateStr } from "@/lib/date";
import {
  applyReviewAnswer,
  buildBookDailyQueue,
  computeBookmarkProgress,
  getCorrectButtonPreview,
  getIntervalDaysForStreak,
} from "@/lib/scheduler";
import type { Book, Problem } from "@/types/models";

function makeBook(overrides: Partial<Book> = {}): Book {
  return {
    id: "book-1",
    title: "テスト教材",
    startNumber: 1,
    endNumber: 1000,
    mode: "forgetting_curve",
    graduationStreak: 3,
    dailyLimit: 30,
    bookmarkNumber: null,
    sortOrder: 0,
    createdAt: "2026-11-20T00:00:00.000Z",
    updatedAt: "2026-11-20T00:00:00.000Z",
    deletedAt: null,
    ...overrides,
  };
}

function makeProblem(overrides: Partial<Problem> = {}): Problem {
  return {
    id: "prob-1",
    bookId: "book-1",
    number: 10,
    status: "active",
    streak: 0,
    wrongCount: 1,
    reviewCount: 0,
    nextReviewDate: "2026-11-26",
    lastReviewedAt: null,
    graduatedAt: null,
    createdAt: "2026-11-25T00:00:00.000Z",
    updatedAt: "2026-11-25T00:00:00.000Z",
    deletedAt: null,
    ...overrides,
  };
}

describe("date utilities", () => {
  it("formats local date and adds days without UTC drift", () => {
    const localMorning = new Date(2026, 10, 26, 0, 15, 0);
    expect(getTodayDateStr(localMorning)).toBe("2026-11-26");
    expect(addDays("2026-11-26", 1)).toBe("2026-11-27");
    expect(addDays("2026-11-28", 5)).toBe("2026-12-03");
    expect(formatRelativeDays("2026-11-23", "2026-11-26")).toBe("3日前");
    expect(formatRelativeDays("2026-11-25", "2026-11-26")).toBe("昨日");
    expect(formatRelativeDays(null, "2026-11-26")).toBe("未実施");
  });
});

describe("scheduler intervals and graduation", () => {
  it("computes intervals across all 3 review modes", () => {
    expect(getIntervalDaysForStreak("daily", 0)).toBe(1);
    expect(getIntervalDaysForStreak("daily", 3)).toBe(1);

    expect(getIntervalDaysForStreak("forgetting_curve", 0)).toBe(1);
    expect(getIntervalDaysForStreak("forgetting_curve", 1)).toBe(3);
    expect(getIntervalDaysForStreak("forgetting_curve", 2)).toBe(7);
    expect(getIntervalDaysForStreak("forgetting_curve", 3)).toBe(14);
    expect(getIntervalDaysForStreak("forgetting_curve", 4)).toBe(30);
    expect(getIntervalDaysForStreak("forgetting_curve", 99)).toBe(30);

    expect(getIntervalDaysForStreak("long_term", 0)).toBe(1);
    expect(getIntervalDaysForStreak("long_term", 1)).toBe(4);
    expect(getIntervalDaysForStreak("long_term", 2)).toBe(10);
    expect(getIntervalDaysForStreak("long_term", 3)).toBe(21);
    expect(getIntervalDaysForStreak("long_term", 4)).toBe(45);
  });

  it("advances streak and graduates on reaching graduationStreak", () => {
    const book = makeBook({ mode: "forgetting_curve", graduationStreak: 3 });
    const now = new Date(2026, 10, 26, 9, 0, 0);

    // 1回目正解: streak 0 -> 1 (3日後)
    const p0 = makeProblem({ streak: 0 });
    expect(getCorrectButtonPreview(p0, book)).toBe("次は3日後");
    const step1 = applyReviewAnswer(p0, book, "correct", now, "log-1");
    expect(step1.graduated).toBe(false);
    expect(step1.updatedProblem.streak).toBe(1);
    expect(step1.updatedProblem.nextReviewDate).toBe("2026-11-29");

    // 2回目正解: streak 1 -> 2 (7日後)
    expect(getCorrectButtonPreview(step1.updatedProblem, book)).toBe("次は7日後");
    const step2 = applyReviewAnswer(step1.updatedProblem, book, "correct", now, "log-2");
    expect(step2.graduated).toBe(false);
    expect(step2.updatedProblem.streak).toBe(2);
    expect(step2.updatedProblem.nextReviewDate).toBe("2026-12-03");

    // 3回目正解: streak 2 -> 3 (卒業!)
    expect(getCorrectButtonPreview(step2.updatedProblem, book)).toBe("これで卒業！🎉");
    const step3 = applyReviewAnswer(step2.updatedProblem, book, "correct", now, "log-3");
    expect(step3.graduated).toBe(true);
    expect(step3.updatedProblem.status).toBe("graduated");
    expect(step3.updatedProblem.nextReviewDate).toBeNull();
    expect(step3.updatedProblem.graduatedAt).not.toBeNull();
  });

  it("respects custom graduationStreak (e.g. 1 or 5)", () => {
    const now = new Date(2026, 10, 26, 9, 0, 0);
    const book1 = makeBook({ graduationStreak: 1 });
    const out1 = applyReviewAnswer(makeProblem({ streak: 0 }), book1, "correct", now, "log-a");
    expect(out1.graduated).toBe(true);

    const book5 = makeBook({ mode: "long_term", graduationStreak: 5 });
    const out5 = applyReviewAnswer(makeProblem({ streak: 3 }), book5, "correct", now, "log-b");
    expect(out5.graduated).toBe(false);
    expect(out5.updatedProblem.streak).toBe(4);
    expect(out5.updatedProblem.nextReviewDate).toBe("2027-01-10");
  });

  it("resets streak to 0 and schedules tomorrow on wrong answer", () => {
    const book = makeBook({ mode: "forgetting_curve", graduationStreak: 3 });
    const now = new Date(2026, 10, 26, 12, 0, 0);
    const problem = makeProblem({ streak: 2, wrongCount: 1, reviewCount: 2 });

    const out = applyReviewAnswer(problem, book, "wrong", now, "log-w");
    expect(out.graduated).toBe(false);
    expect(out.updatedProblem.streak).toBe(0);
    expect(out.updatedProblem.wrongCount).toBe(2);
    expect(out.updatedProblem.reviewCount).toBe(3);
    expect(out.updatedProblem.nextReviewDate).toBe("2026-11-27");
    expect(out.log.streakBefore).toBe(2);
    expect(out.log.streakAfter).toBe(0);
  });
});

describe("daily queue slicing & sorting", () => {
  it("filters due problems, sorts by overdue -> streak -> number, and slices by dailyLimit", () => {
    const book = makeBook({ dailyLimit: 2 });
    const problems: Problem[] = [
      makeProblem({ id: "p-future", number: 1, nextReviewDate: "2026-11-27", streak: 0 }),
      makeProblem({ id: "p-grad", number: 2, status: "graduated", nextReviewDate: null }),
      makeProblem({ id: "p-del", number: 3, deletedAt: "2026-11-25T00:00:00Z" }),
      makeProblem({ id: "p-today-s1", number: 20, nextReviewDate: "2026-11-26", streak: 1 }),
      makeProblem({ id: "p-today-s0", number: 50, nextReviewDate: "2026-11-26", streak: 0 }),
      makeProblem({ id: "p-overdue", number: 99, nextReviewDate: "2026-11-24", streak: 2 }),
    ];

    const res = buildBookDailyQueue(book, problems, 0, "2026-11-26");
    expect(res.totalDue).toBe(3);
    expect(res.queue.map((p) => p.id)).toEqual(["p-overdue", "p-today-s0"]);
    expect(res.overflowCount).toBe(1);

    // 当日すでに1問解いている場合、残枠は1問
    const resAfterOne = buildBookDailyQueue(book, problems, 1, "2026-11-26");
    expect(resAfterOne.queue.map((p) => p.id)).toEqual(["p-overdue"]);
    expect(resAfterOne.overflowCount).toBe(2);

    // dailyLimit = 0 は無制限
    const unlimitedBook = makeBook({ dailyLimit: 0 });
    const resUnlimited = buildBookDailyQueue(unlimitedBook, problems, 10, "2026-11-26");
    expect(resUnlimited.queue).toHaveLength(3);
    expect(resUnlimited.overflowCount).toBe(0);
  });
});

describe("bookmark progress", () => {
  it("handles unset, partial, non-1 startNumber, and completed books", () => {
    const unset = computeBookmarkProgress(makeBook({ startNumber: 1, endNumber: 100, bookmarkNumber: null }));
    expect(unset.doneCount).toBe(0);
    expect(unset.percent).toBe(0);
    expect(unset.nextNumber).toBe(1);

    const mid = computeBookmarkProgress(makeBook({ startNumber: 101, endNumber: 200, bookmarkNumber: 150 }));
    expect(mid.totalCount).toBe(100);
    expect(mid.doneCount).toBe(50);
    expect(mid.percent).toBe(50);
    expect(mid.nextNumber).toBe(151);
    expect(mid.isCompleted).toBe(false);

    const done = computeBookmarkProgress(makeBook({ startNumber: 1, endNumber: 50, bookmarkNumber: 50 }));
    expect(done.percent).toBe(100);
    expect(done.isCompleted).toBe(true);
    expect(done.nextNumber).toBeNull();
  });

  it("handles sectioned books across chapters and chapter boundaries", () => {
    const secBook = makeBook({
      startNumber: 1,
      endNumber: 30,
      sections: [
        { id: "s1", title: "第1章", startNumber: 1, endNumber: 30 },
        { id: "s2", title: "第2章", startNumber: 1, endNumber: 20 },
      ],
      bookmarkSectionId: null,
      bookmarkNumber: null,
    });

    const initial = computeBookmarkProgress(secBook);
    expect(initial.totalCount).toBe(50);
    expect(initial.doneCount).toBe(0);
    expect(initial.nextLabel).toBe("第1章 No.1");

    const endOfSec1 = computeBookmarkProgress({
      ...secBook,
      bookmarkSectionId: "s1",
      bookmarkNumber: 30,
    });
    expect(endOfSec1.doneCount).toBe(30);
    expect(endOfSec1.percent).toBe(60);
    expect(endOfSec1.bookmarkLabel).toBe("第1章 No.30");
    expect(endOfSec1.nextLabel).toBe("第2章 No.1");
    expect(endOfSec1.isCompleted).toBe(false);

    const midSec2 = computeBookmarkProgress({
      ...secBook,
      bookmarkSectionId: "s2",
      bookmarkNumber: 10,
    });
    expect(midSec2.doneCount).toBe(40);
    expect(midSec2.percent).toBe(80);
    expect(midSec2.nextLabel).toBe("第2章 No.11");

    const allDone = computeBookmarkProgress({
      ...secBook,
      bookmarkSectionId: "s2",
      bookmarkNumber: 20,
    });
    expect(allDone.percent).toBe(100);
    expect(allDone.isCompleted).toBe(true);
    expect(allDone.nextLabel).toBeNull();
  });
});

describe("sectioned queue ordering & review logs", () => {
  it("orders queue by section order and records section info in log", () => {
    const secBook = makeBook({
      sections: [
        { id: "s1", title: "第1章", startNumber: 1, endNumber: 30 },
        { id: "s2", title: "第2章", startNumber: 1, endNumber: 20 },
      ],
    });
    const pSec2 = makeProblem({ id: "p-s2", sectionId: "s2", number: 2 });
    const pSec1 = makeProblem({ id: "p-s1", sectionId: "s1", number: 15 });

    const q = buildBookDailyQueue(secBook, [pSec2, pSec1], 0, "2026-11-26");
    expect(q.queue.map((p) => p.id)).toEqual(["p-s1", "p-s2"]);

    const now = new Date(2026, 10, 26, 10, 0, 0);
    const out = applyReviewAnswer(pSec2, secBook, "correct", now, "log-sec");
    expect(out.log.sectionId).toBe("s2");
    expect(out.log.sectionTitle).toBe("第2章");
  });
});
