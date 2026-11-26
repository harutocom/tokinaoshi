# トキナオシ（Tokinaoshi）

紙・PDFの参考書や問題集で**「間違えた問題番号だけ」**を1タップ登録し、忘却曲線ベースの間隔反復と連続○卒業を自動で回せる軽量PWAです。

詳しくは [SPEC.md](./SPEC.md) を参照してください。

## 主な特徴（Phase 1 MVP）

- **番号タップだけの10秒登録**：問題文の入力や写真撮影は不要
- **3つの復習モード**：
  - ⚡ 短期集中（毎日）
  - 📈 忘却曲線・標準（`1 → 3 → 7 → 14 → 30日`）
  - 🏔️ じっくり長期（`1 → 4 → 10 → 21 → 45日`）
- **教材ごとのカスタマイズ**：卒業に必要な連続○回数（1〜5回）と1日の復習上限（自動スライド）
- **しおり機能**：新規で何番まで進んだかを記録し、進捗バー・次回開始番号・グリッド自動タブ表示に連動
- **ローカルファースト＆PWA**：IndexedDB（Dexie.js）でオフライン0ms動作、JSONバックアップ／復元対応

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

# ユニットテスト実行
pnpm test

# リント＆本番ビルド確認
pnpm lint && pnpm build
```
