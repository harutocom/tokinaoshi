import { describe, expect, it } from "vitest";
import { createBackupPayload, parseBackupJson } from "@/lib/backup";
import type { Book, Problem, ReviewLog } from "@/types/models";

describe("backup serialization & validation", () => {
  it("exports and parses valid backup JSON", () => {
    const books: Book[] = [
      {
        id: "b1",
        title: "サンプル問題集",
        startNumber: 1,
        endNumber: 100,
        mode: "forgetting_curve",
        graduationStreak: 3,
        dailyLimit: 30,
        bookmarkNumber: 25,
        sortOrder: 0,
        createdAt: "2026-11-26T00:00:00.000Z",
        updatedAt: "2026-11-26T00:00:00.000Z",
        deletedAt: null,
      },
    ];
    const problems: Problem[] = [
      {
        id: "p1",
        bookId: "b1",
        number: 12,
        status: "active",
        streak: 1,
        wrongCount: 1,
        reviewCount: 1,
        nextReviewDate: "2026-11-29",
        lastReviewedAt: "2026-11-26T01:00:00.000Z",
        graduatedAt: null,
        createdAt: "2026-11-25T00:00:00.000Z",
        updatedAt: "2026-11-26T01:00:00.000Z",
        deletedAt: null,
      },
    ];
    const logs: ReviewLog[] = [
      {
        id: "l1",
        bookId: "b1",
        problemId: "p1",
        problemNumber: 12,
        result: "correct",
        streakBefore: 0,
        streakAfter: 1,
        graduated: false,
        reviewedAt: "2026-11-26T01:00:00.000Z",
        reviewDate: "2026-11-26",
      },
    ];

    const payload = createBackupPayload(books, problems, logs);
    const parsed = parseBackupJson(JSON.stringify(payload));
    expect(parsed.data.books).toHaveLength(1);
    expect(parsed.data.problems[0].number).toBe(12);
    expect(parsed.data.reviewLogs[0].result).toBe("correct");
  });

  it("preserves sectioned books and rejects invalid sections", () => {
    const payload = createBackupPayload(
      [
        {
          id: "b-sec",
          title: "章あり教材",
          startNumber: 1,
          endNumber: 30,
          sections: [{ id: "s1", title: "第1章", startNumber: 1, endNumber: 30 }],
          mode: "forgetting_curve",
          graduationStreak: 3,
          dailyLimit: 30,
          bookmarkNumber: 5,
          bookmarkSectionId: "s1",
          sortOrder: 0,
          createdAt: "2026-12-02T00:00:00.000Z",
          updatedAt: "2026-12-02T00:00:00.000Z",
          deletedAt: null,
        },
      ],
      [],
      []
    );
    const parsed = parseBackupJson(JSON.stringify(payload));
    expect(parsed.data.books[0].sections?.[0].title).toBe("第1章");

    expect(() =>
      parseBackupJson(
        JSON.stringify({
          app: "tokinaoshi",
          version: 1,
          data: {
            books: [
              {
                ...payload.data.books[0],
                sections: [{ id: "s1", title: 123 }],
              },
            ],
            problems: [],
            reviewLogs: [],
          },
        })
      )
    ).toThrow();
  });

  it("rejects malformed or non-tokinaoshi JSON", () => {
    expect(() => parseBackupJson("{invalid")).toThrow();
    expect(() => parseBackupJson(JSON.stringify({ app: "other", version: 1 }))).toThrow();
    expect(() =>
      parseBackupJson(
        JSON.stringify({
          app: "tokinaoshi",
          version: 1,
          data: {
            books: [{ id: "b1", title: "x", mode: "unknown_mode" }],
            problems: [],
            reviewLogs: [],
          },
        })
      )
    ).toThrow();
  });
});
