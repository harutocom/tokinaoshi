# トキナオシ（Tokinaoshi）

紙・PDFの参考書や問題集で**「間違えた問題番号だけ」**を1タップ登録し、忘却曲線ベースの間隔反復と連続○卒業を自動で回せる軽量PWAです。

詳しくは [SPEC.md](./SPEC.md) を参照してください。

## 主な特徴（Phase 1 MVP）

- **番号タップだけの10秒登録**：問題文の入力や写真撮影は不要
- **通し番号 & 章（セクション）分け対応**：通し番号のみの教材に加え、章ごとに番号範囲を持つ教材にも対応（市販本の目次プリセットは持たずユーザーが自由に作成）
- **3つの復習モード**：
  - ⚡ 短期集中（毎日）
  - 📈 忘却曲線・標準（`1 → 3 → 7 → 14 → 30日`）
  - 🏔️ じっくり長期（`1 → 4 → 10 → 21 → 45日`）
- **教材ごとのカスタマイズ**：卒業に必要な連続○回数（1〜5回）と1日の復習上限（自動スライド）
- **しおり機能**：新規で何番まで進んだかを記録し、進捗バー・次回開始番号・100問タブ／章タブの初期自動表示に連動
- **初回オンボーディング & PWAホーム画面追加ガイド**：0冊時の2ステップ導入（使い方3ステップ → ホーム画面追加案内、PWA起動時は自動スキップ、`beforeinstallprompt` / `storage.persist()` 対応、iPhone Safari/Chrome・Android Chrome手順）
- **ローカルファースト＆PWA**：IndexedDB（Dexie.js）でデータ保存を端末内に完結（操作時の通信待ち0ms）、JSONバックアップ／復元対応（※圏外での新規起動・完全オフライン対応は今後 Service Worker 導入で対応予定）

## 技術スタック

- Next.js (App Router) / React / TypeScript
- Tailwind CSS
- Dexie.js + `dexie-react-hooks`（IndexedDB）
- `lucide-react` / `canvas-confetti`
- Vitest

## ローカル開発コマンド

```bash
# 開発サーバー起動
pnpm dev

# スマホ実機確認用（LAN公開）
pnpm dev -H 0.0.0.0

# ユニットテスト実行
pnpm test

# 型チェック・リント＆本番ビルド確認
pnpm exec tsc --noEmit && pnpm lint && pnpm build
```
