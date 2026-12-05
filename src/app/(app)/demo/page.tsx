"use client";

import { useState } from "react";
import Link from "next/link";
import confetti from "canvas-confetti";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bookmark,
  BookOpen,
  Check,
  FastForward,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import { TUTORIAL_BOOK, toggleTutorialNumber } from "@/lib/tutorial";

type TutorialStage = "register" | "grid" | "review" | "done";

const TOTAL_NUMBERS = Array.from(
  { length: TUTORIAL_BOOK.endNumber - TUTORIAL_BOOK.startNumber + 1 },
  (_, idx) => TUTORIAL_BOOK.startNumber + idx
);

export default function DemoTutorialPage() {
  const [stage, setStage] = useState<TutorialStage>("register");
  const [selectedNumbers, setSelectedNumbers] = useState<number[]>([]);
  const [reviewQueue, setReviewQueue] = useState<number[]>([]);
  const [reviewIdx, setReviewIdx] = useState(0);
  const [wrongHintShown, setWrongHintShown] = useState(false);

  const stepMeta = (() => {
    switch (stage) {
      case "register":
        return { label: "STEP 1 / 3", percent: 33 };
      case "grid":
        return { label: "STEP 2 / 3", percent: 66 };
      case "review":
        return { label: "STEP 3 / 3", percent: 100 };
      case "done":
        return { label: "完了", percent: 100 };
    }
  })();

  const currentNum = reviewQueue[reviewIdx] ?? null;

  const handleToggleNumber = (num: number) => {
    setSelectedNumbers((prev) => toggleTutorialNumber(prev, num));
  };

  const handleStartReview = () => {
    if (selectedNumbers.length === 0) return;
    setReviewQueue([...selectedNumbers]);
    setReviewIdx(0);
    setWrongHintShown(false);
    setStage("review");
  };

  const handleReviewCorrect = () => {
    setWrongHintShown(false);
    try {
      confetti({
        particleCount: 55,
        spread: 65,
        origin: { y: 0.7 },
      });
    } catch {
      // テスト環境やアニメーション無効環境では無視
    }

    if (reviewIdx + 1 < reviewQueue.length) {
      setReviewIdx((prev) => prev + 1);
    } else {
      setStage("done");
    }
  };

  const handleReset = () => {
    setStage("register");
    setSelectedNumbers([]);
    setReviewQueue([]);
    setReviewIdx(0);
    setWrongHintShown(false);
  };

  return (
    <div className="flex min-h-dvh flex-1 flex-col">
      {/* 独自スティッキーヘッダー */}
      <header className="pt-safe sticky top-0 z-20 border-b border-slate-200/80 bg-[#F8FAFC]/95 backdrop-blur-md">
        <div className="flex items-center justify-between gap-2 px-3 py-2.5">
          <Link
            href="/app"
            className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-sm font-bold text-slate-600 hover:bg-slate-200/60"
          >
            <ArrowLeft className="h-4 w-4" />
            スキップ
          </Link>

          <span className="truncate text-sm font-extrabold text-slate-900">
            10秒チュートリアル
          </span>

          <span className="shrink-0 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-extrabold tabular-nums text-blue-700">
            {stepMeta.label}
          </span>
        </div>
        <div className="h-1 w-full bg-slate-200">
          <div
            className="h-full bg-blue-600 transition-all duration-300"
            style={{ width: `${stepMeta.percent}%` }}
          />
        </div>
      </header>

      {stage === "register" && (
        <main className="flex flex-1 flex-col justify-center px-4 py-6">
          <div className="rounded-3xl border border-blue-100 bg-white p-6 shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <BookOpen className="h-6 w-6" />
            </div>

            <div className="mt-4 text-center">
              <span className="inline-block rounded-full bg-blue-50 px-3 py-0.5 text-[11px] font-bold text-blue-700">
                3分クッキング体験 ① 教材を登録
              </span>
              <h1 className="mt-2 text-xl font-extrabold text-slate-900">
                まずは教材を用意しました
              </h1>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                本番では使っている参考書の名前と番号範囲を入れます。今回は体験用に最初から入力してあります。
              </p>
            </div>

            <dl className="mt-5 space-y-2.5 rounded-2xl border border-slate-200/80 bg-slate-50 p-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <dt className="font-semibold text-slate-500">教材タイトル</dt>
                <dd className="font-extrabold text-slate-900">
                  {TUTORIAL_BOOK.title}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="font-semibold text-slate-500">問題番号</dt>
                <dd className="font-bold text-slate-800">
                  No.{TUTORIAL_BOOK.startNumber} 〜 {TUTORIAL_BOOK.endNumber}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="font-semibold text-slate-500">復習モード</dt>
                <dd className="font-bold text-slate-800">
                  {TUTORIAL_BOOK.modeLabel}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="font-semibold text-slate-500">卒業条件</dt>
                <dd className="font-bold text-slate-800">
                  {TUTORIAL_BOOK.graduationStreak}連続○で卒業
                </dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={() => setStage("grid")}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3.5 text-base font-extrabold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.99]"
            >
              この教材を登録する
              <ArrowRight className="h-5 w-5" />
            </button>

            <p className="mt-3 text-center text-[11px] text-slate-400">
              ※この体験データは端末に保存されず、終わると自動で消えます
            </p>
          </div>
        </main>
      )}

      {stage === "grid" && (
        <main className="flex flex-1 flex-col justify-between px-4 py-6">
          <div className="space-y-4">
            <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-4">
              <span className="inline-block rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
                3分クッキング体験 ② 間違えた番号を記録
              </span>
              <h1 className="mt-2 text-lg font-extrabold text-slate-900">
                間違えた番号を1つタップしてみよう
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                紙やPDFの問題集を解いたあと、間違えた番号だけをタップします（複数タップもOK）。
              </p>
            </div>

            <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-sm">
              <div className="mb-3 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 font-bold text-slate-700">
                  <Bookmark className="h-3.5 w-3.5 text-blue-600" />
                  しおり No.{TUTORIAL_BOOK.bookmarkNumber} まで解いた設定
                </span>
                <span className="font-bold text-rose-600">
                  選択中: {selectedNumbers.length}問
                </span>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {TOTAL_NUMBERS.map((num) => {
                  const isSelected = selectedNumbers.includes(num);
                  const isBookmark = num === TUTORIAL_BOOK.bookmarkNumber;
                  const isPassed = num <= TUTORIAL_BOOK.bookmarkNumber;

                  const cellClass = isSelected
                    ? "border-rose-400 bg-rose-50 text-rose-700 ring-2 ring-rose-300"
                    : isBookmark
                      ? "border-blue-500 bg-blue-50 text-blue-700 ring-1 ring-blue-500"
                      : isPassed
                        ? "border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                        : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50";

                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handleToggleNumber(num)}
                      className={`relative flex h-13 flex-col items-center justify-center rounded-xl border text-sm font-extrabold tabular-nums transition active:scale-95 ${cellClass}`}
                    >
                      <span>{num}</span>
                      {isSelected && (
                        <span className="text-[10px] font-extrabold text-rose-600">
                          ×
                        </span>
                      )}
                      {!isSelected && isBookmark && (
                        <span className="text-[9px] font-bold text-blue-600">
                          しおり
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="pt-5">
            <button
              type="button"
              disabled={selectedNumbers.length === 0}
              onClick={handleStartReview}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-4 text-base font-extrabold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <FastForward className="h-5 w-5" />
              {selectedNumbers.length > 0
                ? `翌日へワープして復習する（${selectedNumbers.length}問）`
                : "まずは番号を1つ以上タップしてください"}
            </button>
          </div>
        </main>
      )}

      {stage === "review" && currentNum !== null && (
        <>
          <main className="flex flex-1 flex-col items-center justify-center px-5 py-6">
            <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-xs font-extrabold text-indigo-700">
              <FastForward className="h-3.5 w-3.5" />
              翌日になりました！さっきの × を復習しよう
            </div>

            <div className="w-full rounded-3xl border border-slate-200/80 bg-white p-6 text-center shadow-sm">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 font-bold text-slate-700">
                  <span>📈</span>
                  <span>{TUTORIAL_BOOK.title}</span>
                </span>
                <span className="font-bold text-slate-400">
                  残り {reviewQueue.length - reviewIdx} / {reviewQueue.length}
                </span>
              </div>

              <div className="mt-6">
                <p className="text-xs font-bold tracking-widest text-slate-400 uppercase">
                  Question
                </p>
                <p className="font-display mt-1 text-6xl font-extrabold tracking-tight tabular-nums text-slate-900">
                  No.{currentNum}
                </p>
              </div>

              {/* 連続○インジケータ */}
              <div className="mt-6 flex flex-col items-center gap-2">
                <div className="flex items-center gap-2">
                  <span className="h-4 w-4 rounded-full border border-blue-600 bg-blue-600" />
                  <span className="h-4 w-4 rounded-full border border-blue-600 bg-blue-600" />
                  <span className="h-4 w-4 rounded-full border border-slate-300 bg-slate-50" />
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-0.5 text-xs font-extrabold text-amber-800">
                  <Sparkles className="h-3.5 w-3.5" />
                  あと1回 ○ で卒業！
                </span>
                <p className="text-[11px] text-slate-400">
                  ※本番では設定した連続○回数（初期値3回）で卒業します
                </p>
              </div>
            </div>

            {wrongHintShown && (
              <div className="mt-4 w-full rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs leading-relaxed font-semibold text-rose-900">
                「× まだ」を押すと連続○がリセットされ、明日もう1回出題されます。続けて「○ 解けた」で紙吹雪卒業も体験してみよう！
              </div>
            )}
          </main>

          <footer className="pb-safe sticky bottom-0 z-20 border-t border-slate-200/80 bg-[#F8FAFC]/95 px-4 pt-3 pb-4 backdrop-blur-md">
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setWrongHintShown(true)}
                className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50/70 py-3.5 text-rose-700 transition hover:bg-rose-100/70 active:scale-[0.98]"
              >
                <span className="inline-flex items-center gap-1.5 text-lg font-extrabold">
                  <X className="h-5 w-5" />
                  まだ
                </span>
                <span className="mt-0.5 text-[11px] font-semibold text-rose-500">
                  明日もう1回
                </span>
              </button>

              <button
                type="button"
                onClick={handleReviewCorrect}
                className="flex flex-col items-center justify-center rounded-2xl bg-blue-600 py-3.5 text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.98]"
              >
                <span className="inline-flex items-center gap-1.5 text-lg font-extrabold">
                  <Check className="h-5 w-5" />
                  解けた
                </span>
                <span className="mt-0.5 text-[11px] font-semibold text-blue-100">
                  これで卒業！🎉
                </span>
              </button>
            </div>
          </footer>
        </>
      )}

      {stage === "done" && (
        <main className="flex flex-1 flex-col items-center justify-center px-5 py-8 text-center">
          <div className="w-full rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <Award className="h-9 w-9" />
            </div>

            <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
              体験クリア！使い方はこれだけです 🎉
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              「×を登録 → 翌日に自動出題 → 連続○で卒業」の1周を体験しました。サンプル教材は保存せず自動でクリア済みなので、このままスッキリ始められます。
            </p>

            <div className="mt-6 space-y-2.5">
              <Link
                href="/app?add=1"
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 py-3.5 text-base font-extrabold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.99]"
              >
                自分の最初の1冊を登録する
                <ArrowRight className="h-5 w-5" />
              </Link>
              <Link
                href="/app"
                className="flex w-full items-center justify-center rounded-2xl border border-slate-200 bg-white py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                アプリホームを開く
              </Link>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex w-full items-center justify-center gap-1.5 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                もう一度体験する
              </button>
            </div>
          </div>
        </main>
      )}
    </div>
  );
}
