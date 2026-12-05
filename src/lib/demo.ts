import { getTodayDateStr } from "@/lib/date";
import { db } from "@/lib/db";
import type { Book, Problem } from "@/types/models";

export const DEMO_BOOK_TITLE = "サンプル問題集（お試し用）";

interface DemoSeedIds {
  bookId?: string;
  problemIds?: string[];
}

function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * 著作権に配慮した汎用サンプル教材のシードデータを生成する（純粋関数）。
 * 復習キューに3問入り、うち1問（No.5）は次の「○ 解けた」で紙吹雪卒業を体験できる。
 */
export function buildDemoSeedData(
  now: Date = new Date(),
  ids?: DemoSeedIds
): { book: Book; problems: Problem[] } {
  const nowIso = now.toISOString();
  const todayStr = getTodayDateStr(now);
  const bookId = ids?.bookId ?? generateId();

  const book: Book = {
    id: bookId,
    title: DEMO_BOOK_TITLE,
    startNumber: 1,
    endNumber: 30,
    mode: "forgetting_curve",
    graduationStreak: 3,
    dailyLimit: 30,
    bookmarkNumber: 12,
    bookmarkSectionId: null,
    sortOrder: 0,
    createdAt: nowIso,
    updatedAt: nowIso,
    deletedAt: null,
  };

  const specs = [
    { number: 11, status: "active" as const, streak: 0, reviewCount: 0 },
    { number: 8, status: "active" as const, streak: 1, reviewCount: 1 },
    { number: 5, status: "active" as const, streak: 2, reviewCount: 2 },
    { number: 2, status: "graduated" as const, streak: 3, reviewCount: 3 },
    { number: 6, status: "graduated" as const, streak: 3, reviewCount: 3 },
  ];

  const problems: Problem[] = specs.map((spec, idx) => ({
    id: ids?.problemIds?.[idx] ?? generateId(),
    bookId,
    sectionId: null,
    number: spec.number,
    status: spec.status,
    streak: spec.streak,
    wrongCount: 1,
    reviewCount: spec.reviewCount,
    nextReviewDate: spec.status === "active" ? todayStr : null,
    lastReviewedAt: spec.reviewCount > 0 ? nowIso : null,
    graduatedAt: spec.status === "graduated" ? nowIso : null,
    createdAt: nowIso,
    updatedAt: nowIso,
    deletedAt: null,
  }));

  return { book, problems };
}

/**
 * サンプル教材が未作成なら IndexedDB に作成し、すでにあれば既存を返す（冪等）。
 */
export async function createDemoBookIfNeeded(): Promise<{
  book: Book;
  created: boolean;
}> {
  return db.transaction("rw", db.books, db.problems, async () => {
    const allBooks = await db.books.toArray();
    const existing = allBooks.find(
      (b) => b.deletedAt === null && b.title === DEMO_BOOK_TITLE
    );
    if (existing) {
      return { book: existing, created: false };
    }

    const { book, problems } = buildDemoSeedData(new Date());
    book.sortOrder = allBooks.length;

    await db.books.add(book);
    await db.problems.bulkAdd(problems);
    return { book, created: true };
  });
}
