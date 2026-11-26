import { addDays, getTodayDateStr } from "@/lib/date";
import type { Book, Problem, ReviewLog, ReviewMode, ReviewResult } from "@/types/models";

export interface ReviewModeConfig {
  id: ReviewMode;
  label: string;
  shortLabel: string;
  icon: string;
  intervals: readonly number[];
  defaultGraduationStreak: number;
  description: string;
  recommended?: boolean;
}

export const REVIEW_MODES: Record<ReviewMode, ReviewModeConfig> = {
  daily: {
    id: "daily",
    label: "短期集中（毎日）",
    shortLabel: "短期集中",
    icon: "⚡",
    intervals: [1, 1, 1, 1, 1],
    defaultGraduationStreak: 2,
    description: "翌日すぐ再テスト。単語帳・試験直前の追い込み向け",
  },
  forgetting_curve: {
    id: "forgetting_curve",
    label: "忘却曲線（標準）",
    shortLabel: "忘却曲線",
    icon: "📈",
    intervals: [1, 3, 7, 14, 30],
    defaultGraduationStreak: 3,
    description: "1→3→7→14→30日。問題集全般に使える王道サイクル",
    recommended: true,
  },
  long_term: {
    id: "long_term",
    label: "じっくり長期",
    shortLabel: "長期定着",
    icon: "🏔️",
    intervals: [1, 4, 10, 21, 45],
    defaultGraduationStreak: 4,
    description: "1→4→10→21→45日。試験2〜3ヶ月前からの長期定着向け",
  },
};

export const REVIEW_MODE_LIST: readonly ReviewModeConfig[] = [
  REVIEW_MODES.forgetting_curve,
  REVIEW_MODES.daily,
  REVIEW_MODES.long_term,
];

/**
 * 指定モード・連続正解回数に対応する次回復習間隔（日数）を返す。
 * streak=0（ミス直後）は intervals[0]、streak=1（1回目正解後）は intervals[1] を参照する。
 */
export function getIntervalDaysForStreak(mode: ReviewMode, streak: number): number {
  const { intervals } = REVIEW_MODES[mode];
  const safeIndex = Math.max(0, Math.min(streak, intervals.length - 1));
  return intervals[safeIndex];
}

/**
 * 「○ 解けた」ボタンの下に表示する次回予定プレビュー文言を返す。
 */
export function getCorrectButtonPreview(problem: Problem, book: Book): string {
  const nextStreak = problem.streak + 1;
  if (nextStreak >= book.graduationStreak) {
    return "これで卒業！🎉";
  }
  const days = getIntervalDaysForStreak(book.mode, nextStreak);
  return `次は${days}日後`;
}

/**
 * 「× まだ」ボタンの下に表示する次回予定プレビュー文言を返す。
 */
export function getWrongButtonPreview(book: Book): string {
  const days = getIntervalDaysForStreak(book.mode, 0);
  return days === 1 ? "明日もう1回" : `${days}日後にもう1回`;
}

export interface ApplyReviewOutcome {
  updatedProblem: Problem;
  log: ReviewLog;
  graduated: boolean;
}

/**
 * 復習時の回答（○/×）を純粋関数として適用し、更新後の Problem と ReviewLog を返す。
 */
