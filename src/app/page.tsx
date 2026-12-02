"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Bookmark,
  CheckCircle2,
  Grid3X3,
  Play,
  Plus,
  Settings,
  Sparkles,
} from "lucide-react";
import { BookFormSheet } from "@/components/BookFormSheet";
import { SettingsSheet } from "@/components/SettingsSheet";
import { getTodayDateStr } from "@/lib/date";
import { db } from "@/lib/db";
import {
  REVIEW_MODES,
  buildBookDailyQueue,
  computeBookmarkProgress,
} from "@/lib/scheduler";
import type { Book, Problem, ReviewLog } from "@/types/models";

interface BookSummary {
  book: Book;
  queueCount: number;
  overflowCount: number;
  activeCount: number;
  graduatedCount: number;
  progress: ReturnType<typeof computeBookmarkProgress>;
}

export default function HomePage() {
  const [showAddBook, setShowAddBook] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const snapshot = useLiveQuery(async () => {
    const todayStr = getTodayDateStr();
    const [books, problems, todayLogs] = await Promise.all([
      db.books.orderBy("sortOrder").toArray(),
      db.problems.toArray(),
      db.reviewLogs.where("reviewDate").equals(todayStr).toArray(),
    ]);
    return {
      books: books.filter((b) => b.deletedAt === null),
      problems: problems.filter((p) => p.deletedAt === null),
      todayLogs,
      todayStr,
    };
  }, []);

  const summary = useMemo(() => {
    if (!snapshot) return null;
    const { todayStr } = snapshot;

    const problemsByBook = new Map<string, Problem[]>();
    for (const p of snapshot.problems) {
      const list = problemsByBook.get(p.bookId) ?? [];
      list.push(p);
      problemsByBook.set(p.bookId, list);
    }

    const reviewedCountByBook = new Map<string, number>();
    for (const log of snapshot.todayLogs as ReviewLog[]) {
      reviewedCountByBook.set(
        log.bookId,
        (reviewedCountByBook.get(log.bookId) ?? 0) + 1
      );
    }

    let totalQueue = 0;
    let totalOverflow = 0;
    let totalGraduated = 0;

    const items: BookSummary[] = snapshot.books.map((book) => {
      const bookProblems = problemsByBook.get(book.id) ?? [];
      const reviewedToday = reviewedCountByBook.get(book.id) ?? 0;
      const daily = buildBookDailyQueue(book, bookProblems, reviewedToday, todayStr);

      let activeCount = 0;
      let graduatedCount = 0;
      for (const p of bookProblems) {
        if (p.status === "active") activeCount++;
        else if (p.status === "graduated") graduatedCount++;
      }

      totalQueue += daily.queue.length;
      totalOverflow += daily.overflowCount;
      totalGraduated += graduatedCount;

      return {
        book,
        queueCount: daily.queue.length,
        overflowCount: daily.overflowCount,
        activeCount,
        graduatedCount,
        progress: computeBookmarkProgress(book),
      };
    });

    return {
      items,
      totalQueue,
      totalOverflow,
      totalGraduated,
      reviewedTodayTotal: snapshot.todayLogs.length,
    };
  }, [snapshot]);

  return (
    <div className="flex flex-1 flex-col pb-10">
      {/* ヘッダー */}
      <header className="pt-safe sticky top-0 z-20 border-b border-slate-200/70 bg-[#F8FAFC]/90 px-4 py-3 backdrop-blur-md">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-slate-900">
                トキナオシ
              </h1>
              <p className="text-[11px] font-medium text-slate-500">
                問題番号だけの自動復習帳
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowSettings(true)}
            aria-label="設定を開く"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-2xs hover:bg-slate-50"
          >
            <Settings className="h-5 w-5" />
          </button>
        </div>
      </header>

      <main className="flex-1 space-y-6 px-4 pt-5">
        {!summary ? (
          <div className="space-y-4">
            <div className="h-40 animate-pulse rounded-3xl bg-slate-200/70" />
            <div className="h-36 animate-pulse rounded-2xl bg-slate-200/60" />
          </div>
        ) : summary.items.length === 0 ? (
          /* 初回オンボーディング */
          <section className="rounded-3xl border border-blue-100 bg-white p-6 text-center shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <Sparkles className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-xl font-extrabold text-slate-900">
              まずは1冊、登録してみよう
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              問題文や写真はいりません。紙やPDFの問題集で間違えた
              <span className="font-bold text-slate-800">「番号だけ」</span>
              を1タップで記録すると、忘却曲線に合わせて今日やる問題を出してくれます。
            </p>
            <button
              type="button"
              onClick={() => setShowAddBook(true)}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.99]"
            >
              <Plus className="h-5 w-5" />
              最初の教材を登録する
            </button>
          </section>
        ) : (
          <>
            {/* 今日の復習ヒーローカード */}
            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-700 p-5 text-white shadow-md">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-bold tracking-wider text-blue-100 uppercase">
                    今日の復習キュー
                  </p>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="font-display text-4xl font-extrabold tabular-nums">
                      {summary.totalQueue}
                    </span>
                    <span className="text-base font-bold text-blue-100">問</span>
                  </div>
                </div>
                {summary.reviewedTodayTotal > 0 && (
                  <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">
                    今日 {summary.reviewedTodayTotal}問 解いた
                  </span>
                )}
              </div>

              {summary.totalOverflow > 0 && (
                <p className="mt-2 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-medium text-blue-50">
                  ※ ほかに {summary.totalOverflow}問 ありますが、1日の上限に合わせて明日以降へ自動スライドされています
                </p>
              )}

              {summary.totalQueue > 0 ? (
                <Link
                  href="/review"
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-white py-3.5 text-base font-extrabold text-blue-700 shadow-sm transition hover:bg-blue-50 active:scale-[0.99]"
                >
                  <Play className="h-5 w-5 fill-current" />
                  今日の復習をはじめる
                </Link>
              ) : (
                <div className="mt-4 rounded-2xl bg-white/15 px-4 py-3 text-sm font-semibold text-white">
                  {summary.totalOverflow > 0 ? (
                    <div className="flex items-center justify-between gap-2">
                      <span>今日の上限分は完了しました！</span>
                      <Link
                        href="/review?ignoreLimit=1"
                        className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-blue-700"
                      >
                        続きも解く
                      </Link>
                    </div>
                  ) : (
                    <span>
                      今日の復習はゼロです！教材から新しく間違えた番号（×）を登録できます。
                    </span>
                  )}
                </div>
              )}
            </section>

            {/* 教材一覧 */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-700">
                  教材一覧（{summary.items.length}冊）
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAddBook(true)}
                  className="inline-flex items-center gap-1 rounded-xl bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-100"
                >
                  <Plus className="h-4 w-4" />
                  教材を追加
                </button>
              </div>

              <div className="space-y-3">
                {summary.items.map(
                  ({
                    book,
                    queueCount,
                    overflowCount,
                    activeCount,
                    graduatedCount,
                    progress,
                  }) => {
                    const modeCfg = REVIEW_MODES[book.mode];
                    return (
                      <article
                        key={book.id}
                        className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="truncate text-base font-extrabold text-slate-900">
                              {book.title}
                            </h3>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {book.sections && book.sections.length > 0
                                ? `${book.sections.length}章・全${progress.totalCount}問`
                                : `No.${book.startNumber}〜${book.endNumber}`}{" "}
                              ・ {book.graduationStreak}連続○で卒業
                            </p>
                          </div>
                          <span className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700">
                            {modeCfg.icon} {modeCfg.shortLabel}
                          </span>
                        </div>

                        {/* しおり進捗バー */}
                        <div className="mt-3 rounded-xl bg-slate-50 p-2.5">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="inline-flex min-w-0 items-center gap-1 truncate font-semibold text-slate-700">
                              <Bookmark className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                              <span className="truncate">
                                {progress.bookmarkLabel
                                  ? `しおり ${progress.bookmarkLabel}（${progress.percent}%）`
                                  : `しおり未設定（全${progress.totalCount}問）`}
                              </span>
                            </span>
                            <span className="shrink-0 font-bold text-blue-700">
                              {progress.isCompleted
                                ? "1周完了 🎉"
                                : `次: ${progress.nextLabel}`}
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                            <div
                              className="h-full rounded-full bg-blue-600 transition-all"
                              style={{ width: `${progress.percent}%` }}
                            />
                          </div>
                        </div>

                        {/* ステータス指標 */}
                        <div className="mt-3 grid grid-cols-3 divide-x divide-slate-100 text-center">
                          <div>
                            <div className="text-[11px] text-slate-500">今日</div>
                            <div className="font-display text-base font-bold tabular-nums text-blue-600">
                              {queueCount}
                              {overflowCount > 0 && (
                                <span className="ml-0.5 text-[11px] font-medium text-slate-400">
                                  (+{overflowCount})
                                </span>
                              )}
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] text-slate-500">復習中×</div>
                            <div className="font-display text-base font-bold tabular-nums text-rose-600">
                              {activeCount}
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] text-slate-500">卒業✓</div>
                            <div className="font-display text-base font-bold tabular-nums text-emerald-600">
                              {graduatedCount}
                            </div>
                          </div>
                        </div>

                        {/* アクションボタン */}
                        <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                          <Link
                            href={`/books/${book.id}`}
                            className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-bold text-slate-800 transition hover:bg-slate-50 active:scale-[0.99]"
                          >
                            <Grid3X3 className="h-4 w-4 text-rose-500" />
                            × を登録
                          </Link>
                          {queueCount > 0 ? (
                            <Link
                              href={`/review?bookId=${book.id}`}
                              className="flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-2.5 text-sm font-bold text-white shadow-2xs transition hover:bg-blue-700 active:scale-[0.99]"
                            >
                              <Play className="h-4 w-4 fill-current" />
                              復習 ({queueCount})
                            </Link>
                          ) : (
                            <div className="flex items-center justify-center rounded-xl bg-slate-100 py-2.5 text-sm font-semibold text-slate-400">
                              今日の復習なし
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  }
                )}
              </div>
            </section>
          </>
        )}
      </main>

      <BookFormSheet
        open={showAddBook}
        onClose={() => setShowAddBook(false)}
      />
      <SettingsSheet
        open={showSettings}
        onClose={() => setShowSettings(false)}
      />
    </div>
  );
}
