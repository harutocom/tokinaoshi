# トキナオシ（Tokinaoshi）仕様書 (`SPEC.md`)

> 本ファイルは『トキナオシ』の仕様の正（Single Source of Truth）です。

## 1. コンセプトと解決する課題

**『トキナオシ』**は、紙・PDFの参考書や問題集における**「間違えた問題番号だけ」を1タップ登録し、間隔反復スケジュールと連続○卒業を自動管理する軽量PWA**です。

- **問題文・解説・写真はアプリに入れない**：勉強の主役は手元の紙の本・PDF（GoodNotes等）のままにし、登録の手間（約10秒）とサーバー原価を極小化する。
- **破綻しない復習設計**：サボって復習が溜まっても赤字で責めず、教材ごとの「1日の復習上限（デフォルト30問）」で自動スライスして翌日以降へスライドする。
- **気持ちよい卒業**：教材ごとの連続○回数（デフォルト2〜4回）を達成すると、紙吹雪とともに卒業（復習キューから消去）される。

---

## 2. フェーズ計画

- **Phase 1（現在・ローカル完結MVP）**
  - Next.js (App Router) + TypeScript + Tailwind CSS + Dexie.js (IndexedDB) + PWA。
  - ログイン不要・データ操作は端末ローカル完結（API通信なし・0ms応答。圏外からの新規起動など完全オフライン対応は Service Worker 導入時に拡張）。まずは個人のTOEIC・資格勉強で使い込みUXを磨く。
- **Phase 2（公開＆収益化）**
  - 認証＋クラウド同期＋Stripe買い切り課金（例：無料2冊・ローカル保存／買い切りで冊数無制限＋クラウド同期）。
  - iOS SafariのITP（通常タブで7日未操作だとローカルデータが消去される仕様）を踏まえ、「消えないクラウド同期・複数端末共有」を課金価値の核とする。
- **Phase 3（拡張アイデア・使いながら判断）**
  - 忘却曲線に基づく「卒業済み問題のたまの掘り起こし」、任意1行メモ、毎朝のリマインド通知など。

---

## 3. コア学習仕様

### 3.1 復習モード（教材ごとに3モードから選択）

| モードID | 表示名 | 復習間隔（正解ごとの日数） | デフォルト卒業条件 | 主な用途 |
| --- | --- | --- | --- | --- |
| `daily` | ⚡ 短期集中（毎日） | `1日 → 1日 → 1日…` | 2連続○ | 単語帳、1問1答、直前期 |
| `forgetting_curve` | 📈 忘却曲線（標準） | `1日 → 3日 → 7日 → 14日 → 30日` | 3連続○ | 問題集全般の王道 |
| `long_term` | 🏔️ じっくり長期 | `1日 → 4日 → 10日 → 21日 → 45日` | 4連続○ | 試験2〜3ヶ月前からの長期定着 |

### 3.2 回答判定・卒業・1日上限ルール

- **「○ 解けた」**：
  - `streak` を `+1`、`reviewCount` を `+1`。
  - `streak >= book.graduationStreak` に達したら `status = 'graduated'`、`graduatedAt = now`、`nextReviewDate = null` にして卒業。
  - 未達の場合は、`intervals[Math.min(newStreak, intervals.length - 1)]` 日後を `nextReviewDate` に設定。
- **「× まだ」**：
  - `streak = 0` にリセット、`wrongCount + 1`、`reviewCount + 1`、`status = 'active'`、`graduatedAt = null`。
  - `nextReviewDate` は `intervals[0]`（1日後＝明日）に設定。
- **1日上限スライス**：
  - 対象は `deletedAt === null && status === 'active' && nextReviewDate <= today`（ローカルタイムゾーンの `YYYY-MM-DD`）。
  - 優先順：`nextReviewDate` 昇順 → `streak` 昇順（苦手な問題を優先） → `number` 昇順。
  - 当日すでに回答した件数（`ReviewLog` の当日件数）を `dailyLimit` から差し引いた残枠分だけキューに載せる（`dailyLimit === 0` は無制限）。超過分はエラーや赤字警告にせず、翌日以降へ自然にスライド表示する。

### 3.3 しおり（新規進捗）

- 教材ごとに任意の現在地しおり（`bookmarkNumber`、章分け教材では `bookmarkSectionId` も保持）を1本保持できる。
- ホームの進捗バー・次回開始位置（`No.xxx` または `章名 No.xxx`）・番号グリッドの初期タブ自動選択・色分け（未着手／通過済）に利用する。

