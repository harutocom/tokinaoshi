import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Download,
  Layers,
  ShieldCheck,
  Sparkles,
  Timer,
} from "lucide-react";
import { TrackedLink } from "@/components/TrackedLink";
import { SITE_DESCRIPTION, SITE_NAME, getSiteUrl } from "@/lib/site";

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "番号だけ1タップで×登録",
    description:
      "問題文の入力も写真撮影も不要。紙の問題集や GoodNotes の PDF を解いたあと、間違えた問題番号だけをタップして記録します。通し番号だけでなく章（セクション）分けにも対応。",
    icon: Layers,
  },
  {
    step: "02",
    title: "忘却曲線＆1日上限で自動出題",
    description:
      "「短期集中（毎日）」「忘却曲線（1→3→7→14→30日）」「じっくり長期」から選ぶだけ。サボって溜まっても1日の上限枠（初期値30問）で自動スライドし、赤字で責めません。",
    icon: Timer,
  },
  {
    step: "03",
    title: "連続○で卒業・他アプリと併用OK",
    description:
      "自分で決めた連続正解回数を達成すると紙吹雪とともに卒業。単機能＆広告ゼロなので、学習記録は Studyplus、暗記カードは Anki など今使っているアプリと無理なく併用できます。",
    icon: Sparkles,
  },
] as const;

const USE_CASES = [
  {
    tag: "英語・語学",
    title: "TOEIC・英検の公式問題集や文法特急の周回に",
    description:
      "Part 5 のひっかけ問題や長文で落とした番号だけをピックアップ。間違えた問題だけを最短ルートで何周も回せます。",
  },
  {
    tag: "資格試験",
    title: "基本情報・簿記・宅建の過去問・予想模試に",
    description:
      "章ごとのパート分けと「しおり」機能で、全問のうち今どこまで新規を進めたかを把握しつつ、過去の×を並行して潰せます。",
  },
  {
    tag: "大学・高校受験",
    title: "分厚いチャート式や一問一答の「○回連続正解」管理に",
    description:
      "付箋だらけになりがちな紙の参考書から付箋管理を外出し。卒業基準（1〜5連続○）を変えれば直前期の総復習にも使えます。",
  },
] as const;

const LOCAL_FIRST_POINTS = [
  {
    title: "アカウント登録なし・即スタート",
    description: "メールアドレスもパスワードも不要。開いた瞬間に最初の1冊を登録できます。",
    icon: CheckCircle2,
  },
  {
    title: "端末内保存でサクサク0ms応答",
    description: "すべての学習データは端末内の IndexedDB に保存。一覧表示や○×記録のたびに通信待ちしません。",
    icon: ShieldCheck,
  },
  {
    title: "しおり＆JSONバックアップ標準装備",
    description: "新規の現在地を記録する「しおり」に加え、いつでも JSON で書き出し・復元でき機種変更も安心です。",
    icon: Download,
  },
] as const;

const FAQS = [
  {
    question: "本当に無料で使えますか？アカウント登録は必要ですか？",
    answer:
      "はい、完全無料・登録不要で使えます。アプリ内広告も表示されないため、集中を切らさず勉強に使えます。",
  },
  {
    question: "紙の本だけでなく、iPad の PDF（GoodNotes 等）でも使えますか？",
    answer:
      "はい。トキナオシには問題文や画像を一切入れない設計なので、紙の参考書・PDF教材・Web問題集など媒体を問わず問題番号だけで管理できます。",
  },
  {
    question: "保存したデータは消えませんか？機種変更時はどうなりますか？",
    answer:
      "データは端末のブラウザ内（IndexedDB）に保存されます。Android（Chrome）には「7日間開かないと自動削除」のような仕様はありませんが、ブラウザのサイトデータ削除時や端末の容量不足で消えることがあります。iPhone は通常のブラウザタブのまま7日間開かないと自動削除される仕様があるため、iPhone・Android ともにホーム画面への追加と、機種変更前や定期的な JSON バックアップ（設定画面から書き出し・復元）をおすすめしています。",
  },
  {
    question: "市販教材の問題文や目次は登録されていますか？",
    answer:
      "著作権保護のため、市販教材の問題文・解説・目次構成などのプリセットデータは収録していません。教材名や章名・番号範囲はユーザー自身で自由に登録してご利用いただく仕組みです。",
  },
] as const;

const PREVIEW_GRID_CELLS = [
  { num: 36, state: "passed" },
  { num: 37, state: "wrong" },
  { num: 38, state: "passed" },
  { num: 39, state: "graduated" },
  { num: 40, state: "passed" },
  { num: 41, state: "passed" },
  { num: 42, state: "wrong" },
  { num: 43, state: "bookmark" },
  { num: 44, state: "todo" },
  { num: 45, state: "todo" },
] as const;

