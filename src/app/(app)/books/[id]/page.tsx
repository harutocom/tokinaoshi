"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import {
  ArrowLeft,
  Bookmark,
  Check,
  RotateCcw,
  Settings,
  X,
} from "lucide-react";
import { BookFormSheet } from "@/components/BookFormSheet";
import { trackEvent } from "@/lib/analytics";
import {
  db,
  markProblemWrong,
  restoreProblemSnapshot,
  unmarkProblemWrong,
  updateBookmark,
} from "@/lib/db";
import type { Problem } from "@/types/models";

interface TabRange {
  index: number;
  start: number;
  end: number;
  label: string;
  sectionId: string | null;
}

function getProblemKey(sectionId: string | null | undefined, num: number): string {
  return `${sectionId ?? ""}::${num}`;
}

interface GridSnackbar {
  message: string;
  previousProblem: Problem | null;
  createdId?: string;
}

export default function BookGridPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const bookId = params.id;

  const data = useLiveQuery(async () => {
    const [book, problems] = await Promise.all([
      db.books.get(bookId),
      db.problems.where("bookId").equals(bookId).toArray(),
    ]);
    return {
      book: book && book.deletedAt === null ? book : null,
      problems: problems.filter((p) => p.deletedAt === null),
    };
  }, [bookId]);

  const book = data?.book ?? null;
  const hasSections = Boolean(book?.sections && book.sections.length > 0);

  const tabs: TabRange[] = useMemo(() => {
    if (!book) return [];
    if (book.sections && book.sections.length > 0) {
      return book.sections.map((sec, idx) => ({
        index: idx,
        start: sec.startNumber,
        end: sec.endNumber,
        label: sec.title,
        sectionId: sec.id,
      }));
    }
    const list: TabRange[] = [];
    let current = book.startNumber;
    let idx = 0;
    while (current <= book.endNumber) {
      const end = Math.min(current + 99, book.endNumber);
      list.push({
        index: idx,
        start: current,
        end,
        label: `${current}-${end}`,
        sectionId: null,
      });
      current = end + 1;
      idx++;
    }
    return list;
  }, [book]);

  const [manualTabIdx, setManualTabIdx] = useState<number | null>(null);

  const defaultTabIdx = useMemo(() => {
    if (!book || tabs.length === 0) return 0;
    if (book.sections && book.sections.length > 0) {
      if (!book.bookmarkSectionId) return 0;
      const secIdx = tabs.findIndex((t) => t.sectionId === book.bookmarkSectionId);
      return secIdx >= 0 ? secIdx : 0;
    }
    const focusNum =
      book.bookmarkNumber !== null
        ? Math.min(book.bookmarkNumber + 1, book.endNumber)
        : book.startNumber;
    const foundIdx = tabs.findIndex(
      (t) => focusNum >= t.start && focusNum <= t.end
    );
    return foundIdx >= 0 ? foundIdx : 0;
  }, [book, tabs]);

  const setSelectedTabIdx = (idx: number) => setManualTabIdx(idx);

  const [showEditBook, setShowEditBook] = useState(false);
  const [showBookmarkModal, setShowBookmarkModal] = useState(false);
  const [bookmarkInput, setBookmarkInput] = useState("");
  const [bookmarkModalSectionId, setBookmarkModalSectionId] = useState<string | null>(
    null
  );
  const [bookmarkPickMode, setBookmarkPickMode] = useState(false);
  const [sessionAddedCount, setSessionAddedCount] = useState(0);
  const [confirmReactivate, setConfirmReactivate] = useState<Problem | null>(null);
  const [snackbar, setSnackbar] = useState<GridSnackbar | null>(null);
  const snackbarTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showSnackbar = (next: GridSnackbar) => {
    if (snackbarTimerRef.current) {
      clearTimeout(snackbarTimerRef.current);
    }
    setSnackbar(next);
    snackbarTimerRef.current = setTimeout(() => {
      setSnackbar(null);
    }, 4500);
  };

  useEffect(() => {
    return () => {
      if (snackbarTimerRef.current) clearTimeout(snackbarTimerRef.current);
    };
  }, []);

  const problemByKey = useMemo(() => {
    const map = new Map<string, Problem>();
    if (!data) return map;
    for (const p of data.problems) {
      map.set(getProblemKey(p.sectionId, p.number), p);
    }
    return map;
  }, [data]);

  const activeCount = useMemo(() => {
    if (!data) return 0;
    return data.problems.filter((p) => p.status === "active").length;
  }, [data]);

  if (data === undefined) {
    return (
      <div className="space-y-4 p-4">
        <div className="h-12 animate-pulse rounded-xl bg-slate-200/70" />
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200/60" />
      </div>
    );
  }

  if (!book) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
        <p className="text-base font-bold text-slate-700">
          教材が見つかりませんでした
        </p>
        <Link
          href="/app"
          className="mt-4 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white"
        >
          ホームに戻る
        </Link>
      </div>
    );
  }

  const activeTabIdx = manualTabIdx ?? defaultTabIdx;
  const safeTabIdx = Math.min(activeTabIdx, Math.max(0, tabs.length - 1));
  const currentTab = tabs[safeTabIdx];
  const numbersInTab = currentTab
    ? Array.from(
        { length: currentTab.end - currentTab.start + 1 },
        (_, i) => currentTab.start + i
      )
    : [];

  const handleNumberTap = async (num: number) => {
    const currentSectionId = currentTab?.sectionId ?? null;
    if (bookmarkPickMode) {
      await updateBookmark(book.id, num, currentSectionId);
      setBookmarkPickMode(false);
      showSnackbar({
        message:
          hasSections && currentTab
            ? `しおりを ${currentTab.label} No.${num} まで済 に設定しました`
            : `しおりを No.${num} まで済 に設定しました`,
        previousProblem: null,
      });
      return;
    }

    const existing = problemByKey.get(getProblemKey(currentSectionId, num));

    if (!existing) {
      const res = await markProblemWrong(book, num, new Date(), currentSectionId);
      trackEvent("problem_marked_wrong", { has_sections: hasSections });
      setSessionAddedCount((c) => c + 1);
      showSnackbar({
        message:
          hasSections && currentTab
            ? `${currentTab.label} No.${num} を × 復習に追加（明日から復習）`
            : `No.${num} を × 復習に追加（明日から復習）`,
        previousProblem: res.previousProblem,
        createdId: res.previousProblem ? undefined : res.currentProblem.id,
      });
      return;
    }

    if (existing.status === "active") {
      const prev = await unmarkProblemWrong(existing);
      setSessionAddedCount((c) => Math.max(0, c - 1));
      showSnackbar({
        message: `No.${num} の × を解除しました`,
        previousProblem: prev,
      });
      return;
    }

    // 卒業済みタップは誤タップ防止で確認ダイアログ
    setConfirmReactivate(existing);
  };

  const handleConfirmReactivate = async () => {
    if (!confirmReactivate) return;
    const res = await markProblemWrong(
      book,
      confirmReactivate.number,
      new Date(),
      confirmReactivate.sectionId ?? null
    );
    trackEvent("problem_marked_wrong", { has_sections: hasSections });
    setSessionAddedCount((c) => c + 1);
    setConfirmReactivate(null);
    showSnackbar({
      message: `No.${res.currentProblem.number} を再度 × 復習に戻しました`,
      previousProblem: res.previousProblem,
    });
  };

  const handleUndoSnackbar = async () => {
    if (!snackbar) return;
    await restoreProblemSnapshot(snackbar.previousProblem, snackbar.createdId);
    setSnackbar(null);
  };

  const openBookmarkEditor = () => {
    const initialSecId = hasSections
      ? (book.bookmarkSectionId ?? currentTab?.sectionId ?? book.sections?.[0]?.id ?? null)
      : null;
    const targetSec =
      hasSections && initialSecId
        ? book.sections?.find((s) => s.id === initialSecId)
        : null;
    setBookmarkModalSectionId(initialSecId);
    setBookmarkInput(
      book.bookmarkNumber !== null
        ? String(book.bookmarkNumber)
        : String(targetSec ? targetSec.startNumber : book.startNumber)
    );
    setShowBookmarkModal(true);
  };

  const handleSaveBookmarkModal = async (value: number | null) => {
    if (value !== null) {
      if (hasSections && book.sections) {
        const targetSec =
          book.sections.find((s) => s.id === bookmarkModalSectionId) ??
          book.sections[0];
        const clamped = Math.max(
          targetSec.startNumber,
          Math.min(targetSec.endNumber, value)
        );
        await updateBookmark(book.id, clamped, targetSec.id);
        const tabIdx = tabs.findIndex((t) => t.sectionId === targetSec.id);
        if (tabIdx >= 0) setSelectedTabIdx(tabIdx);
      } else {
        const clamped = Math.max(book.startNumber, Math.min(book.endNumber, value));
        await updateBookmark(book.id, clamped, null);
        const tabIdx = tabs.findIndex(
          (t) => clamped >= t.start && clamped <= t.end
        );
        if (tabIdx >= 0) setSelectedTabIdx(tabIdx);
      }
    } else {
      await updateBookmark(book.id, null, null);
    }
    setShowBookmarkModal(false);
  };

  const bookmarkSectionIdx =
    hasSections && book.bookmarkSectionId && book.sections
      ? book.sections.findIndex((s) => s.id === book.bookmarkSectionId)
      : -1;

  const bookmarkDisplayLabel = (() => {
    if (book.bookmarkNumber === null) return "しおり：未設定";
    if (hasSections && bookmarkSectionIdx >= 0 && book.sections) {
      return `しおり：${book.sections[bookmarkSectionIdx].title} No.${book.bookmarkNumber} まで済`;
    }
    return `しおり：No.${book.bookmarkNumber} まで済`;
  })();

  const modalTargetSection =
    hasSections && book.sections
      ? (book.sections.find((s) => s.id === bookmarkModalSectionId) ??
          book.sections[0])
      : null;
  const modalMin = modalTargetSection ? modalTargetSection.startNumber : book.startNumber;
  const modalMax = modalTargetSection ? modalTargetSection.endNumber : book.endNumber;

  return (
    <div className="flex flex-1 flex-col pb-24">
      {/* 独自スティッキーヘッダー */}
      <header className="pt-safe sticky top-0 z-20 border-b border-slate-200/80 bg-[#F8FAFC]/95 backdrop-blur-md">
        <div className="flex items-center justify-between gap-2 px-3 py-2.5">
          <Link
            href="/app"
            className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-sm font-bold text-slate-700 hover:bg-slate-200/60"
          >
            <ArrowLeft className="h-4 w-4" />
            戻る
          </Link>

          <h1 className="min-w-0 flex-1 truncate text-center text-sm font-extrabold text-slate-900">
            {book.title}
          </h1>

          <button
            type="button"
            onClick={() => setShowEditBook(true)}
            aria-label="教材設定"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-200/60"
          >
            <Settings className="h-5 w-5" />
          </button>
        </div>

        {/* しおりバー */}
        <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-white px-4 py-2">
          <button
            type="button"
            onClick={openBookmarkEditor}
            className="inline-flex min-w-0 items-center gap-1.5 text-left text-xs font-bold text-slate-700"
          >
            <Bookmark className="h-4 w-4 shrink-0 text-blue-600" />
            <span className="truncate">{bookmarkDisplayLabel}</span>
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
              変更
            </span>
          </button>

          <button
            type="button"
            onClick={() => setBookmarkPickMode((v) => !v)}
            className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
              bookmarkPickMode
                ? "bg-blue-600 text-white shadow-xs"
                : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
            }`}
          >
            {bookmarkPickMode ? "しおり位置をタップ中..." : "番号でしおり設定"}
          </button>
        </div>

        {bookmarkPickMode && (
          <div className="bg-blue-600 px-4 py-1.5 text-center text-xs font-bold text-white">
            今日解いた最後の問題番号をタップしてください（しおりに設定します）
          </div>
        )}

        {/* 100問ごと横スクロールタブ */}
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-t border-slate-100 bg-slate-50 px-3 py-2">
          {tabs.map((tab) => {
            const active = tab.index === safeTabIdx;
            const hasBookmark = hasSections
              ? book.bookmarkNumber !== null &&
                book.bookmarkSectionId === tab.sectionId
              : book.bookmarkNumber !== null &&
                book.bookmarkNumber >= tab.start &&
                book.bookmarkNumber <= tab.end;
            return (
              <button
                key={tab.index}
                type="button"
                onClick={() => setSelectedTabIdx(tab.index)}
                className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold tabular-nums transition ${
                  active
                    ? "bg-slate-900 text-white shadow-xs"
                    : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
                }`}
              >
                {hasBookmark && <span>🔖</span>}
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* 凡例 */}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 px-4 pt-3 text-[11px] font-medium text-slate-500">
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-sm border border-slate-300 bg-white" />
          未着手
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-sm border border-emerald-300 bg-emerald-50" />
          通過済
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-sm border border-rose-400 bg-rose-50" />
          × 復習中
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-sm border border-slate-300 bg-slate-200" />
          卒業✓
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-sm border-2 border-blue-600 bg-white" />
          しおり
        </span>
      </div>

      {/* 5列問題番号グリッド */}
      <main className="px-4 pt-3">
        <div className="grid grid-cols-5 gap-2">
          {numbersInTab.map((num) => {
            const currentSectionId = currentTab?.sectionId ?? null;
            const problem = problemByKey.get(getProblemKey(currentSectionId, num));
            const isBookmark =
              book.bookmarkNumber === num &&
              (!hasSections || book.bookmarkSectionId === currentSectionId);
            const isPassed =
              !problem &&
              book.bookmarkNumber !== null &&
              (hasSections
                ? bookmarkSectionIdx >= 0 &&
                  (safeTabIdx < bookmarkSectionIdx ||
                    (safeTabIdx === bookmarkSectionIdx &&
                      num <= book.bookmarkNumber))
                : num <= book.bookmarkNumber);

            let cardStyle =
              "border-slate-200 bg-white text-slate-700 hover:border-slate-300";
            if (problem?.status === "active") {
              cardStyle =
                "border-rose-400 bg-rose-50 text-rose-700 ring-1 ring-rose-300/60";
            } else if (problem?.status === "graduated") {
              cardStyle = "border-slate-200 bg-slate-100 text-slate-400";
            } else if (isPassed) {
              cardStyle = "border-emerald-200 bg-emerald-50/70 text-emerald-800";
            }

            return (
              <button
                key={num}
                type="button"
                onClick={() => handleNumberTap(num)}
                className={`relative flex h-14 flex-col items-center justify-center rounded-xl border text-sm font-bold tabular-nums transition active:scale-95 ${cardStyle} ${
                  isBookmark
                    ? "ring-2 ring-blue-600 ring-offset-1"
                    : bookmarkPickMode
                      ? "ring-2 ring-blue-300/70"
                      : ""
                }`}
              >
                {isBookmark && (
                  <span
                    aria-label="しおり位置"
                    className="absolute -top-2 -left-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white shadow-xs"
                  >
                    <Bookmark className="h-3 w-3 fill-current" />
                  </span>
                )}
                {problem?.status === "active" && (
                  <span className="absolute top-1 right-1.5 text-[10px] font-extrabold text-rose-500">
                    ×
                  </span>
                )}
                {problem?.status === "graduated" && (
                  <Check className="absolute top-1 right-1 h-3 w-3 text-emerald-600" />
                )}

                <span>{num}</span>

                {problem?.status === "active" && (
                  <span className="text-[10px] font-semibold text-rose-500">
                    {problem.streak}/{book.graduationStreak}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </main>

      {/* Undo スナックバー */}
      {snackbar && (
        <div className="fixed right-4 bottom-20 left-4 z-30 mx-auto flex max-w-lg items-center justify-between gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-xs font-semibold text-white shadow-lg">
          <span className="truncate">{snackbar.message}</span>
          {(snackbar.previousProblem !== null || snackbar.createdId) && (
            <button
              type="button"
              onClick={handleUndoSnackbar}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 font-bold text-blue-200 hover:bg-white/25"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              元に戻す
            </button>
          )}
        </div>
      )}

      {/* スティッキー下部バー */}
      <footer className="pb-safe fixed right-0 bottom-0 left-0 z-20 mx-auto max-w-lg border-t border-slate-200/80 bg-white/95 px-4 pt-2.5 backdrop-blur-md">
        <div className="flex items-center justify-between gap-3">
          <div className="text-xs text-slate-600">
            今回 × 追加:{" "}
            <span className="font-display text-sm font-extrabold text-rose-600">
              {sessionAddedCount}問
            </span>
            <span className="mx-1.5 text-slate-300">|</span>
            復習中: <span className="font-bold text-slate-800">{activeCount}問</span>
          </div>
          <Link
            href="/app"
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
          >
            完了して戻る
          </Link>
        </div>
      </footer>

      {/* しおり数値変更モーダル */}
      {showBookmarkModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          onClick={() => setShowBookmarkModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                🔖 しおり位置を変更
              </h3>
              <button
                type="button"
                onClick={() => setShowBookmarkModal(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              新規で何番まで解き終えたかを記録します（{modalMin}〜{modalMax}）
            </p>

            {hasSections && book.sections && (
              <select
                value={modalTargetSection?.id ?? ""}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setBookmarkModalSectionId(nextId);
                  const nextSec = book.sections?.find((s) => s.id === nextId);
                  if (nextSec) {
                    setBookmarkInput(String(nextSec.startNumber));
                  }
                }}
                className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-base font-bold text-slate-900 outline-none focus:border-blue-500 focus:bg-white"
              >
                {book.sections.map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    {sec.title}（{sec.startNumber}〜{sec.endNumber}）
                  </option>
                ))}
              </select>
            )}

            <input
              type="number"
              inputMode="numeric"
              min={modalMin}
              max={modalMax}
              value={bookmarkInput}
              onChange={(e) => setBookmarkInput(e.target.value)}
              className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-center text-xl font-extrabold tabular-nums text-slate-900 outline-none focus:border-blue-500 focus:bg-white"
            />

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {[20, 50, 60, 100].map((delta) => (
                <button
                  key={delta}
                  type="button"
                  onClick={() => {
                    const base =
                      Number.parseInt(bookmarkInput, 10) ||
                      book.bookmarkNumber ||
                      modalMin - 1;
                    const next = Math.min(modalMax, base + delta);
                    setBookmarkInput(String(next));
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                >
                  +{delta}
                </button>
              ))}
            </div>

            <div className="mt-4 flex gap-2">
              {book.bookmarkNumber !== null && (
                <button
                  type="button"
                  onClick={() => handleSaveBookmarkModal(null)}
                  className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-600"
                >
                  クリア
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const val = Number.parseInt(bookmarkInput, 10);
                  if (Number.isFinite(val)) {
                    handleSaveBookmarkModal(val);
                  }
                }}
                className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-bold text-white"
              >
                この番号を保存
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 卒業済み問題の再登録確認モーダル */}
      {confirmReactivate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          onClick={() => setConfirmReactivate(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-slate-900">
              もう一度 × 復習に戻しますか？
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              No.{confirmReactivate.number} は卒業済みですが、再び間違えた場合は明日の復習キューへ戻せます。
            </p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmReactivate(null)}
                className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-700"
              >
                キャンセル
              </button>
              <button
                type="button"
                onClick={handleConfirmReactivate}
                className="flex-1 rounded-xl bg-rose-600 py-2.5 text-xs font-bold text-white"
              >
                × 復習に戻す
              </button>
            </div>
          </div>
        </div>
      )}

      <BookFormSheet
        open={showEditBook}
        book={book}
        onClose={() => setShowEditBook(false)}
        onDeleted={() => router.push("/app")}
      />
    </div>
  );
}
