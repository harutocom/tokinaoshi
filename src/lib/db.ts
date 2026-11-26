import Dexie, { type Table } from "dexie";
import { addDays, getTodayDateStr } from "@/lib/date";
import { applyReviewAnswer, getIntervalDaysForStreak } from "@/lib/scheduler";
import type { Book, Problem, ReviewLog, ReviewMode, ReviewResult } from "@/types/models";

class TokinaoshiDB extends Dexie {
  books!: Table<Book, string>;
  problems!: Table<Problem, string>;
  reviewLogs!: Table<ReviewLog, string>;

  constructor() {
    super("tokinaoshi_db");
    this.version(1).stores({
      books: "id, sortOrder, deletedAt, updatedAt",
      problems: "id, bookId, [bookId+number], status, nextReviewDate, deletedAt, updatedAt",
      reviewLogs: "id, bookId, problemId, reviewDate, reviewedAt",
    });
  }
}

export const db = new TokinaoshiDB();

function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export interface BookInput {
  title: string;
  startNumber: number;
  endNumber: number;
  mode: ReviewMode;
  graduationStreak: number;
  dailyLimit: number;
}

export async function createBook(input: BookInput): Promise<Book> {
  const nowIso = new Date().toISOString();
  const existingCount = await db.books.count();
  const book: Book = {
    id: createId(),
    title: input.title.trim(),
    startNumber: input.startNumber,
    endNumber: input.endNumber,
    mode: input.mode,
    graduationStreak: input.graduationStreak,
    dailyLimit: input.dailyLimit,
    bookmarkNumber: null,
    sortOrder: existingCount,
    createdAt: nowIso,
    updatedAt: nowIso,
    deletedAt: null,
  };
  await db.books.add(book);
  return book;
}

export async function updateBook(
  bookId: string,
  patch: Partial<Omit<Book, "id" | "createdAt">>
): Promise<void> {
  const nowIso = new Date().toISOString();
  await db.books.update(bookId, {
    ...patch,
    updatedAt: nowIso,
  });
}

export async function softDeleteBook(bookId: string): Promise<void> {
  const nowIso = new Date().toISOString();
  await db.transaction("rw", db.books, db.problems, async () => {
    await db.books.update(bookId, {
      deletedAt: nowIso,
      updatedAt: nowIso,
    });
    const bookProblems = await db.problems.where("bookId").equals(bookId).toArray();
    const updated = bookProblems
      .filter((p) => p.deletedAt === null)
      .map((p) => ({
        ...p,
        deletedAt: nowIso,
        updatedAt: nowIso,
      }));
    if (updated.length > 0) {
      await db.problems.bulkPut(updated);
    }
  });
}

export async function updateBookmark(
  bookId: string,
  bookmarkNumber: number | null
): Promise<void> {
  await updateBook(bookId, { bookmarkNumber });
}

export interface GridMutationResult {
  previousProblem: Problem | null;
  currentProblem: Problem;
}

/**
 * 問題番号を「× 復習中」として登録（または卒業済み・削除済みから再登録）する。
 * 次回復習日は翌日にセットされる。
 */
export async function markProblemWrong(
  book: Book,
  problemNumber: number,
  now: Date = new Date()
): Promise<GridMutationResult> {
  const nowIso = now.toISOString();
  const todayStr = getTodayDateStr(now);
  const nextReviewDate = addDays(todayStr, getIntervalDaysForStreak(book.mode, 0));

  const existing = await db.problems
    .where("[bookId+number]")
    .equals([book.id, problemNumber])
    .first();

  if (existing) {
    const previousProblem = { ...existing };
    const updated: Problem = {
      ...existing,
      status: "active",
      streak: 0,
      wrongCount: existing.wrongCount + 1,
      nextReviewDate,
      graduatedAt: null,
      deletedAt: null,
      updatedAt: nowIso,
    };
    await db.problems.put(updated);
    return { previousProblem, currentProblem: updated };
  }

  const created: Problem = {
    id: createId(),
    bookId: book.id,
    number: problemNumber,
    status: "active",
    streak: 0,
    wrongCount: 1,
    reviewCount: 0,
    nextReviewDate,
    lastReviewedAt: null,
    graduatedAt: null,
    createdAt: nowIso,
    updatedAt: nowIso,
    deletedAt: null,
  };
  await db.problems.add(created);
  return { previousProblem: null, currentProblem: created };
}

/**
 * グリッド上での誤登録を論理削除して解除する。Undo用に直前状態を返す。
 */
export async function unmarkProblemWrong(problem: Problem): Promise<Problem> {
  const previousProblem = { ...problem };
  const nowIso = new Date().toISOString();
  await db.problems.update(problem.id, {
    deletedAt: nowIso,
    updatedAt: nowIso,
  });
  return previousProblem;
}

/**
 * グリッド上の操作を1手前に戻す。
 */
export async function restoreProblemSnapshot(
  previousProblem: Problem | null,
  createdProblemId?: string
): Promise<void> {
  if (previousProblem) {
    await db.problems.put(previousProblem);
  } else if (createdProblemId) {
    await db.problems.delete(createdProblemId);
  }
}

export interface RecordedReviewResult {
  previousProblem: Problem;
  updatedProblem: Problem;
  log: ReviewLog;
  graduated: boolean;
}

/**
 * 復習画面での回答をトランザクションで保存する。
 */
export async function recordReviewAnswer(
  problem: Problem,
  book: Book,
  result: ReviewResult,
  now: Date = new Date()
): Promise<RecordedReviewResult> {
  const previousProblem = { ...problem };
  const outcome = applyReviewAnswer(problem, book, result, now, createId());

  await db.transaction("rw", db.problems, db.reviewLogs, async () => {
    await db.problems.put(outcome.updatedProblem);
    await db.reviewLogs.add(outcome.log);
  });

  return {
    previousProblem,
    updatedProblem: outcome.updatedProblem,
    log: outcome.log,
    graduated: outcome.graduated,
  };
}

/**
 * 復習画面での直前の回答（1つ戻す）をトランザクションで完全復元する。
 */
export async function undoReviewAnswer(
  previousProblem: Problem,
  logId: string
): Promise<void> {
  await db.transaction("rw", db.problems, db.reviewLogs, async () => {
    await db.problems.put(previousProblem);
    await db.reviewLogs.delete(logId);
  });
}
