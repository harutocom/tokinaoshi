"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import confetti from "canvas-confetti";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bookmark,
  Check,
  CheckCircle2,
  Download,
  FastForward,
  RotateCcw,
  Smartphone,
  Sparkles,
  X,
} from "lucide-react";
import {
  type BeforeInstallPromptEvent,
  useIsStandalonePwa,
} from "@/lib/pwa";
import { REVIEW_MODES, REVIEW_MODE_LIST } from "@/lib/scheduler";
import {
  TUTORIAL_DEFAULTS,
  clampTutorialEndNumber,
  toggleTutorialNumber,
} from "@/lib/tutorial";
import type { ReviewMode } from "@/types/models";

type TutorialStage = "register" | "grid" | "review" | "done";

export default function DemoTutorialPage() {
  const isStandalone = useIsStandalonePwa();
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installedViaPrompt, setInstalledViaPrompt] = useState(false);

  const [stage, setStage] = useState<TutorialStage>("register");
  const [bookTitle, setBookTitle] = useState<string>(TUTORIAL_DEFAULTS.title);
  const [endNumberInput, setEndNumberInput] = useState<string>(
    String(TUTORIAL_DEFAULTS.endNumber)
  );
  const [mode, setMode] = useState<ReviewMode>("forgetting_curve");

  const [selectedNumbers, setSelectedNumbers] = useState<number[]>([]);
  const [reviewQueue, setReviewQueue] = useState<number[]>([]);
  const [reviewIdx, setReviewIdx] = useState(0);
  const [wrongHintShown, setWrongHintShown] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setInstalledViaPrompt(true);
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const isInstalledApp = isStandalone || installedViaPrompt;
  const activeTitle = bookTitle.trim() || TUTORIAL_DEFAULTS.title;
  const activeEndNumber = clampTutorialEndNumber(
    endNumberInput.trim() === "" ? Number.NaN : Number(endNumberInput)
  );
  const modeCfg = REVIEW_MODES[mode];

  const numbers = useMemo(
    () =>
      Array.from(
        { length: activeEndNumber - TUTORIAL_DEFAULTS.startNumber + 1 },
        (_, idx) => TUTORIAL_DEFAULTS.startNumber + idx
      ),
    [activeEndNumber]
  );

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

  const handleInstallPrompt = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    if (outcome === "accepted") {
      setInstalledViaPrompt(true);
    }
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setBookTitle(activeTitle);
    setEndNumberInput(String(activeEndNumber));
    setSelectedNumbers([]);
    setStage("grid");
  };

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
    setBookTitle(TUTORIAL_DEFAULTS.title);
    setEndNumberInput(String(TUTORIAL_DEFAULTS.endNumber));
    setMode("forgetting_curve");
    setSelectedNumbers([]);
    setReviewQueue([]);
    setReviewIdx(0);
    setWrongHintShown(false);
  };

  const showSpotlight = stage !== "done";

  return (
    <div className="relative flex min-h-dvh flex-1 flex-col">
      {/* 暗転スポットライト背景（done 以外で表示） */}
      {showSpotlight && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-20 bg-slate-900/60 backdrop-blur-[1px]"
        />
      )}

      {/* 独自スティッキーヘッダー（常に暗転より前面） */}
      <header className="pt-safe sticky top-0 z-40 border-b border-slate-200/80 bg-[#F8FAFC]/95 backdrop-blur-md">
        <div className="flex items-center justify-between gap-2 px-3 py-2.5">
          <Link
            href="/app?add=1"
            className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200/60"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            スキップしてすぐ登録
          </Link>

          <span className="truncate text-sm font-extrabold text-slate-900">
            使い方チュートリアル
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

      {/* STEP 1: 教材登録フォーム（初期値入り・編集可） */}
      {stage === "register" && (
        <main className="flex flex-1 flex-col justify-center px-4 py-6">
          <div className="relative z-30 space-y-3">
            <div className="mx-auto w-fit rounded-full bg-blue-600 px-3.5 py-1.5 text-center text-xs font-extrabold text-white shadow-lg">
              STEP 1：まずは教材を登録してみよう（このまま押すだけでもOK！）
            </div>

            <form
              onSubmit={handleRegisterSubmit}
              className="rounded-3xl bg-white p-5 shadow-2xl ring-4 ring-blue-400/50"
            >
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="tutorial-title"
                    className="block text-xs font-bold text-slate-700"
                  >
                    教材タイトル
                  </label>
                  <input
                    id="tutorial-title"
                    type="text"
                    value={bookTitle}
                    onChange={(e) => setBookTitle(e.target.value)}
                    placeholder="例：英語問題集"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="tutorial-end"
                      className="text-xs font-bold text-slate-700"
                    >
                      問題番号の範囲（No.1 〜）
                    </label>
                    <div className="flex gap-1.5">
                      {TUTORIAL_DEFAULTS.quickEndNumbers.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setEndNumberInput(String(preset))}
                          className={`rounded-lg px-2 py-0.5 text-[11px] font-bold transition ${
                            activeEndNumber === preset
                              ? "bg-blue-600 text-white"
                              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                          }`}
                        >
                          {preset}問
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-bold text-slate-500">
                      No.1 〜
                    </span>
                    <input
                      id="tutorial-end"
                      type="number"
                      min={TUTORIAL_DEFAULTS.minEndNumber}
                      max={TUTORIAL_DEFAULTS.maxEndNumber}
                      value={endNumberInput}
                      onChange={(e) => setEndNumberInput(e.target.value)}
                      className="w-24 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold tabular-nums text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
                    />
                    <span className="text-[11px] text-slate-400">
                      （体験用 {TUTORIAL_DEFAULTS.minEndNumber}〜
                      {TUTORIAL_DEFAULTS.maxEndNumber}問）
                    </span>
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-bold text-slate-700">
                    復習モード
                  </span>
                  <div className="mt-1.5 grid grid-cols-3 gap-2">
                    {REVIEW_MODE_LIST.map((item) => {
                      const active = mode === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setMode(item.id)}
                          className={`rounded-xl border px-2 py-2 text-center text-xs font-bold transition ${
                            active
                              ? "border-blue-500 bg-blue-50 text-blue-700 ring-1 ring-blue-500"
                              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          <span className="mr-0.5">{item.icon}</span>
                          {item.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3.5 text-base font-extrabold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.99]"
              >
                この内容で登録する
                <ArrowRight className="h-5 w-5" />
              </button>

              <p className="mt-3 text-center text-[11px] text-slate-400">
                ※チュートリアル用の一時データです。終了すると自動で消去されます。
              </p>
            </form>
          </div>
        </main>
      )}

      {/* STEP 2: 番号グリッド（2段階スポットライト） */}
      {stage === "grid" && (
        <main className="flex flex-1 flex-col justify-between px-4 py-5">
          <div className="space-y-4">
            {/* 背面モックヘッダー（暗転の下で文脈だけ見せる） */}
            <div className="relative z-10 flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold text-slate-900">
                  {activeTitle}
                </p>
                <p className="text-[11px] text-slate-500">
                  No.1 〜 {activeEndNumber} ・ {modeCfg.icon}{" "}
                  {modeCfg.shortLabel}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">
                {TUTORIAL_DEFAULTS.graduationStreak}連続○で卒業
              </span>
            </div>

            {/* スポットライト対象：番号グリッド */}
            <div className="relative z-30 space-y-2.5">
              {selectedNumbers.length === 0 && (
                <div className="mx-auto w-fit rounded-full bg-blue-600 px-3.5 py-1.5 text-center text-xs font-extrabold text-white shadow-lg">
                  STEP 2：間違えた問題番号を1つタップしてみよう
                </div>
              )}

              <div
                className={`rounded-3xl bg-white p-4 shadow-xl transition ${
                  selectedNumbers.length === 0
                    ? "ring-4 ring-blue-400/60"
                    : "border border-slate-200/80"
                }`}
              >
                <div className="mb-3 flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1 font-bold text-slate-700">
                    <Bookmark className="h-3.5 w-3.5 text-blue-600" />
                    番号タップで × を登録（複数OK）
                  </span>
                  <span className="font-bold text-rose-600">
                    × 選択中: {selectedNumbers.length}問
                  </span>
                </div>

                <div className="grid grid-cols-5 gap-2">
                  {numbers.map((num) => {
                    const isSelected = selectedNumbers.includes(num);
                    const cellClass = isSelected
                      ? "border-rose-400 bg-rose-50 text-rose-700 ring-2 ring-rose-300"
                      : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50";

                    return (
                      <button
                        key={num}
                        type="button"
                        onClick={() => handleToggleNumber(num)}
                        className={`flex h-12 flex-col items-center justify-center rounded-xl border text-sm font-extrabold tabular-nums transition active:scale-95 ${cellClass}`}
                      >
                        <span>{num}</span>
                        {isSelected && (
                          <span className="text-[10px] leading-none font-extrabold text-rose-600">
                            ×
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* スポットライト第2フェーズ：選択後に翌日ボタンが光る */}
          <div
            className={`pt-5 ${
              selectedNumbers.length > 0 ? "relative z-30" : "relative z-10"
            }`}
          >
            {selectedNumbers.length > 0 && (
              <div className="mx-auto mb-2.5 w-fit rounded-full bg-blue-600 px-3.5 py-1.5 text-center text-xs font-extrabold text-white shadow-lg">
                記録できました！ボタンで「翌日」に進めて復習してみよう
              </div>
            )}

            <button
              type="button"
              disabled={selectedNumbers.length === 0}
              onClick={handleStartReview}
              className={`inline-flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-4 text-base font-extrabold text-white shadow-sm transition active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-300 ${
                selectedNumbers.length > 0
                  ? "bg-blue-600 ring-4 ring-blue-400/60 hover:bg-blue-700"
                  : "bg-blue-600"
              }`}
            >
              <FastForward className="h-5 w-5" />
              {selectedNumbers.length > 0
                ? `翌日へ進めて復習する（${selectedNumbers.length}問）`
                : "まずは番号を1つ以上タップしてください"}
            </button>
          </div>
        </main>
      )}

      {/* STEP 3: 翌日の復習画面（スポットライト付き） */}
      {stage === "review" && currentNum !== null && (
        <>
          <main className="relative z-30 flex flex-1 flex-col items-center justify-center px-5 py-6">
            <div className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-lg">
              <FastForward className="h-3.5 w-3.5" />
              翌日になりました！さっきの × を復習しよう
            </div>

            <div className="w-full rounded-3xl border border-slate-200/80 bg-white p-6 text-center shadow-xl">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex max-w-[200px] items-center gap-1 rounded-full bg-slate-100 px-3 py-1 font-bold text-slate-700">
                  <span>{modeCfg.icon}</span>
                  <span className="truncate">{activeTitle}</span>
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
              <div className="mt-4 w-full rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs leading-relaxed font-semibold text-rose-900 shadow-lg">
                「× まだ」を押すと連続○がリセットされ、翌日もう一度出題されます。次は「○ 解けた」で卒業も体験してみよう！
              </div>
            )}
          </main>

          <footer className="pb-safe sticky bottom-0 z-30 px-4 pt-2 pb-4">
            <div className="mx-auto mb-2.5 w-fit rounded-full bg-blue-600 px-3.5 py-1.5 text-center text-xs font-extrabold text-white shadow-lg">
              「○ 解けた」を押して卒業を体験しよう
            </div>
            <div className="grid grid-cols-2 gap-3 rounded-3xl bg-white/95 p-3 shadow-2xl backdrop-blur-md">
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
                className="flex flex-col items-center justify-center rounded-2xl bg-blue-600 py-3.5 text-white shadow-lg ring-4 ring-blue-300 transition hover:bg-blue-700 active:scale-[0.98]"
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

      {/* 完了画面（自動クリア＋PWAホーム画面追加ガイド＋本番登録導線） */}
      {stage === "done" && (
        <main className="flex flex-1 flex-col items-center justify-center px-4 py-6">
          <div className="w-full space-y-5 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
            <div className="text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <Award className="h-9 w-9" />
              </div>

              {isInstalledApp && (
                <div className="mt-3 inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  アプリとして起動中 ✓
                </div>
              )}

              <h1 className="mt-3 text-2xl font-extrabold text-slate-900">
                チュートリアル完了！🎉
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                体験用データは保存せず自動でクリアされました。ここから本番スタートです！
              </p>
            </div>

            {!isInstalledApp && (
              <section className="rounded-2xl border border-blue-100 bg-blue-50/70 p-4 text-left">
                <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                  <Smartphone className="h-4 w-4 text-blue-600" />
                  <span>ホーム画面に追加する（おすすめ）</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                  iPhone はブラウザタブとホーム画面アプリで
                  <span className="font-bold">データの保存先が別</span>
                  になります。自分の教材を登録する前に追加しておくと、データを引き継げて Safari の7日間自動削除も防げます。
                </p>

                {deferredPrompt && (
                  <button
                    type="button"
                    onClick={handleInstallPrompt}
                    className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-xs font-bold text-blue-700 transition hover:bg-blue-50"
                  >
                    <Download className="h-4 w-4" />
                    ホーム画面に追加する
                  </button>
                )}

                <div className="mt-3 space-y-1.5 rounded-xl bg-white/90 p-3 text-xs text-slate-700">
                  <p>
                    <span className="font-bold text-slate-900">
                      iPhone（Safari / Chrome）：
                    </span>
                    共有ボタン（□↑）→「ホーム画面に追加」→「追加」
                  </p>
                  <p>
                    <span className="font-bold text-slate-900">
                      Android（Chrome）：
                    </span>
                    右上メニュー（⋮）→「ホーム画面に追加」
                  </p>
                </div>
              </section>
            )}

            <div className="space-y-2.5">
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
