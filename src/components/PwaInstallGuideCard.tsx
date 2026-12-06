"use client";

import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Plus,
  Smartphone,
} from "lucide-react";
import type { BeforeInstallPromptEvent } from "@/lib/pwa";

type PrimaryAction =
  | { type: "button"; onClick: () => void }
  | { type: "link"; href: string };

interface PwaInstallGuideCardProps {
  deferredPrompt: BeforeInstallPromptEvent | null;
  onInstallPrompt: () => void;
  primaryAction: PrimaryAction;
  primaryLabel?: string;
  onPrimaryClick?: () => void;
  backLabel: string;
  onBack: () => void;
  installed?: boolean;
}

/**
 * ホーム画面追加（PWA）案内カード。オンボーディング・チュートリアル双方で共通利用する。
 */
export function PwaInstallGuideCard({
  deferredPrompt,
  onInstallPrompt,
  primaryAction,
  primaryLabel = "このまま最初の教材を登録する",
  onPrimaryClick,
  backLabel,
  onBack,
  installed = false,
}: PwaInstallGuideCardProps) {
  const ctaClassName =
    "inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.99]";

  return (
    <section className="rounded-3xl border border-blue-100 bg-white p-6 shadow-sm">
      <div className="text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <Smartphone className="h-7 w-7" />
        </div>
        {installed && (
          <div className="mt-3 inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            ホーム画面に追加済み ✓
          </div>
        )}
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
          onClick={onInstallPrompt}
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
        {primaryAction.type === "link" ? (
          <Link
            href={primaryAction.href}
            onClick={onPrimaryClick}
            className={ctaClassName}
          >
            <Plus className="h-5 w-5" />
            {primaryLabel}
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => {
              onPrimaryClick?.();
              primaryAction.onClick();
            }}
            className={ctaClassName}
          >
            <Plus className="h-5 w-5" />
            {primaryLabel}
          </button>
        )}
        <button
          type="button"
          onClick={onBack}
          className="inline-flex w-full items-center justify-center gap-1.5 py-2 text-xs font-semibold text-slate-500 transition hover:text-slate-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {backLabel}
        </button>
      </div>
    </section>
  );
}
