<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# トキナオシ（Tokinaoshi）AI向け開発規約

1. **仕様の正は `SPEC.md`**
   - 機能変更・データ構造変更時は `SPEC.md` も同期して更新する。
2. **ローカルファースト＆将来同期フィールドの維持**
   - `Book` / `Problem` の `id`（UUID）・`createdAt`・`updatedAt`・`deletedAt`（論理削除）・`graduatedAt` を削除・省略しない。
   - 物理削除ではなく論理削除（`deletedAt` 設定）を基本とする。
3. **日付計算はローカルタイムゾーン固定**
   - `new Date().toISOString().slice(0, 10)` はUTCズレを起こすため禁止。必ず `src/lib/date.ts` のローカル基準関数を使う。
4. **SSR / Next.js 16 規約**
   - IndexedDB（Dexie.js）や `window`、`canvas-confetti` はクライアントコンポーネント（`'use client'`）およびブラウザ実行時のみ参照する。
   - `useSearchParams()` を使うページは `<Suspense>` でラップする。
5. **著作権配慮**
   - 市販教材の問題文・解説・目次（章や単元構成）のプリセットをコードに埋め込まない。番号範囲の補助チップのみ可。
6. **PWA操作性**
   - 子画面には独自戻るヘッダーを必ず配置し、ボタン連打によるダブルタップズームを `touch-action: manipulation` で抑止する。
7. **ブランチ運用・バージョン管理（Netlify クレジット節約）**
   - 普段の開発は `develop` ブランチから機能ブランチを切って `develop` へマージする（`develop` は Netlify Branch preview で 0 クレジット確認可）。`main` へは直接マージしない。
   - 本番リリース（`develop` → `main`、Netlify 本番デプロイ 1回 15 クレジット消費）は変更がまとまったタイミングで実施する。
   - 本番リリース時は `package.json` の `"version"` と `src/components/SettingsSheet.tsx` のバージョン表記を更新し、`develop` → `main` の PR タイトルを `release: vX.Y.Z` にしてマージ後、GitHub Releases で同タグを作成する。