export default function LandingPage() {
  const siteUrl = getSiteUrl();

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: SITE_NAME,
        applicationCategory: "EducationalApplication",
        operatingSystem: "Web, iOS, Android",
        url: `${siteUrl}/`,
        description: SITE_DESCRIPTION,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "JPY",
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: FAQS.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      },
    ],
  };

  return (
    <div className="min-h-dvh bg-[#F8FAFC] text-slate-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* ヘッダー */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-[#F8FAFC]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <span className="block text-base font-extrabold tracking-tight text-slate-900">
                トキナオシ
              </span>
              <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
                番号だけの解き直し管理
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <a
              href="#how-it-works"
              className="hidden text-sm font-semibold text-slate-600 transition hover:text-slate-900 sm:inline-block"
            >
              使い方
            </a>
            <a
              href="#faq"
              className="hidden text-sm font-semibold text-slate-600 transition hover:text-slate-900 sm:inline-block"
            >
              FAQ
            </a>
            <TrackedLink
              href="/app"
              cta="header_open"
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white shadow-xs transition hover:bg-blue-700 active:scale-[0.99]"
            >
              アプリを開く
              <ArrowRight className="h-4 w-4" />
            </TrackedLink>
          </div>
        </div>
      </header>

      <main>
        {/* ヒーローセクション */}
        <section className="mx-auto max-w-5xl px-4 pt-10 pb-14 sm:px-6 sm:pt-16 sm:pb-20">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-8">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-bold text-blue-700">
                <span>無料</span>
                <span aria-hidden="true">・</span>
                <span>登録不要</span>
                <span aria-hidden="true">・</span>
                <span>広告ゼロ</span>
              </div>

              <h1 className="mt-4 text-[1.65rem] leading-[1.3] font-extrabold tracking-tight text-slate-900 sm:text-4xl sm:leading-[1.25] lg:text-[2.75rem] lg:leading-[1.22]">
                <span className="inline-block">間違えた</span>
                <span className="inline-block">
                  <span className="text-blue-600">「問題番号だけ」</span>
                </span>
                <span className="inline-block">記録すれば、</span>
                <span className="inline-block">次に解く日を</span>
                <span className="inline-block">自動で管理。</span>
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                紙・PDF問題集の解き直しに特化。問題文の入力も、カメラ撮影もいりません。間違えた番号を10秒で記録するだけで、忘却曲線に合わせて「今日やるべき問題」を毎日自動で出題します。
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                <TrackedLink
                  href="/app"
                  cta="start_app"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 px-7 py-4 text-base font-extrabold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700 active:scale-[0.99]"
                >
                  今すぐ無料で使う
                  <ArrowRight className="h-5 w-5" />
                </TrackedLink>
                <TrackedLink
                  href="/demo"
                  cta="try_tutorial"
                  className="inline-flex items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-4 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
                >
                  使い方を体験してみる
                </TrackedLink>
              </div>

              <p className="mt-4 text-xs text-slate-500">
                ※ iPhone・Android・PC のブラウザですぐ使え、ホーム画面追加（PWA）にも対応しています。
              </p>
            </div>

            {/* UI プレビューカード（2画面を少しずらして配置） */}
            <div className="lg:col-span-5">
              <div className="mx-auto max-w-md">
                {/* 背面カード：番号グリッド画面 (/books/[id]) */}
                <div className="mr-5 rounded-3xl border border-slate-200/90 bg-white p-4 pb-8 shadow-md shadow-slate-900/5 sm:mr-10">
                  <div className="mb-2.5 flex items-center justify-between gap-2 text-[11px] font-bold">
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-600">
                      番号グリッド画面
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <Bookmark className="h-3 w-3 text-blue-600" />
                        しおり No.43
                      </span>
                      <span className="text-rose-600">× 復習中 2問</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5 text-center text-xs font-bold tabular-nums">
                    {PREVIEW_GRID_CELLS.map((cell) => {
                      const cls =
                        cell.state === "wrong"
                          ? "border-rose-300 bg-rose-50 text-rose-700"
                          : cell.state === "graduated"
                            ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                            : cell.state === "bookmark"
                              ? "border-blue-500 bg-blue-50 text-blue-700 ring-1 ring-blue-500"
                              : cell.state === "passed"
                                ? "border-slate-200 bg-slate-100 text-slate-500"
                                : "border-slate-200 bg-white text-slate-700";
                      return (
                        <div
                          key={cell.num}
                          className={`rounded-lg border py-1.5 ${cls}`}
                        >
                          {cell.num}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 前面カード：復習画面 (/review) */}
                <div className="relative z-10 -mt-5 ml-5 space-y-3 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xl shadow-slate-900/10 sm:-mt-6 sm:ml-10">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
                        復習画面
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 font-bold text-slate-700">
                        📈 忘却曲線モード
                      </span>
                    </div>
                    <span className="shrink-0 font-bold text-slate-400">
                      残り 3 / 12
                    </span>
                  </div>

                  <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-5 text-center">
                    <span className="inline-block rounded-lg bg-blue-50 px-2.5 py-0.5 text-xs font-extrabold text-blue-700">
                      第2章 演習問題
                    </span>
                    <p className="font-display mt-1 text-5xl font-extrabold tracking-tight tabular-nums text-slate-900">
                      No.42
                    </p>

                    <div className="mt-4 flex flex-col items-center gap-1.5">
                      <div className="flex items-center gap-2">
                        <span className="h-3.5 w-3.5 rounded-full bg-blue-600" />
                        <span className="h-3.5 w-3.5 rounded-full bg-blue-600" />
                        <span className="h-3.5 w-3.5 rounded-full border border-slate-300 bg-white" />
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-800">
                        <Sparkles className="h-3 w-3" />
                        あと1回 ○ で卒業！
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl border border-rose-200 bg-rose-50/70 py-2.5 text-center">
                      <span className="block text-sm font-extrabold text-rose-700">
                        ✕ まだ
                      </span>
                      <span className="block text-[10px] font-semibold text-rose-500">
                        明日もう1回
                      </span>
                    </div>
                    <div className="rounded-xl bg-blue-600 py-2.5 text-center text-white shadow-xs">
                      <span className="block text-sm font-extrabold">
                        ◯ 解けた
                      </span>
                      <span className="block text-[10px] font-semibold text-blue-100">
                        これで卒業！🎉
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3ステップ */}
        <section
          id="how-it-works"
          className="border-y border-slate-200/80 bg-white py-14 sm:py-20"
        >
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-extrabold tracking-wider text-blue-600 uppercase">
                How It Works
              </p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                参考書周回の「めんどう」を引き算した3ステップ
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
                重たいノート作りや写真登録をやめて、「×の記録」と「次の復習日」だけを徹底的に軽くしました。
              </p>
            </div>

            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {HOW_IT_WORKS.map((item) => {
                const Icon = item.icon;
                return (
                  <article
                    key={item.step}
                    className="rounded-3xl border border-slate-200/80 bg-[#F8FAFC] p-6"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-xs">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="font-display text-2xl font-extrabold text-slate-300">
                        {item.step}
                      </span>
                    </div>
                    <h3 className="mt-4 text-lg font-extrabold text-slate-900">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {item.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 用途・SEO セクション */}
        <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-extrabold tracking-wider text-blue-600 uppercase">
              Use Cases
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              あらゆる問題集の解き直し・参考書周回に
            </h2>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {USE_CASES.map((item) => (
              <article
                key={item.title}
                className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-2xs"
              >
                <span className="inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                  {item.tag}
                </span>
                <h3 className="mt-3 text-base font-extrabold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </article>
            ))}
          </div>

          {/* ローカルファースト設計 */}
          <div className="mt-10 rounded-3xl border border-blue-100 bg-gradient-to-br from-blue-50/80 via-white to-indigo-50/70 p-6 sm:p-8">
            <h3 className="text-lg font-extrabold text-slate-900 sm:text-xl">
              勉強の集中を邪魔しないシンプル設計
            </h3>
            <div className="mt-5 grid gap-5 md:grid-cols-3">
              {LOCAL_FIRST_POINTS.map((point) => {
                const Icon = point.icon;
                return (
                  <div key={point.title} className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-blue-600 shadow-xs">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {point.title}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {point.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section
          id="faq"
          className="border-t border-slate-200/80 bg-white py-14 sm:py-20"
        >
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <h2 className="text-center text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              よくある質問
            </h2>
            <dl className="mt-8 space-y-4">
              {FAQS.map((faq) => (
                <div
                  key={faq.question}
                  className="rounded-2xl border border-slate-200/80 bg-[#F8FAFC] p-5"
                >
                  <dt className="text-sm font-extrabold text-slate-900 sm:text-base">
                    Q. {faq.question}
                  </dt>
                  <dd className="mt-2 text-sm leading-relaxed text-slate-600">
                    {faq.answer}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* ボトム CTA */}
        <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-16">
          <div className="rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-700 px-6 py-10 text-center text-white shadow-lg sm:px-10 sm:py-12">
            <h2 className="text-2xl font-extrabold sm:text-3xl">
              まずは1冊、間違えた番号から。
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-blue-100 sm:text-base">
              アカウント作成は不要です。今手元にある参考書のタイトルと問題番号を入れるだけで、今日からの解き直しサイクルが始まります。
            </p>
            <TrackedLink
              href="/app"
              cta="bottom_start"
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-8 py-4 text-base font-extrabold text-blue-700 shadow-sm transition hover:bg-blue-50 active:scale-[0.99]"
            >
              トキナオシをはじめる
              <ArrowRight className="h-5 w-5" />
            </TrackedLink>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2 font-bold text-slate-700">
            <CheckCircle2 className="h-4 w-4 text-blue-600" />
            <span>トキナオシ</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <Link href="/app" className="font-semibold hover:text-slate-900">
              アプリを開く
            </Link>
            <Link href="/legal" className="font-semibold hover:text-slate-900">
              利用規約・プライバシーポリシー
            </Link>
            <span>© 2026 トキナオシ</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
