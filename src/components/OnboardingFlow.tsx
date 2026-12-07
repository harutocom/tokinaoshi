"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  PlayCircle,
  Plus,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { PwaInstallGuideCard } from "@/components/PwaInstallGuideCard";
import { trackEvent } from "@/lib/analytics";
import { markOnboardingDone } from "@/lib/onboarding";
import {
  type BeforeInstallPromptEvent,
  useIsStandalonePwa,
} from "@/lib/pwa";

interface OnboardingFlowProps {
  onStartAddBook: () => void;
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

/** 初回利用時のオンボーディング（チュートリアル導線・即登録スキップ・PWAガイド） */
export function OnboardingFlow({ onStartAddBook }: OnboardingFlowProps) {
  const isStandalone = useIsStandalonePwa();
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

  useEffect(() => {
    trackEvent("onboarding_step_viewed", {
      step,
      is_standalone: isInstalledApp,
    });
  }, [step, isInstalledApp]);

  const handleInstallPrompt = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    trackEvent("pwa_install_prompt_result", {
      outcome: outcome === "accepted" ? "accepted" : "dismissed",
      source: "onboarding",
    });
    setDeferredPrompt(null);
    if (outcome === "accepted") {
      setInstalledViaPrompt(true);
    }
  };

  if (step === 2 && !isInstalledApp) {
    return (
      <PwaInstallGuideCard
        deferredPrompt={deferredPrompt}
        onInstallPrompt={() => void handleInstallPrompt()}
        primaryAction={{ type: "button", onClick: onStartAddBook }}
        onPrimaryClick={() => {
          markOnboardingDone();
          trackEvent("pwa_guide_skipped", { source: "onboarding" });
        }}
        backLabel="使い方の説明に戻る"
        onBack={() => setStep(1)}
      />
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
        <Link
          href="/demo"
          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.99]"
        >
          <PlayCircle className="h-5 w-5" />
          使い方を体験しながらはじめる（約15秒）
        </Link>

        <button
          type="button"
          onClick={() => {
            markOnboardingDone();
            if (!isInstalledApp) {
              trackEvent("pwa_guide_skipped", { source: "onboarding" });
            }
            onStartAddBook();
          }}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
        >
          <Plus className="h-4 w-4 text-slate-500" />
          スキップしてすぐ自分の教材を登録する
        </button>

        {!isInstalledApp && (
          <button
            type="button"
            onClick={() => setStep(2)}
            className="inline-flex w-full items-center justify-center gap-1 py-1.5 text-xs font-semibold text-blue-600 transition hover:text-blue-800"
          >
            <Smartphone className="h-3.5 w-3.5" />
            ホーム画面への追加方法を見る
          </button>
        )}
      </div>
    </section>
  );
}
