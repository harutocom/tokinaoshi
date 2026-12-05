"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  PlayCircle,
  Plus,
  Smartphone,
  Sparkles,
} from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

interface OnboardingFlowProps {
  onStartAddBook: () => void;
  onStartDemo?: () => void;
  demoBusy?: boolean;
}

const STEPS = [
  {
    number: "1",
    title: "番号だけ1タップで × 登録",
    description:
      "問題文や写真はいりません。紙やPDFの問題集で間違えた番号だけ記録。",
  },
  {
    number: "2",
    title: "忘却曲線で今日の問題だけ自動出題",
    description:
      "次に解く日を自動計算。溜まりすぎても1日の上限で安心。",
  },
  {
    number: "3",
    title: "連続○で卒業・他アプリと併用OK",
    description:
      "紙吹雪で達成感。Studyplus や Anki の邪魔をしない引き算設計。",
  },
] as const;

function getStandaloneSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    nav.standalone === true
  );
}

function subscribeStandalone(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const media = window.matchMedia("(display-mode: standalone)");
  media.addEventListener("change", callback);
  return () => {
    media.removeEventListener("change", callback);
  };
}

/** 初回利用時の2ステップオンボーディング（使い方概要 + PWAホーム画面追加ガイド） */
export function OnboardingFlow({
  onStartAddBook,
  onStartDemo,
  demoBusy = false,
}: OnboardingFlowProps) {
  const isStandalone = useSyncExternalStore(
    subscribeStandalone,
    getStandaloneSnapshot,
    () => false,
  );
  const [step, setStep] = useState<1 | 2>(1);
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installedViaPrompt, setInstalledViaPrompt] = useState(false);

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
        handleBeforeInstallPrompt,
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const isInstalledApp = isStandalone || installedViaPrompt;

  const handleInstallPrompt = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    if (outcome === "accepted") {
      setInstalledViaPrompt(true);
    }
  };

  if (step === 2 && !isInstalledApp) {
    return (
      <section className="rounded-3xl border border-blue-100 bg-white p-6 shadow-sm">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
            <Smartphone className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-xl font-extrabold text-slate-900">
            ホーム画面に追加すると安心です
          </h2>
        </div>

        <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs leading-relaxed text-amber-950">
          <span className="font-bold">iPhone の方へ重要なお知らせ：</span>
          ブラウザのタブとホーム画面のアプリは
          <span className="font-bold">データの保存先が別</span>
          になります。
          <span className="font-bold">最初の教材を登録する前に</span>
          ホーム画面へ追加しておくと、データを引き継げるうえ Safari の7日間自動削除も防げます。
        </div>

        {deferredPrompt && (
          <button
            type="button"
            onClick={handleInstallPrompt}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-blue-200 bg-blue-50 px-5 py-3 text-sm font-bold text-blue-700 transition hover:bg-blue-100 active:scale-[0.99]"
          >
            <Download className="h-4 w-4" />
            ホーム画面に追加する
          </button>
        )}

        <div className="mt-4 space-y-2.5 rounded-2xl bg-slate-50 p-4 text-xs text-slate-700">
          <div>
            <p className="font-bold text-slate-900">iPhone（Safari / Chrome）</p>
            <p className="mt-0.5 leading-relaxed">
              共有ボタン（□↑）→「ホーム画面に追加」→ 右上の「追加」
            </p>
          </div>
          <div className="border-t border-slate-200/80 pt-2.5">
            <p className="font-bold text-slate-900">Android（Chrome）</p>
            <p className="mt-0.5 leading-relaxed">
              右上のメニュー（⋮）→「ホーム画面に追加」または「アプリをインストール」
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            onClick={onStartAddBook}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.99]"
          >
            <Plus className="h-5 w-5" />
            このまま最初の教材を登録する
          </button>
          <button
            type="button"
            onClick={() => setStep(1)}
            className="inline-flex w-full items-center justify-center gap-1.5 py-2 text-xs font-semibold text-slate-500 transition hover:text-slate-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            使い方の説明に戻る
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-3xl border border-blue-100 bg-white p-6 shadow-sm">
      <div className="text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <Sparkles className="h-7 w-7" />
        </div>
        {isInstalledApp && (
          <div className="mt-3 inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {isStandalone ? "アプリとして起動中 ✓" : "ホーム画面に追加済み ✓"}
          </div>
        )}
        <h2 className="mt-3 text-xl font-extrabold text-slate-900">
          まずは1冊、登録してみよう
        </h2>
      </div>

      <ol className="mt-5 space-y-3">
        {STEPS.map((item) => (
          <li
            key={item.number}
            className="flex items-start gap-3 rounded-2xl bg-slate-50/90 p-3.5"
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-extrabold text-white">
              {item.number}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900">{item.title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                {item.description}
              </p>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-5 space-y-2.5">
        {isInstalledApp ? (
          <button
            type="button"
            onClick={onStartAddBook}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.99]"
          >
            <Plus className="h-5 w-5" />
            最初の教材を登録する
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.99]"
            >
              つぎへ（ホーム画面に追加）
              <ArrowRight className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={onStartAddBook}
              className="inline-flex w-full items-center justify-center py-2 text-xs font-semibold text-slate-500 transition hover:text-slate-800"
            >
              スキップして最初の教材を登録する
            </button>
          </>
        )}
        {onStartDemo && (
          <div className="border-t border-slate-100 pt-2.5">
            <button
              type="button"
              disabled={demoBusy}
              onClick={onStartDemo}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 disabled:opacity-60"
            >
              <PlayCircle className="h-4 w-4 text-blue-600" />
              {demoBusy
                ? "サンプル教材を準備中..."
                : "まずはサンプル教材で10秒体験する"}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
