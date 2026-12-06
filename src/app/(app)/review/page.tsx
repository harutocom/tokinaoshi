"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import confetti from "canvas-confetti";
import {
  ArrowLeft,
  Award,
  Check,
  RotateCcw,
  Share2,
  SkipForward,
  Sparkles,
  X,
} from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { formatRelativeDays, getTodayDateStr } from "@/lib/date";
import { db, recordReviewAnswer, undoReviewAnswer } from "@/lib/db";
import {
  REVIEW_MODES,
  buildBookDailyQueue,
  getCorrectButtonPreview,
  getSectionTitle,
  getWrongButtonPreview,
} from "@/lib/scheduler";
import { buildReviewShareUrl } from "@/lib/share";
import type { Book, Problem, ReviewResult } from "@/types/models";

interface QueueItem {
  problem: Problem;
  book: Book;
}

interface UndoEntry {
  item: QueueItem;
  previousProblem: Problem;
  logId: string;
  wasGraduated: boolean;
  wasResult: ReviewResult;
}

function ReviewSessionContent() {
  const searchParams = useSearchParams();
  const bookIdParam = searchParams.get("bookId");
  const ignoreLimitParam = searchParams.get("ignoreLimit") === "1";

  const [loading, setLoading] = useState(true);
  const [ignoreLimit, setIgnoreLimit] = useState(ignoreLimitParam);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [totalInitialCount, setTotalInitialCount] = useState(0);
  const [overflowRemaining, setOverflowRemaining] = useState(0);
  const [scopeTitle, setScopeTitle] = useState("今日の復習");
  const [todayStr, setTodayStr] = useState("");

  const [undoStack, setUndoStack] = useState<UndoEntry[]>([]);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [graduatedCount, setGraduatedCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [celebrationText, setCelebrationText] = useState<string | null>(null);
  const celebrationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadQueue = useCallback(
    async (bypassLimit: boolean) => {
      try {
        const currentTodayStr = getTodayDateStr();
        setTodayStr(currentTodayStr);
        const [allBooks, allProblems, todayLogs] = await Promise.all([
          db.books.orderBy("sortOrder").toArray(),
          db.problems.toArray(),
          db.reviewLogs.where("reviewDate").equals(currentTodayStr).toArray(),
        ]);

        const activeBooks = allBooks.filter(
          (b) => b.deletedAt === null && (!bookIdParam || b.id === bookIdParam)
        );
        const activeProblems = allProblems.filter((p) => p.deletedAt === null);

        if (bookIdParam && activeBooks.length === 1) {
          setScopeTitle(activeBooks[0].title);
        } else {
          setScopeTitle("今日の復習");
        }

        const builtQueue: QueueItem[] = [];
        let overflowSum = 0;

        for (const book of activeBooks) {
          const bookProblems = activeProblems.filter((p) => p.bookId === book.id);
          const reviewedToday = todayLogs.filter((l) => l.bookId === book.id).length;
          const res = buildBookDailyQueue(
            book,
            bookProblems,
            reviewedToday,
            currentTodayStr,
            bypassLimit
          );
          for (const problem of res.queue) {
            builtQueue.push({ problem, book });
          }
          overflowSum += res.overflowCount;
        }

        setQueue(builtQueue);
        setTotalInitialCount(builtQueue.length);
        setOverflowRemaining(overflowSum);
        setUndoStack([]);
        setCorrectCount(0);
        setWrongCount(0);
        setGraduatedCount(0);
        if (builtQueue.length > 0) {
          trackEvent("review_session_started", {
            queue_count: builtQueue.length,
            scope: bookIdParam ? "book" : "all",
          });
        }
      } finally {
        setLoading(false);
      }
    },
    [bookIdParam]
  );

  useEffect(() => {
    void loadQueue(ignoreLimit);
  }, [loadQueue, ignoreLimit]);

  useEffect(() => {
    return () => {
      if (celebrationTimerRef.current) clearTimeout(celebrationTimerRef.current);
    };
  }, []);

  const currentItem = queue[0] ?? null;
  const completedCount = undoStack.length;
  const progressPercent =
    totalInitialCount > 0
      ? Math.min(100, Math.round((completedCount / totalInitialCount) * 100))
      : 0;

  const triggerCelebration = useCallback((problemNumber: number) => {
    if (celebrationTimerRef.current) clearTimeout(celebrationTimerRef.current);
    setCelebrationText(`🎉 No.${problemNumber} を卒業しました！`);
    celebrationTimerRef.current = setTimeout(() => {
      setCelebrationText(null);
    }, 2200);

    try {
      confetti({
        particleCount: 55,
        spread: 65,
        origin: { y: 0.7 },
      });
    } catch {
      // テスト環境やアニメーション無効環境では無視
    }
  }, []);

  const handleAnswer = useCallback(
    async (result: ReviewResult) => {
      if (!currentItem || busy) return;
      setBusy(true);
      try {
        const recorded = await recordReviewAnswer(
          currentItem.problem,
          currentItem.book,
          result
        );

        const nextCompletedCount = undoStack.length + 1;
        const nextCorrectCount =
          correctCount + (result === "correct" ? 1 : 0);
        const nextWrongCount = wrongCount + (result === "wrong" ? 1 : 0);
        const nextGraduatedCount =
          graduatedCount + (result === "correct" && recorded.graduated ? 1 : 0);

        trackEvent("review_answer_recorded", {
          result,
          graduated: result === "correct" && recorded.graduated,
        });
        if (queue.length === 1) {
          trackEvent("review_session_completed", {
            completed_count: nextCompletedCount,
            correct_count: nextCorrectCount,
            wrong_count: nextWrongCount,
            graduated_count: nextGraduatedCount,
          });
        }

        setUndoStack((prev) => [
          ...prev,
          {
            item: currentItem,
            previousProblem: recorded.previousProblem,
            logId: recorded.log.id,
            wasGraduated: recorded.graduated,
            wasResult: result,
          },
        ]);
        setQueue((prev) => prev.slice(1));

        if (result === "correct") {
          setCorrectCount((c) => c + 1);
          if (recorded.graduated) {
            setGraduatedCount((c) => c + 1);
            triggerCelebration(currentItem.problem.number);
          }
        } else {
          setWrongCount((c) => c + 1);
        }
      } finally {
        setBusy(false);
      }
    },
    [
      currentItem,
      busy,
      triggerCelebration,
      queue.length,
      undoStack.length,
      correctCount,
      wrongCount,
      graduatedCount,
    ]
  );

  const handleUndo = useCallback(async () => {
    if (undoStack.length === 0 || busy) return;
    setBusy(true);
    try {
      const last = undoStack[undoStack.length - 1];
      await undoReviewAnswer(last.previousProblem, last.logId);

      setUndoStack((prev) => prev.slice(0, -1));
      setQueue((prev) => [
        { problem: last.previousProblem, book: last.item.book },
        ...prev,
      ]);

      if (last.wasResult === "correct") {
        setCorrectCount((c) => Math.max(0, c - 1));
        if (last.wasGraduated) {
          setGraduatedCount((c) => Math.max(0, c - 1));
        }
      } else {
        setWrongCount((c) => Math.max(0, c - 1));
      }
      setCelebrationText(null);
    } finally {
      setBusy(false);
    }
  }, [undoStack, busy]);

  const handleSkip = useCallback(() => {
    if (queue.length <= 1 || busy) return;
    setQueue((prev) => [...prev.slice(1), prev[0]]);
  }, [queue.length, busy]);

  // PC/iPad 向けキーボードショートカット
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!currentItem || busy) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === "ArrowLeft" || e.key === "x" || e.key === "X") {
        e.preventDefault();
        handleAnswer("wrong");
      } else if (
        e.key === "ArrowRight" ||
        e.key === "o" ||
        e.key === "O" ||
        e.key === " "
      ) {
        e.preventDefault();
        handleAnswer("correct");
      } else if (e.key === "z" || e.key === "Z") {
        e.preventDefault();
        handleUndo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentItem, busy, handleAnswer, handleUndo]);

  if (loading) {
    return (
      <div className="flex flex-1 flex-col p-4">
        <div className="h-12 animate-pulse rounded-xl bg-slate-200/70" />
        <div className="mt-8 h-72 animate-pulse rounded-3xl bg-slate-200/60" />
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-1 flex-col">
      {/* 独自スティッキーヘッダー */}
      <header className="pt-safe sticky top-0 z-20 border-b border-slate-200/80 bg-[#F8FAFC]/95 backdrop-blur-md">
        <div className="flex items-center justify-between gap-2 px-3 py-2.5">
          <Link
            href="/app"
            className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-sm font-bold text-slate-700 hover:bg-slate-200/60"
          >
            <ArrowLeft className="h-4 w-4" />
            終了
          </Link>

          <span className="min-w-0 flex-1 truncate text-center text-sm font-extrabold text-slate-900">
            {scopeTitle}
          </span>

          <span className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold tabular-nums text-slate-700">
            {currentItem ? `残り ${queue.length} / ${totalInitialCount}` : "完了"}
          </span>
        </div>
        <div className="h-1 w-full bg-slate-200">
          <div
            className="h-full bg-blue-600 transition-all duration-300"
            style={{ width: `${currentItem ? progressPercent : 100}%` }}
          />
        </div>
      </header>

      {/* 卒業お祝いトースト */}
      {celebrationText && (
        <div className="pointer-events-none fixed top-16 right-4 left-4 z-30 mx-auto max-w-sm rounded-2xl bg-emerald-600 px-4 py-2.5 text-center text-sm font-extrabold text-white shadow-lg">
          {celebrationText}
        </div>
      )}

      {currentItem ? (
        <>
          {/* 中央フォーカスカード */}
          <main className="flex flex-1 flex-col items-center justify-center px-5 py-6">
            <div className="w-full rounded-3xl border border-slate-200/80 bg-white p-6 text-center shadow-sm">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                <span>{REVIEW_MODES[currentItem.book.mode].icon}</span>
                <span className="max-w-[200px] truncate">
                  {currentItem.book.title}
                </span>
              </div>

              <div className="mt-6">
                {(() => {
                  const secTitle = getSectionTitle(
                    currentItem.book,
                    currentItem.problem.sectionId
                  );
                  return secTitle ? (
                    <p className="mb-1 inline-block rounded-lg bg-blue-50 px-2.5 py-0.5 text-xs font-extrabold text-blue-700">
                      {secTitle}
                    </p>
                  ) : (
                    <p className="text-xs font-bold tracking-widest text-slate-400 uppercase">
                      Question
                    </p>
                  );
                })()}
                <p className="font-display mt-1 text-6xl font-extrabold tracking-tight tabular-nums text-slate-900">
                  No.{currentItem.problem.number}
                </p>
              </div>

              {/* 連続○インジケータ */}
              <div className="mt-6 flex flex-col items-center gap-2">
                <div className="flex items-center gap-2">
                  {Array.from(
                    { length: currentItem.book.graduationStreak },
                    (_, i) => {
                      const filled = i < currentItem.problem.streak;
                      return (
                        <span
                          key={i}
                          className={`flex h-4 w-4 items-center justify-center rounded-full border transition ${
                            filled
                              ? "border-blue-600 bg-blue-600"
                              : "border-slate-300 bg-slate-50"
                          }`}
                        />
                      );
                    }
                  )}
                </div>

                {currentItem.problem.streak + 1 >=
                currentItem.book.graduationStreak ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-0.5 text-xs font-extrabold text-amber-800">
                    <Sparkles className="h-3.5 w-3.5" />
                    あと1回 ○ で卒業！
                  </span>
                ) : (
                  <span className="text-xs font-bold text-slate-600">
                    連続 ○：{currentItem.problem.streak} /{" "}
                    {currentItem.book.graduationStreak}
                  </span>
                )}
              </div>

              <p className="mt-4 text-xs font-medium text-slate-400">
                前回：
                {formatRelativeDays(
                  currentItem.problem.lastReviewedAt,
                  todayStr
                )}
                <span className="mx-2">|</span>
                累計 ×：{currentItem.problem.wrongCount}回
              </p>
            </div>

            <button
              type="button"
              disabled={undoStack.length === 0 || busy}
              onClick={handleUndo}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-slate-500 transition hover:bg-slate-200/60 hover:text-slate-800 disabled:opacity-35"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              1つ戻す（Undo）
            </button>
          </main>

          {/* 下部親指エリア：巨大2ボタン */}
          <footer className="pb-safe sticky bottom-0 z-20 border-t border-slate-200/80 bg-white/95 px-4 pt-3 backdrop-blur-md">
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleAnswer("wrong")}
                className="flex flex-col items-center justify-center rounded-2xl border-2 border-rose-200 bg-rose-50 px-3 py-4 text-rose-700 transition hover:bg-rose-100 active:scale-[0.98] disabled:opacity-60"
              >
                <span className="flex items-center gap-1.5 text-lg font-extrabold">
                  <X className="h-5 w-5 stroke-[3]" />
                  まだ
                </span>
                <span className="mt-0.5 text-[11px] font-semibold text-rose-500">
                  {getWrongButtonPreview(currentItem.book)}
                </span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => handleAnswer("correct")}
                className="flex flex-col items-center justify-center rounded-2xl bg-blue-600 px-3 py-4 text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.98] disabled:opacity-60"
              >
                <span className="flex items-center gap-1.5 text-lg font-extrabold">
                  <Check className="h-5 w-5 stroke-[3]" />
                  解けた
                </span>
                <span className="mt-0.5 text-[11px] font-semibold text-blue-100">
                  {getCorrectButtonPreview(
                    currentItem.problem,
                    currentItem.book
                  )}
                </span>
              </button>
            </div>

            {queue.length > 1 && (
              <button
                type="button"
                disabled={busy}
                onClick={handleSkip}
                className="mt-2 flex w-full items-center justify-center gap-1 py-1.5 text-xs font-semibold text-slate-400 hover:text-slate-600"
              >
                <SkipForward className="h-3.5 w-3.5" />
                今日はスキップ（キューの最後へ）
              </button>
            )}
          </footer>
        </>
      ) : (
        /* 完了サマリー画面 */
        <main className="flex flex-1 flex-col items-center justify-center px-5 py-8 text-center">
          <div className="w-full rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <Award className="h-9 w-9" />
            </div>

            <h2 className="mt-4 text-2xl font-extrabold text-slate-900">
              {completedCount > 0
                ? `${completedCount}問 完了！🎉`
                : "今日の復習はありません"}
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              {completedCount > 0
                ? "おつかれさまでした！次回も最適なタイミングで出題します。"
                : "教材のグリッド画面から新しく間違えた番号を登録できます。"}
            </p>

            {completedCount > 0 && (
              <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl bg-slate-50 p-3.5">
                <div>
                  <div className="text-[11px] text-slate-500">○ 解けた</div>
                  <div className="font-display text-xl font-extrabold text-blue-600">
                    {correctCount}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">× まだ</div>
                  <div className="font-display text-xl font-extrabold text-rose-600">
                    {wrongCount}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">🎉 卒業</div>
                  <div className="font-display text-xl font-extrabold text-emerald-600">
                    {graduatedCount}
                  </div>
                </div>
              </div>
            )}

            {overflowRemaining > 0 && (
              <div className="mt-4 rounded-2xl border border-blue-100 bg-blue-50/70 p-3.5 text-left">
                <p className="text-xs font-semibold text-slate-700">
                  1日の上限を超えて残っている問題が{" "}
                  <span className="font-bold text-blue-700">
                    {overflowRemaining}問
                  </span>{" "}
                  あります（明日へスライド済み）。
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setLoading(true);
                    setIgnoreLimit(true);
                  }}
                  className="mt-2 w-full rounded-xl border border-blue-200 bg-white py-2 text-xs font-bold text-blue-700 hover:bg-blue-50"
                >
                  上限を超えて続きを復習する
                </button>
              </div>
            )}

            <div className="mt-6 space-y-2.5">
              {completedCount > 0 && (
                <a
                  href={buildReviewShareUrl({ completedCount, graduatedCount })}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackEvent("review_result_shared_x", {
                      completed_count: completedCount,
                      graduated_count: graduatedCount,
                    })
                  }
                  className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-blue-200 bg-blue-50 py-3 text-sm font-bold text-blue-700 transition hover:bg-blue-100"
                >
                  <Share2 className="h-4 w-4" />
                  結果を X でシェアする
                </a>
              )}
              {undoStack.length > 0 && (
                <button
                  type="button"
                  onClick={handleUndo}
                  className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-slate-200 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50"
                >
                  <RotateCcw className="h-4 w-4" />
                  最後の1問をやり直す
                </button>
              )}
              <Link
                href="/app"
                className="flex w-full items-center justify-center rounded-2xl bg-slate-900 py-3.5 text-base font-bold text-white hover:bg-slate-800"
              >
                ホームに戻る
              </Link>
            </div>
          </div>
        </main>
      )}
    </div>
  );
}

export default function ReviewPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 flex-col p-4">
          <div className="h-12 animate-pulse rounded-xl bg-slate-200/70" />
          <div className="mt-8 h-72 animate-pulse rounded-3xl bg-slate-200/60" />
        </div>
      }
    >
      <ReviewSessionContent />
    </Suspense>
  );
}
