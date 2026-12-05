import { getSiteUrl } from "@/lib/site";

export interface ReviewShareParams {
  completedCount: number;
  graduatedCount: number;
  siteUrl?: string;
}

/**
 * 復習完了画面から X でシェアする際の本文を生成する（プライバシー配慮で教材名は含めない）。
 */
export function buildReviewShareText({
  completedCount,
  graduatedCount,
}: Pick<ReviewShareParams, "completedCount" | "graduatedCount">): string {
  const headline =
    graduatedCount > 0
      ? `今日の復習 ${completedCount}問 完了！（${graduatedCount}問 卒業🎉）`
      : `今日の復習 ${completedCount}問 完了！`;

  return `${headline}\n紙・PDFの問題集で間違えた番号だけ解き直すアプリ #トキナオシ`;
}

/**
 * X（Twitter）投稿 Intent URL を生成する。
 */
export function buildReviewShareUrl({
  completedCount,
  graduatedCount,
  siteUrl,
}: ReviewShareParams): string {
  const text = buildReviewShareText({ completedCount, graduatedCount });
  const params = new URLSearchParams({
    text,
    url: siteUrl ?? getSiteUrl(),
  });
  return `https://twitter.com/intent/tweet?${params.toString()}`;
}
