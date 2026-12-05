export const TUTORIAL_BOOK = {
  title: "サンプル問題集（お試し用）",
  startNumber: 1,
  endNumber: 15,
  bookmarkNumber: 10,
  modeLabel: "📈 忘却曲線（1→3→7→14→30日）",
  graduationStreak: 3,
} as const;

/**
 * チュートリアルの番号選択をトグルし、昇順ソートされた新しい配列を返す。
 */
export function toggleTutorialNumber(
  selected: readonly number[],
  num: number
): number[] {
  if (selected.includes(num)) {
    return selected.filter((n) => n !== num);
  }
  return [...selected, num].sort((a, b) => a - b);
}
