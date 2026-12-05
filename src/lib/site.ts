export const SITE_NAME = "トキナオシ";

export const SITE_DEFAULT_TITLE =
  "トキナオシ | 紙・PDF問題集の解き直し・参考書周回アプリ（無料PWA）";

export const SITE_DESCRIPTION =
  "紙やPDFの参考書・問題集で間違えた「問題番号だけ」を1タップ登録。忘却曲線ベースの間隔反復と連続○卒業で効率よく解き直せる、登録不要・広告ゼロの無料PWAアプリ。";

const FALLBACK_SITE_URL = "https://tokinaoshi.vercel.app";

/**
 * 公開サイトURLを返す（NEXT_PUBLIC_SITE_URL が設定されていればそちらを優先）。
 */
export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  if (raw && (raw.startsWith("https://") || raw.startsWith("http://"))) {
    return raw;
  }
  return FALLBACK_SITE_URL;
}
