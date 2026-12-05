export interface ExternalLinks {
  xUrl: string | null;
  feedbackUrl: string | null;
  supportUrl: string | null;
}

/**
 * 外部リンク文字列を検証し、安全な https:// URL のみを返す。
 * 未設定・不正 URL・http/javascript スキーム等は null を返す。
 */
export function parseSafeExternalUrl(raw?: string): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * 環境変数（NEXT_PUBLIC_*）から設定済みの外部リンクのみを返す。
 * Next.js クライアントバンドルで確実にインライン展開されるよう静的プロパティ参照を用いる。
 */
export function getExternalLinks(): ExternalLinks {
  return {
    xUrl: parseSafeExternalUrl(process.env.NEXT_PUBLIC_X_URL),
    feedbackUrl: parseSafeExternalUrl(process.env.NEXT_PUBLIC_FEEDBACK_URL),
    supportUrl: parseSafeExternalUrl(process.env.NEXT_PUBLIC_SUPPORT_URL),
  };
}
