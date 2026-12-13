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
  RotateCcw,
  Settings,
  SkipForward,
  Sparkles,
  X,
} from "lucide-react";
import { BookFormSheet } from "@/components/BookFormSheet";
import { PwaInstallGuideCard } from "@/components/PwaInstallGuideCard";
import { trackEvent } from "@/lib/analytics";
import { markOnboardingDone } from "@/lib/onboarding";
import {
  type BeforeInstallPromptEvent,
  useIsStandalonePwa,
} from "@/lib/pwa";
import { TUTORIAL_DEFAULTS } from "@/lib/tutorial";

type TutorialStage = "register" | "grid" | "review" | "done" | "pwa";

const SPOTLIGHT_SHADOW = "shadow-[0_0_0_9999px_rgba(15,23,42,0.56)]";

export default function DemoTutorialPage() {
  const isStandalone = useIsStandalonePwa();
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installedViaPrompt, setInstalledViaPrompt] = useState(false);

  const [stage, setStage] = useState<TutorialStage>("register");
  const [selectedNumber, setSelectedNumber] = useState<number | null>(null);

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

  const numbers = useMemo(
    () =>
      Array.from(
        {
          length:
            TUTORIAL_DEFAULTS.endNumber - TUTORIAL_DEFAULTS.startNumber + 1,
        },
        (_, idx) => TUTORIAL_DEFAULTS.startNumber + idx
      ),
    []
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
      case "pwa":
        return { label: "ホーム画面追加", percent: 100 };
    }
  })();

  const handleInstallPrompt = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    trackEvent("pwa_install_prompt_result", {
      outcome: outcome === "accepted" ? "accepted" : "dismissed",
      source: "tutorial",
    });
    setDeferredPrompt(null);
    if (outcome === "accepted") {
      setInstalledViaPrompt(true);
    }
  };

  const handleFinishReview = () => {
    markOnboardingDone();
    trackEvent("tutorial_step_completed", { step: "review_graduate" });
    try {
      confetti({
        particleCount: 55,
        spread: 65,
        origin: { y: 0.7 },
      });
    } catch {
      // テスト環境やアニメーション無効環境では無視
    }
    setStage("done");
  };

  const handleReset = () => {
    setStage("register");
    setSelectedNumber(null);
  };

  const showSpotlight = stage !== "done" && stage !== "pwa";
  const bookmarkNumber = 10;

  return (
    <div className="relative flex min-h-dvh flex-1 flex-col bg-[#F8FAFC]">
      {/* スポットライト対象外の操作を遮断する透明ガード */}
      {showSpotlight && (
        <div aria-hidden="true" className="fixed inset-0 z-30" />
      )}

      {/* チュートリアル最上部ヘッダー（常に暗転より前面で操作可能） */}
      <header className="pt-safe sticky top-0 z-50 border-b border-slate-200/80 bg-[#F8FAFC]">
        <div className="flex items-center justify-between gap-2 px-3 py-2.5">
          <Link
            href="/app?add=1"
            onClick={() => {
              markOnboardingDone();
              trackEvent("tutorial_skipped", { from_stage: stage });
            }}
            className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-200/60"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            スキップしてすぐ登録
          </Link>

          <span className="truncate text-xs font-extrabold text-slate-900">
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

      {/* STEP 1: 本番の BookFormSheet をそのまま使い、登録ボタンのみスポットライト */}
      {stage === "register" && (
        <BookFormSheet
          open
          onClose={() => {}}
          tutorialSpotlight={{
            initialTitle: TUTORIAL_DEFAULTS.title,
            initialEndNumber: TUTORIAL_DEFAULTS.endNumber,
            coachmark: "まずは「教材を追加する」を押してみよう",
            onSubmitTutorial: () => {
              trackEvent("tutorial_step_completed", { step: "register" });
              setSelectedNumber(null);
              setStage("grid");
            },
          }}
        />
      )}

      {/* STEP 2: 本番 /books/[id] と同じ構成で、番号グリッド → 翌日ボタンの順にスポットライト */}
      {stage === "grid" && (
        <div className="flex flex-1 flex-col">
          {/* 本番同等の教材ヘッダー（暗転ロック） */}
          <div className="pointer-events-none select-none">
            <div className="border-b border-slate-200/80 bg-[#F8FAFC]">
              <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                <span className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-sm font-bold text-slate-700">
                  <ArrowLeft className="h-4 w-4" />
                  戻る
                </span>
                <h1 className="min-w-0 flex-1 truncate text-center text-sm font-extrabold text-slate-900">
                  {TUTORIAL_DEFAULTS.title}
                </h1>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-600">
                  <Settings className="h-5 w-5" />
                </span>
              </div>

              {/* しおりバー */}
              <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-white px-4 py-2">
                <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-bold text-slate-700">
                  <Bookmark className="h-4 w-4 shrink-0 text-blue-600" />
                  <span className="truncate">
                    しおり No.{bookmarkNumber}（67%）
                  </span>
                  <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                    変更
                  </span>
                </span>
                <span className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700">
                  番号でしおり設定
                </span>
              </div>

              {/* 範囲タブ */}
              <div className="flex gap-1.5 border-t border-slate-100 bg-slate-50 px-3 py-2">
                <span className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold tabular-nums text-white shadow-xs">
                  <span>🔖</span>
                  1〜{TUTORIAL_DEFAULTS.endNumber}
                </span>
              </div>
            </div>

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
          </div>

          {/* 5列問題番号グリッド（Phase 2a で単独スポットライト） */}
          <main className="px-4 pt-3">
            {selectedNumber === null && (
              <div className="relative z-50 mx-auto mb-2.5 w-fit rounded-full bg-blue-600 px-3.5 py-1.5 text-center text-xs font-extrabold text-white shadow-lg">
                間違えた番号を1つタップしてみよう
              </div>
            )}

            <div
              className={
                selectedNumber === null
                  ? `relative z-40 rounded-2xl bg-[#F8FAFC] p-2 ${SPOTLIGHT_SHADOW} ring-4 ring-blue-300`
                  : "pointer-events-none select-none"
              }
            >
              <div className="grid grid-cols-5 gap-2">
                {numbers.map((num) => {
                  const isWrong = selectedNumber === num;
                  const isBookmark = num === bookmarkNumber;
                  const isPassed = !isWrong && num <= bookmarkNumber;

                  let cardStyle =
                    "border-slate-200 bg-white text-slate-700 hover:border-slate-300";
                  if (isWrong) {
                    cardStyle =
                      "border-rose-400 bg-rose-50 text-rose-700 ring-1 ring-rose-300/60";
                  } else if (isPassed) {
                    cardStyle =
                      "border-emerald-200 bg-emerald-50/70 text-emerald-800";
                  }

                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => {
                        if (selectedNumber === null) {
                          trackEvent("tutorial_step_completed", {
                            step: "grid_mark",
                          });
                        }
                        setSelectedNumber(num);
                      }}
                      className={`relative flex h-14 flex-col items-center justify-center rounded-xl border text-sm font-bold tabular-nums transition active:scale-95 ${cardStyle} ${
                        isBookmark ? "ring-2 ring-blue-600 ring-offset-1" : ""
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
                      {isWrong && (
                        <span className="absolute top-1 right-1.5 text-[10px] font-extrabold text-rose-500">
                          ×
                        </span>
                      )}
                      <span>{num}</span>
                      {isWrong && (
                        <span className="text-[10px] font-semibold text-rose-500">
                          0/{TUTORIAL_DEFAULTS.graduationStreak}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </main>

          {/* 下部フッター（Phase 2b で右ボタンのみ単独スポットライト） */}
          <footer className="pb-safe mt-auto border-t border-slate-200/80 bg-white px-4 py-3">
            {selectedNumber !== null && (
              <div className="relative z-50 mb-2.5 ml-auto w-fit rounded-full bg-blue-600 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-lg">
                記録できました！「翌日」に進めて復習してみよう
              </div>
            )}

            <div className="flex items-center justify-between gap-3">
              <div className="pointer-events-none text-xs text-slate-600 select-none">
                今回 × 追加:{" "}
                <span className="font-display text-sm font-extrabold text-rose-600">
                  {selectedNumber !== null ? 1 : 0}問
                </span>
                <span className="mx-1.5 text-slate-300">|</span>
                復習中:{" "}
                <span className="font-bold text-slate-800">
                  {selectedNumber !== null ? 1 : 0}問
                </span>
              </div>

              {selectedNumber !== null ? (
                <button
                  type="button"
                  onClick={() => {
                    trackEvent("tutorial_step_completed", {
                      step: "grid_next_day",
                    });
                    setStage("review");
                  }}
                  className={`relative z-40 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-extrabold text-white ${SPOTLIGHT_SHADOW} ring-4 ring-blue-300 transition hover:bg-blue-700 active:scale-[0.98]`}
                >
                  翌日へ進めて復習する
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <span className="pointer-events-none rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white opacity-40 select-none">
                  完了して戻る
                </span>
              )}
            </div>
          </footer>
        </div>
      )}

      {/* STEP 3: 本番 /review と同じ構成で、「○ 解けた」ボタンのみ単独スポットライト */}
      {stage === "review" && selectedNumber !== null && (
        <div className="flex flex-1 flex-col">
          {/* 本番同等の復習ヘッダー（暗転ロック） */}
          <div className="pointer-events-none border-b border-slate-200/80 bg-[#F8FAFC] select-none">
            <div className="flex items-center justify-between gap-2 px-3 py-2.5">
              <span className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-sm font-bold text-slate-700">
                <ArrowLeft className="h-4 w-4" />
                終了
              </span>
              <span className="min-w-0 flex-1 truncate text-center text-sm font-extrabold text-slate-900">
                {TUTORIAL_DEFAULTS.title}
              </span>
              <span className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold tabular-nums text-slate-700">
                残り 1 / 1
              </span>
            </div>
            <div className="h-1 w-full bg-slate-200">
              <div className="h-full w-0 bg-blue-600" />
            </div>
          </div>

          {/* 中央フォーカスカード（暗転下で内容が見える） */}
          <main className="pointer-events-none flex flex-1 flex-col items-center justify-center px-5 py-6 select-none">
            <div className="w-full rounded-3xl border border-slate-200/80 bg-white p-6 text-center shadow-sm">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                <span>📈</span>
                <span className="max-w-[200px] truncate">
                  {TUTORIAL_DEFAULTS.title}
                </span>
              </div>

              <div className="mt-6">
                <p className="text-xs font-bold tracking-widest text-slate-400 uppercase">
                  Question
                </p>
                <p className="font-display mt-1 text-6xl font-extrabold tracking-tight tabular-nums text-slate-900">
                  No.{selectedNumber}
                </p>
              </div>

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
              </div>

              <p className="mt-4 text-xs font-medium text-slate-400">
                前回：昨日（チュートリアル）
                <span className="mx-2">|</span>
                累計 ×：1回
              </p>
            </div>
          </main>

          {/* 下部親指エリア（「○ 解けた」ボタンのみ単独スポットライト） */}
          <footer className="pb-safe mt-auto border-t border-slate-200/80 bg-white px-4 pt-3 pb-3">
            <div className="relative z-50 mb-2.5 ml-auto w-fit rounded-full bg-blue-600 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-lg">
              翌日になりました！「○ 解けた」を押して卒業しよう
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="pointer-events-none flex flex-col items-center justify-center rounded-2xl border-2 border-rose-200 bg-rose-50 px-3 py-4 text-rose-700 select-none">
                <span className="flex items-center gap-1.5 text-lg font-extrabold">
                  <X className="h-5 w-5 stroke-[3]" />
                  まだ
                </span>
                <span className="mt-0.5 text-[11px] font-semibold text-rose-500">
                  明日もう1回
                </span>
              </div>

              <button
                type="button"
                onClick={handleFinishReview}
                className={`relative z-40 flex flex-col items-center justify-center rounded-2xl bg-blue-600 px-3 py-4 text-white ${SPOTLIGHT_SHADOW} ring-4 ring-blue-300 transition hover:bg-blue-700 active:scale-[0.98]`}
              >
                <span className="flex items-center gap-1.5 text-lg font-extrabold">
                  <Check className="h-5 w-5 stroke-[3]" />
                  解けた
                </span>
                <span className="mt-0.5 text-[11px] font-semibold text-blue-100">
                  これで卒業！🎉
                </span>
              </button>
            </div>

            <div className="pointer-events-none mt-2 flex w-full items-center justify-center gap-1 py-1.5 text-xs font-semibold text-slate-400 select-none">
              <SkipForward className="h-3.5 w-3.5" />
              今日はスキップ（キューの最後へ）
            </div>
          </footer>
        </div>
      )}

      {/* 完了画面（自動消去＋PWAステップまたは本番登録への分岐） */}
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

            <div className="space-y-2.5">
              {!isInstalledApp ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      trackEvent("tutorial_step_completed", {
                        step: "pwa_step",
                      });
                      setStage("pwa");
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 py-3.5 text-base font-extrabold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.99]"
                  >
                    つぎへ（ホーム画面に追加）
                    <ArrowRight className="h-5 w-5" />
                  </button>
                  <Link
                    href="/app?add=1"
                    onClick={() => {
                      markOnboardingDone();
                      trackEvent("pwa_guide_skipped", {
                        source: "tutorial_done",
                      });
                    }}
                    className="flex w-full items-center justify-center py-2 text-xs font-semibold text-slate-500 transition hover:text-slate-800"
                  >
                    スキップして自分の教材を登録する
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/app?add=1"
                    onClick={markOnboardingDone}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 py-3.5 text-base font-extrabold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.99]"
                  >
                    自分の最初の1冊を登録する
                    <ArrowRight className="h-5 w-5" />
                  </Link>
                  <Link
                    href="/app"
                    onClick={markOnboardingDone}
                    className="flex w-full items-center justify-center rounded-2xl border border-slate-200 bg-white py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
                  >
                    アプリホームを開く
                  </Link>
                </>
              )}
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex w-full items-center justify-center gap-1.5 py-2 text-xs font-semibold text-slate-400 hover:text-slate-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                もう一度体験する
              </button>
            </div>
          </div>
        </main>
      )}

      {/* 専用 PWA ホーム画面追加案内ステップ */}
      {stage === "pwa" && (
        <main className="flex flex-1 flex-col items-center justify-center px-4 py-6">
          <div className="w-full">
            <PwaInstallGuideCard
              deferredPrompt={deferredPrompt}
              onInstallPrompt={() => void handleInstallPrompt()}
              primaryAction={{ type: "link", href: "/app?add=1" }}
              onPrimaryClick={() => {
                markOnboardingDone();
                if (!isInstalledApp) {
                  trackEvent("pwa_guide_skipped", { source: "tutorial_pwa" });
                }
              }}
              backLabel="完了画面に戻る"
              onBack={() => setStage("done")}
              installed={isInstalledApp}
            />
          </div>
        </main>
      )}
    </div>
  );
}