### 3.4 章（セクション）分け

- 教材登録時に「通し番号のみ」または「章・パート分け（章ごとに番号範囲を持つ）」を選択できる（市販本の目次プリセットは収録せず、ユーザーが自由に章名と番号範囲を登録する）。
- 章分け教材では、番号グリッド上部タブが章名になり、章内の問題は縦スクロールで一覧表示される。復習画面では問題番号の上に章名バッジを表示する。

---

## 4. 画面構成（3画面＋シート）

1. **ホーム (`/`)**
   - 今日の復習ヒーローカード（全教材合算の残件数・自動スライド注記・`今日の復習をはじめる` ボタン）
   - 教材一覧カード（しおり進捗バー、今日/復習中/卒業件数、カード上部タップ（`›`）で番号グリッドへ遷移・下部は `復習` ボタンのみ）
   - 教材0件時の2ステップオンボーディング（使い方3ステップ → PWAホーム画面追加ガイド。PWAスタンドアロン起動時は自動スキップ、`beforeinstallprompt` / `storage.persist()` 対応）
2. **問題番号グリッド (`/books/[id]`)**
   - スティッキー戻るヘッダー・教材編集ボタン
   - しおりバー（数値変更モーダル・`しおり指定モード` トグル）
   - 100問ごと横スクロールタブ（初期表示で現在しおりのタブを自動選択）
   - 5列番号グリッド（未着手／通過済／×復習中／卒業済の4状態表示、×解除時の元に戻すスナックバー、卒業済みの誤タップ確認）
3. **復習実行画面 (`/review` および `/review?bookId=...`)**
   - スティッキー終了ヘッダー＋進捗バー
   - 巨大 `No. xxx` カード・連続○ドット・前回履歴・`1つ戻す (Undo)`
   - 下部親指エリアの巨大2ボタン（`× まだ` / `○ 解けた` ＋次回予定日プレビュー）＋`今日はスキップ`
   - 卒業時の紙吹雪演出、完了サマリー画面
4. **モーダル・シート**
   - `BookFormSheet`: 教材の追加・編集・削除（番号レンジクイックボタンは数値のみ。著作権配慮で市販本の目次プリセットは収録しない）
   - `SettingsSheet`: JSONエクスポート・インポート（バリデーション付き）、iPhone（Safari / Chrome 両対応）・Android Chrome 向け「ホーム画面に追加」ガイド（iOS で通常タブとホーム画面アプリの保存領域が分かれる旨の注記を含む）

---

## 5. データモデル（ローカルファースト＋将来同期対応）

すべての主要レコードに `UUID`・`createdAt`・`updatedAt`・`deletedAt`（論理削除）を持たせ、Phase 2のクラウド同期とPhase 3の卒業問題掘り起こし（`graduatedAt`・`ReviewLog`）を破壊的変更なしで追加できる構造にする。

- **`books`**: `id`, `title`, `startNumber`, `endNumber`, `sections?` (`{ id, title, startNumber, endNumber }[]`), `mode`, `graduationStreak`, `dailyLimit`, `bookmarkNumber`, `bookmarkSectionId?`, `sortOrder`, `createdAt`, `updatedAt`, `deletedAt`
- **`problems`**: `id`, `bookId`, `sectionId?`, `number`, `status`, `streak`, `wrongCount`, `reviewCount`, `nextReviewDate`, `lastReviewedAt`, `graduatedAt`, `createdAt`, `updatedAt`, `deletedAt`
- **`reviewLogs`**: `id`, `bookId`, `problemId`, `sectionId?`, `sectionTitle?`, `problemNumber`, `result`, `streakBefore`, `streakAfter`, `graduated`, `reviewedAt`, `reviewDate`

---

## 6. 著作権・プラットフォーム配慮

- 市販教材の問題文・解説・画像・**目次（章/単元構成）**のプリセット収録は行わない（編集著作物侵害リスクの回避）。
- 日付判定はUTC（`toISOString().slice(0, 10)`）ではなく、**端末ローカルタイムゾーンの `YYYY-MM-DD`** で統一する。
- PWAスタンドアロン表示時に戻る手段を失わないよう、子画面に独自戻るヘッダーを常設し、`touch-action: manipulation` で連打ズームを防止する。
