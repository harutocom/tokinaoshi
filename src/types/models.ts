export type ReviewMode = "daily" | "forgetting_curve" | "long_term";

export type ProblemStatus = "active" | "graduated";

export type ReviewResult = "correct" | "wrong";

export interface Book {
  id: string;
  title: string;
  startNumber: number;
  endNumber: number;
  mode: ReviewMode;
  graduationStreak: number;
  /** 1日の復習上限。0 の場合は無制限 */
  dailyLimit: number;
  /** 新規で解いた現在地（しおり）。未設定は null */
  bookmarkNumber: number | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface Problem {
  id: string;
  bookId: string;
  number: number;
  status: ProblemStatus;
  streak: number;
  wrongCount: number;
  reviewCount: number;
  /** 次回復習日（ローカルタイムゾーン基準の YYYY-MM-DD）。卒業済みは null */
  nextReviewDate: string | null;
  lastReviewedAt: string | null;
  graduatedAt: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface ReviewLog {
  id: string;
  bookId: string;
  problemId: string;
  problemNumber: number;
  result: ReviewResult;
  streakBefore: number;
  streakAfter: number;
  graduated: boolean;
  reviewedAt: string;
  /** 集計用のローカルカレンダー日付 YYYY-MM-DD */
  reviewDate: string;
}

export interface BackupPayload {
  app: "tokinaoshi";
  version: 1;
  exportedAt: string;
  data: {
    books: Book[];
    problems: Problem[];
    reviewLogs: ReviewLog[];
  };
}
