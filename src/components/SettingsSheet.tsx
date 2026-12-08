"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  Download,
  ExternalLink,
  FileText,
  Globe,
  Heart,
  MessageSquare,
  Smartphone,
  Upload,
  X,
} from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import {
  exportAllDataAsPayload,
  parseBackupJson,
  restoreFromBackupPayload,
} from "@/lib/backup";
import { getTodayDateStr } from "@/lib/date";
import { getExternalLinks } from "@/lib/links";
import type { BackupPayload } from "@/types/models";

interface SettingsSheetProps {
  open: boolean;
  onClose: () => void;
}

export function SettingsSheet({ open, onClose }: SettingsSheetProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingPayload, setPendingPayload] = useState<BackupPayload | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const handleExport = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    setBusy(true);
    try {
      const payload = await exportAllDataAsPayload();
      const json = JSON.stringify(payload, null, 2);
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `tokinaoshi-backup-${getTodayDateStr()}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      trackEvent("backup_exported", {
        book_count: payload.data.books.filter((b) => b.deletedAt === null)
          .length,
        problem_count: payload.data.problems.filter((p) => p.deletedAt === null)
          .length,
      });
      setStatusMessage("バックアップファイル（JSON）を保存しました");
    } catch {
      setErrorMessage("バックアップの作成に失敗しました");
    } finally {
      setBusy(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMessage(null);
    setStatusMessage(null);
    setPendingPayload(null);

    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = parseBackupJson(text);
      setPendingPayload(parsed);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "ファイルの読み込みに失敗しました"
      );
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingPayload) return;
    setBusy(true);
    setErrorMessage(null);
    try {
      await restoreFromBackupPayload(pendingPayload);
      const bookCount = pendingPayload.data.books.filter(
        (b) => b.deletedAt === null
      ).length;
      const problemCount = pendingPayload.data.problems.filter(
        (p) => p.deletedAt === null
      ).length;
      trackEvent("backup_imported", {
        book_count: bookCount,
        problem_count: problemCount,
      });
      setStatusMessage(`復元しました（教材 ${bookCount}冊）`);
      setPendingPayload(null);
    } catch {
      setErrorMessage("復元処理中にエラーが発生しました");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 backdrop-blur-[1px] sm:items-center"
      onClick={onClose}
    >
      <div
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 pb-safe shadow-xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">設定・バックアップ</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="閉じる"
            className="rounded-full p-2 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5">
          {/* iOS ホーム画面追加ガイド */}
          <section className="rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <Smartphone className="h-4 w-4 text-blue-600" />
              <span>スマホのホーム画面に追加する（推奨）</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              現在の学習データはこの端末のブラウザ内に保存されます。特に iPhone
              では通常のタブのまま7日間開かないとブラウザ内データが自動削除される仕様があり、通常タブとホーム画面アプリでは保存領域も分かれるため、早めのホーム画面追加（または下の JSON バックアップでの移行）がおすすめです。
            </p>
            <ol className="mt-2.5 space-y-1 text-xs font-medium text-slate-700">
              <li>
                1. iPhone は Safari・Chrome どちらの共有ボタン（□↑）からも追加できます（Android は Chrome の右上メニュー ⋮）
              </li>
              <li>2.「ホーム画面に追加」をタップ</li>
              <li>3. 右上の「追加」を押すとアプリのように全画面で使えます</li>
            </ol>
          </section>

          {/* バックアップと復元 */}
          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
            <h3 className="text-sm font-bold text-slate-900">
              データのバックアップ・復元
            </h3>
            <p className="text-xs leading-relaxed text-slate-500">
              機種変更前や定期的な保険として、すべての教材・問題・復習履歴を JSON
              ファイルに書き出せます。
            </p>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                disabled={busy}
                onClick={handleExport}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-100 disabled:opacity-60"
              >
                <Download className="h-4 w-4 text-blue-600" />
                JSONを書き出す
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-100 disabled:opacity-60"
              >
                <Upload className="h-4 w-4 text-emerald-600" />
                JSONから復元
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            {pendingPayload && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5">
                <p className="text-xs font-bold text-amber-900">
                  バックアップを復元しますか？
                </p>
                <p className="mt-1 text-xs text-amber-800">
                  教材{" "}
                  {
                    pendingPayload.data.books.filter((b) => b.deletedAt === null)
                      .length
                  }
                  冊・問題{" "}
                  {
                    pendingPayload.data.problems.filter((p) => p.deletedAt === null)
                      .length
                  }
                  件のデータで現在の端末データを置き換えます。
                </p>
                <div className="mt-2.5 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingPayload(null)}
                    className="flex-1 rounded-lg border border-slate-200 bg-white py-1.5 text-xs font-bold text-slate-700"
                  >
                    キャンセル
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleConfirmRestore}
                    className="flex-1 rounded-lg bg-amber-600 py-1.5 text-xs font-bold text-white"
                  >
                    上書きして復元
                  </button>
                </div>
              </div>
            )}

            {statusMessage && (
              <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                {statusMessage}
              </p>
            )}
            {errorMessage && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {errorMessage}
              </p>
            )}
          </section>

          {/* サポート・情報 */}
          {(() => {
            const { feedbackUrl, xUrl, supportUrl } = getExternalLinks();
            const externalItems = [
              feedbackUrl
                ? {
                    key: "feedback" as const,
                    href: feedbackUrl,
                    label: "ご意見・不具合報告（Google フォーム）",
                    icon: MessageSquare,
                    iconClass: "text-blue-600",
                  }
                : null,
              xUrl
                ? {
                    key: "x" as const,
                    href: xUrl,
                    label: "開発者 X（アップデート情報）",
                    icon: ExternalLink,
                    iconClass: "text-slate-600",
                  }
                : null,
              supportUrl
                ? {
                    key: "support" as const,
                    href: supportUrl,
                    label: "開発を応援する（チップ）",
                    icon: Heart,
                    iconClass: "text-rose-500",
                  }
                : null,
            ].filter((item): item is NonNullable<typeof item> => item !== null);

            return (
              <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4">
                <h3 className="text-sm font-bold text-slate-900">
                  サポート・情報
                </h3>
                <div className="divide-y divide-slate-100">
                  {externalItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <a
                        key={item.key}
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          trackEvent("external_link_clicked", {
                            target: item.key,
                          })
                        }
                        className="flex items-center justify-between gap-2 py-2.5 text-xs font-semibold text-slate-700 transition hover:text-slate-950"
                      >
                        <span className="flex items-center gap-2">
                          <Icon className={`h-4 w-4 ${item.iconClass}`} />
                          {item.label}
                        </span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      </a>
                    );
                  })}

                  <Link
                    href="/legal"
                    onClick={() => {
                      trackEvent("external_link_clicked", { target: "legal" });
                      onClose();
                    }}
                    className="flex items-center justify-between gap-2 py-2.5 text-xs font-semibold text-slate-700 transition hover:text-slate-950"
                  >
                    <span className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-slate-500" />
                      利用規約・プライバシーポリシー
                    </span>
                  </Link>

                  <Link
                    href="/"
                    onClick={onClose}
                    className="flex items-center justify-between gap-2 pt-2.5 pb-0.5 text-xs font-semibold text-slate-700 transition hover:text-slate-950"
                  >
                    <span className="flex items-center gap-2">
                      <Globe className="h-4 w-4 text-slate-500" />
                      トキナオシについて（トップページ）
                    </span>
                  </Link>
                </div>
              </section>
            );
          })()}

          <p className="text-center text-[11px] text-slate-400">
            トキナオシ v1.0.2 (Local-first PWA)
          </p>
        </div>
      </div>
    </div>
  );
}
