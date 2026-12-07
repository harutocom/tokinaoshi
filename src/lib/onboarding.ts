"use client";

import { useSyncExternalStore } from "react";

export const ONBOARDING_DONE_STORAGE_KEY = "tokinaoshi_onboarding_done";
const ONBOARDING_DONE_EVENT = "tokinaoshi:onboarding-done";

/**
 * localStorage からオンボーディング完了済みかどうかを SSR 安全に取得する。
 */
export function getOnboardingDoneSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(ONBOARDING_DONE_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * オンボーディング完了（またはスキップ）を localStorage に保存し、同一タブ内の購読者へ通知する。
 */
export function markOnboardingDone(): void {
  if (typeof window === "undefined") return;
  try {
    if (window.localStorage.getItem(ONBOARDING_DONE_STORAGE_KEY) === "1") {
      return;
    }
    window.localStorage.setItem(ONBOARDING_DONE_STORAGE_KEY, "1");
  } catch {
    // ストレージ制限下でも画面遷移を妨げない
  }
  window.dispatchEvent(new Event(ONBOARDING_DONE_EVENT));
}

function subscribeOnboardingDone(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const handleStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === ONBOARDING_DONE_STORAGE_KEY) {
      callback();
    }
  };
  const handleCustom = () => {
    callback();
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(ONBOARDING_DONE_EVENT, handleCustom);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(ONBOARDING_DONE_EVENT, handleCustom);
  };
}

/**
 * オンボーディングを完了またはスキップ済みかどうかを SSR 安全に購読するフック。
 */
export function useOnboardingDone(): boolean {
  return useSyncExternalStore(
    subscribeOnboardingDone,
    getOnboardingDoneSnapshot,
    () => false
  );
}

/**
 * アプリホームで初回オンボーディングカードを表示すべきかを判定する。
 * iPhone ではブラウザタブと PWA でストレージが分離されるため、PWA スタンドアロン起動時は常にスキップする。
 */
export function shouldShowOnboarding(params: {
  bookCount: number;
  isStandalone: boolean;
  onboardingDone: boolean;
}): boolean {
  return params.bookCount === 0 && !params.isStandalone && !params.onboardingDone;
}
