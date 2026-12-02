import { db } from "@/lib/db";
import type { BackupPayload, Book, Problem, ReviewLog } from "@/types/models";

const VALID_MODES = new Set(["daily", "forgetting_curve", "long_term"]);
const VALID_STATUSES = new Set(["active", "graduated"]);
const VALID_RESULTS = new Set(["correct", "wrong"]);

export function createBackupPayload(
  books: Book[],
  problems: Problem[],
  reviewLogs: ReviewLog[],
  now: Date = new Date()
): BackupPayload {
  return {
    app: "tokinaoshi",
    version: 1,
    exportedAt: now.toISOString(),
    data: {
      books,
      problems,
      reviewLogs,
    },
  };
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateBook(item: unknown, index: number): Book {
  if (!isObjectRecord(item)) {
    throw new Error(`教材データ(${index + 1}件目)の形式が不正です`);
  }
  if (
    typeof item.id !== "string" ||
    typeof item.title !== "string" ||
    typeof item.startNumber !== "number" ||
    typeof item.endNumber !== "number" ||
    typeof item.mode !== "string" ||
    !VALID_MODES.has(item.mode) ||
    typeof item.graduationStreak !== "number" ||
    typeof item.dailyLimit !== "number"
  ) {
    throw new Error(`教材データ(${index + 1}件目)に必須項目の欠落または不正な値があります`);
  }
  if (item.sections !== undefined) {
    if (!Array.isArray(item.sections)) {
      throw new Error(`教材データ(${index + 1}件目)の章データの形式が不正です`);
    }
    for (const sec of item.sections) {
      if (
        !isObjectRecord(sec) ||
        typeof sec.id !== "string" ||
        typeof sec.title !== "string" ||
        typeof sec.startNumber !== "number" ||
        typeof sec.endNumber !== "number"
      ) {
        throw new Error(`教材データ(${index + 1}件目)の章定義が不正です`);
      }
    }
  }
  return item as unknown as Book;
}

function validateProblem(item: unknown, index: number): Problem {
  if (!isObjectRecord(item)) {
    throw new Error(`問題データ(${index + 1}件目)の形式が不正です`);
  }
  if (
    typeof item.id !== "string" ||
    typeof item.bookId !== "string" ||
    typeof item.number !== "number" ||
    typeof item.status !== "string" ||
    !VALID_STATUSES.has(item.status) ||
    typeof item.streak !== "number"
  ) {
    throw new Error(`問題データ(${index + 1}件目)に必須項目の欠落または不正な値があります`);
  }
  return item as unknown as Problem;
}

function validateReviewLog(item: unknown, index: number): ReviewLog {
  if (!isObjectRecord(item)) {
    throw new Error(`復習履歴(${index + 1}件目)の形式が不正です`);
  }
  if (
    typeof item.id !== "string" ||
    typeof item.bookId !== "string" ||
    typeof item.problemId !== "string" ||
    typeof item.result !== "string" ||
    !VALID_RESULTS.has(item.result) ||
    typeof item.reviewDate !== "string"
  ) {
    throw new Error(`復習履歴(${index + 1}件目)に必須項目の欠落または不正な値があります`);
  }
  return item as unknown as ReviewLog;
}

/**
 * バックアップJSON文字列を検証・パースして返す。
 */
export function parseBackupJson(rawText: string): BackupPayload {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error("JSONファイルの構文が正しくありません");
  }

  if (!isObjectRecord(parsed) || parsed.app !== "tokinaoshi" || parsed.version !== 1) {
    throw new Error("トキナオシのバックアップファイルではありません");
  }
  if (!isObjectRecord(parsed.data)) {
    throw new Error("バックアップデータの構造が不正です");
  }

  const { books, problems, reviewLogs } = parsed.data;
  if (!Array.isArray(books) || !Array.isArray(problems) || !Array.isArray(reviewLogs)) {
    throw new Error("books / problems / reviewLogs の配列が不足しています");
  }

  return {
    app: "tokinaoshi",
    version: 1,
    exportedAt: typeof parsed.exportedAt === "string" ? parsed.exportedAt : new Date().toISOString(),
    data: {
      books: books.map(validateBook),
      problems: problems.map(validateProblem),
      reviewLogs: reviewLogs.map(validateReviewLog),
    },
  };
}

export async function exportAllDataAsPayload(): Promise<BackupPayload> {
  const [books, problems, reviewLogs] = await Promise.all([
    db.books.toArray(),
    db.problems.toArray(),
    db.reviewLogs.toArray(),
  ]);
  return createBackupPayload(books, problems, reviewLogs);
}

export async function restoreFromBackupPayload(payload: BackupPayload): Promise<void> {
  await db.transaction("rw", db.books, db.problems, db.reviewLogs, async () => {
    await Promise.all([
      db.books.clear(),
      db.problems.clear(),
      db.reviewLogs.clear(),
    ]);
    if (payload.data.books.length > 0) {
      await db.books.bulkPut(payload.data.books);
    }
    if (payload.data.problems.length > 0) {
      await db.problems.bulkPut(payload.data.problems);
    }
    if (payload.data.reviewLogs.length > 0) {
      await db.reviewLogs.bulkPut(payload.data.reviewLogs);
    }
  });
}