export function applyReviewAnswer(
  problem: Problem,
  book: Book,
  result: ReviewResult,
  now: Date = new Date(),
  logId: string = crypto.randomUUID()
): ApplyReviewOutcome {
  const todayStr = getTodayDateStr(now);
  const nowIso = now.toISOString();
  const streakBefore = problem.streak;

  if (result === "wrong") {
    const intervalDays = getIntervalDaysForStreak(book.mode, 0);
    const updatedProblem: Problem = {
      ...problem,
      status: "active",
      streak: 0,
      wrongCount: problem.wrongCount + 1,
      reviewCount: problem.reviewCount + 1,
      nextReviewDate: addDays(todayStr, intervalDays),
      lastReviewedAt: nowIso,
      graduatedAt: null,
      updatedAt: nowIso,
    };
    const log: ReviewLog = {
      id: logId,
      bookId: book.id,
      problemId: problem.id,
      problemNumber: problem.number,
      result: "wrong",
      streakBefore,
      streakAfter: 0,
      graduated: false,
      reviewedAt: nowIso,
      reviewDate: todayStr,
    };
    return { updatedProblem, log, graduated: false };
  }

  const nextStreak = problem.streak + 1;
  const graduated = nextStreak >= book.graduationStreak;

  const updatedProblem: Problem = {
    ...problem,
    status: graduated ? "graduated" : "active",
    streak: nextStreak,
    reviewCount: problem.reviewCount + 1,
    nextReviewDate: graduated
      ? null
      : addDays(todayStr, getIntervalDaysForStreak(book.mode, nextStreak)),
    lastReviewedAt: nowIso,
    graduatedAt: graduated ? nowIso : null,
    updatedAt: nowIso,
  };

  const log: ReviewLog = {
    id: logId,
    bookId: book.id,
    problemId: problem.id,
    problemNumber: problem.number,
    result: "correct",
    streakBefore,
    streakAfter: nextStreak,
    graduated,
    reviewedAt: nowIso,
    reviewDate: todayStr,
  };

  return { updatedProblem, log, graduated };
}

export interface BookDailyQueueResult {
  /** 本日これから復習するキュー（1日上限スライス適用済み） */
  queue: Problem[];
  /** 上限適用前に期限が来ている全件数 */
  totalDue: number;
  /** 上限により翌日以降へスライドした件数 */
  overflowCount: number;
  /** 上限適用後の残枠（無制限時は Infinity） */
  remainingCap: number;
}

/**
 * 1冊分の「今日の復習キュー」を生成する。
 * 優先順: nextReviewDate 昇順 -> streak 昇順（苦手な問題優先） -> number 昇順
 */
export function buildBookDailyQueue(
  book: Book,
  problems: readonly Problem[],
  reviewedTodayCount: number,
  todayStr: string = getTodayDateStr(),
  ignoreDailyLimit: boolean = false
): BookDailyQueueResult {
  const dueProblems = problems
    .filter(
      (p) =>
        p.deletedAt === null &&
        p.bookId === book.id &&
        p.status === "active" &&
        p.nextReviewDate !== null &&
        p.nextReviewDate <= todayStr
    )
    .sort((a, b) => {
      const dateCompare = (a.nextReviewDate ?? "").localeCompare(b.nextReviewDate ?? "");
      if (dateCompare !== 0) return dateCompare;
      if (a.streak !== b.streak) return a.streak - b.streak;
      return a.number - b.number;
    });

  const totalDue = dueProblems.length;
  if (ignoreDailyLimit || book.dailyLimit <= 0) {
    return {
      queue: dueProblems,
      totalDue,
      overflowCount: 0,
      remainingCap: Infinity,
    };
  }

  const remainingCap = Math.max(0, book.dailyLimit - reviewedTodayCount);
  const queue = dueProblems.slice(0, remainingCap);
  return {
    queue,
    totalDue,
    overflowCount: Math.max(0, totalDue - queue.length),
    remainingCap,
  };
}

export interface BookmarkProgress {
  totalCount: number;
  doneCount: number;
  percent: number;
  nextNumber: number | null;
  isCompleted: boolean;
}

/**
 * しおり（新規でどこまで解いたか）から進捗率と次回開始番号を計算する。
 */
export function computeBookmarkProgress(book: Book): BookmarkProgress {
  const totalCount = Math.max(1, book.endNumber - book.startNumber + 1);
  if (book.bookmarkNumber === null || book.bookmarkNumber < book.startNumber) {
    return {
      totalCount,
      doneCount: 0,
      percent: 0,
      nextNumber: book.startNumber,
      isCompleted: false,
    };
  }
  const clampedBookmark = Math.min(book.bookmarkNumber, book.endNumber);
  const doneCount = clampedBookmark - book.startNumber + 1;
  const percent = Math.min(100, Math.round((doneCount / totalCount) * 100));
  const isCompleted = clampedBookmark >= book.endNumber;
  return {
    totalCount,
    doneCount,
    percent,
    nextNumber: isCompleted ? null : clampedBookmark + 1,
    isCompleted,
  };
}
