const DATE_STR_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/**
 * Date オブジェクトから端末のローカルタイムゾーン基準で YYYY-MM-DD 文字列を返す。
 * toISOString() は UTC 基準で日本時間の深夜〜朝に前日ズレを起こすため使用しない。
 */
export function getTodayDateStr(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

/**
 * YYYY-MM-DD をローカル日付の Date(00:00:00) に変換する。
 */
export function parseLocalDateStr(dateStr: string): Date {
  if (!DATE_STR_PATTERN.test(dateStr)) {
    throw new Error(`Invalid YYYY-MM-DD date string: ${dateStr}`);
  }
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/**
 * YYYY-MM-DD に日数を加算したローカル日付 YYYY-MM-DD を返す。
 */
export function addDays(dateStr: string, days: number): string {
  const date = parseLocalDateStr(dateStr);
  date.setDate(date.getDate() + days);
  return getTodayDateStr(date);
}

/**
 * 2つのローカル日付文字列（from -> to）の日数差を返す。
 */
export function diffDays(fromDateStr: string, toDateStr: string): number {
  const from = parseLocalDateStr(fromDateStr);
  const to = parseLocalDateStr(toDateStr);
  const utcFrom = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const utcTo = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((utcTo - utcFrom) / 86_400_000);
}

/**
 * ISO文字列または YYYY-MM-DD 文字列からローカルカレンダー日付 YYYY-MM-DD を取り出す。
 */
export function toLocalDateStr(isoOrDateStr: string): string {
  if (DATE_STR_PATTERN.test(isoOrDateStr)) {
    return isoOrDateStr;
  }
  const parsed = new Date(isoOrDateStr);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Invalid date string: ${isoOrDateStr}`);
  }
  return getTodayDateStr(parsed);
}

/**
 * 過去日・当日を「今日」「昨日」「N日前」のように表記する。
 */
export function formatRelativeDays(
  isoOrDateStr: string | null,
  todayStr: string = getTodayDateStr()
): string {
  if (!isoOrDateStr) return "未実施";
  const targetDateStr = toLocalDateStr(isoOrDateStr);
  const delta = diffDays(targetDateStr, todayStr);
  if (delta === 0) return "今日";
  if (delta === 1) return "昨日";
  if (delta > 1) return `${delta}日前`;
  if (delta === -1) return "明日";
  return `${Math.abs(delta)}日後`;
}
