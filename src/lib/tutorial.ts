export const TUTORIAL_DEFAULTS = {
  title: "お試し問題集",
  startNumber: 1,
  endNumber: 15,
  quickEndNumbers: [10, 15, 20] as const,
  minEndNumber: 5,
  maxEndNumber: 30,
  graduationStreak: 3,
} as const;

/**
 * チュートリアル用の問題数上限（5〜30）をクランプする。不正値時はデフォルト 15 を返す。
 */
export function clampTutorialEndNumber(value: number): number {
  if (!Number.isFinite(value)) {
    return TUTORIAL_DEFAULTS.endNumber;
  }
  const rounded = Math.round(value);
  return Math.max(
    TUTORIAL_DEFAULTS.minEndNumber,
    Math.min(TUTORIAL_DEFAULTS.maxEndNumber, rounded)
  );
}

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
