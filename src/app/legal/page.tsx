import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, ExternalLink } from "lucide-react";
import { getExternalLinks } from "@/lib/links";

export const metadata: Metadata = {
  title: "利用規約・プライバシーポリシー",
  description:
    "トキナオシの利用規約およびプライバシーポリシー（端末内データ保存・匿名アクセス解析の取り扱い）をご案内します。",
  alternates: {
    canonical: "/legal",
  },
};

const TERMS_SECTIONS = [
  {
    title: "1. 本サービスの概要",
    body: "「トキナオシ」（以下「本サービス」）は、紙・PDF等の問題集や参考書における学習進捗・誤答番号を端末内で管理するための無料 Web アプリケーション（PWA）です。",
  },
  {
    title: "2. データの保存と消失に関する免責",
    body: "本サービスの学習データ（教材情報・問題番号・復習履歴・しおり等）は、利用者の端末ブラウザ内（IndexedDB）に保存されます。ブラウザのキャッシュ・サイトデータ削除、iPhone / Safari における通常タブの7日間未アクセス時の自動削除仕様、端末の故障・紛失・機種変更、OS やブラウザのアップデート等によりデータが消失した場合でも、運営者はデータの復旧および損害について一切の責任を負いません。重要な記録については、設定画面の JSON バックアップ機能を定期的にご利用ください。",
  },
  {
    title: "3. 著作権および入力データ",
    body: "本サービスには市販教材の問題文・解説・画像・目次データ等は収録しておりません。利用者は自身の学習範囲内で教材タイトルや章名・番号を登録するものとし、第三者の著作権その他の権利を侵害する態様での利用を行わないものとします。",
  },
  {
    title: "4. 禁止事項",
    body: "本サービスに対する不正アクセス、過度な負荷を与える行為、運営や他の利用者の妨害となる行為、法令または公序良俗に反する行為を禁止します。",
  },
  {
    title: "5. サービス内容の変更・終了・免責",
    body: "運営者は、事前の通知なく本サービスの内容の変更・追加・停止または終了を行うことがあります。また、本サービスの利用または利用不能により生じた損害について、運営者に故意または重過失がある場合を除き責任を負いません。",
  },
] as const;

const PRIVACY_SECTIONS = [
  {
    title: "1. 端末内に保存される学習データ",
    body: "利用者が登録した教材名、章名、問題番号、復習履歴、しおり位置などの学習データは、すべて利用者の端末ブラウザ内（IndexedDB）にのみ保存され、運営者のサーバーへ送信・保存されることはありません。",
  },
  {
    title: "2. アクセス解析（PostHog）について",
    body: "本サービスは、UI 改善および離脱箇所・利用状況の把握のために、アクセス解析ツール「PostHog」を利用する場合があります。計測される情報は画面遷移（個別教材の識別子を除いた汎用パス）や機能利用回数などの匿名統計イベントのみであり、教材タイトルや問題番号など個人の学習内容を特定できる情報は送信しません。",
  },
  {
    title: "3. 外部リンク・お問い合わせ",
    body: "設定画面等から外部フォーム（Google フォーム等）や SNS（X 等）、応援リンクへ移動した場合、移動先サービスにおける個人情報の取り扱いは各サービスのプライバシーポリシーに従います。",
  },
] as const;

export default function LegalPage() {
  const { feedbackUrl, xUrl } = getExternalLinks();

  return (
    <div className="min-h-dvh bg-[#F8FAFC] text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-[#F8FAFC]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 text-white">
              <CheckCircle2 className="h-4 w-4" />
            </div>
            <span className="text-sm font-extrabold text-slate-900">
              トキナオシ
            </span>
          </Link>

          <Link
            href="/app"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            アプリに戻る
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            利用規約・プライバシーポリシー
          </h1>
          <p className="mt-2 text-xs font-medium text-slate-500">
            最終改定日：2026年12月5日
          </p>
        </div>

        <section className="space-y-5 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-2xs sm:p-8">
          <h2 className="border-b border-slate-100 pb-3 text-lg font-extrabold text-slate-900">
            利用規約
          </h2>
          <div className="space-y-5">
            {TERMS_SECTIONS.map((sec) => (
              <div key={sec.title}>
                <h3 className="text-sm font-bold text-slate-900">
                  {sec.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {sec.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-5 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-2xs sm:p-8">
          <h2 className="border-b border-slate-100 pb-3 text-lg font-extrabold text-slate-900">
            プライバシーポリシー
          </h2>
          <div className="space-y-5">
            {PRIVACY_SECTIONS.map((sec) => (
              <div key={sec.title}>
                <h3 className="text-sm font-bold text-slate-900">
                  {sec.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {sec.body}
                </p>
              </div>
            ))}

            <div>
              <h3 className="text-sm font-bold text-slate-900">
                4. お問い合わせ窓口
              </h3>
              {feedbackUrl || xUrl ? (
                <div className="mt-2 flex flex-wrap gap-3">
                  {feedbackUrl && (
                    <a
                      href={feedbackUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                    >
                      お問い合わせ・ご意見フォーム
                      <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                    </a>
                  )}
                  {xUrl && (
                    <a
                      href={xUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                    >
                      開発者 X アカウント
                      <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                    </a>
                  )}
                </div>
              ) : (
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  お問い合わせ窓口は現在準備中です。公開後に設定画面および本ページへ掲載いたします。
                </p>
              )}
            </div>
          </div>
        </section>

        <div className="flex items-center justify-center gap-4 text-xs text-slate-500">
          <Link href="/" className="font-semibold hover:text-slate-900">
            トップページへ
          </Link>
          <span aria-hidden="true">·</span>
          <Link href="/app" className="font-semibold hover:text-slate-900">
            アプリへ戻る
          </Link>
        </div>
      </main>
    </div>
  );
}
