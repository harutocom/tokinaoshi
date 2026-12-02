export type ReviewMode = "daily" | "forgetting_curve" | "long_term";

export type ProblemStatus = "active" | "graduated";

export type ReviewResult = "correct" | "wrong";

export interface BookSection {
  id: string;
  title: string;
  startNumber: number;
  endNumber: number;
}

export interface Book {
  id: string;
  title: string;
  startNumber: number;
  endNumber: number;
  /** 章分け教材の場合のセクション一覧。未設定・空配列なら通し番号のみ */
  sections?: BookSection[];
  mode: ReviewMode;
  graduationStreak: number;
  /** 1日の復習上限。0 の場合は無制限 */
  dailyLimit: number;
  /** 新規で解いた現在地（しおり）。未設定は null */
  bookmarkNumber: number | null;
  /** 章分け教材でのしおり対象セクションID */
  bookmarkSectionId?: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface Problem {
  id: string;
  bookId: string;
  /** 章分け教材の場合のセクションID */
  sectionId?: string | null;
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
  sectionId?: string | null;
  sectionTitle?: string | null;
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
