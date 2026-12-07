import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ONBOARDING_DONE_STORAGE_KEY,
  getOnboardingDoneSnapshot,
  markOnboardingDone,
  shouldShowOnboarding,
} from "@/lib/onboarding";

const originalWindow = globalThis.window;

afterEach(() => {
  if (originalWindow === undefined) {
    // @ts-expect-error Node テスト環境での復元
    delete globalThis.window;
  } else {
    globalThis.window = originalWindow;
  }
  vi.restoreAllMocks();
});

describe("shouldShowOnboarding", () => {
  it("Web初回かつ0冊のときのみ true を返す", () => {
    expect(
      shouldShowOnboarding({
        bookCount: 0,
        isStandalone: false,
        onboardingDone: false,
      })
    ).toBe(true);
  });

  it("PWAスタンドアロン起動時は0冊でも false を返す", () => {
    expect(
      shouldShowOnboarding({
        bookCount: 0,
        isStandalone: true,
        onboardingDone: false,
      })
    ).toBe(false);
  });

  it("オンボーディング完了済みなら0冊・Web起動でも false を返す", () => {
    expect(
      shouldShowOnboarding({
        bookCount: 0,
        isStandalone: false,
        onboardingDone: true,
      })
    ).toBe(false);
  });

  it("教材が1冊以上ある場合は常に false を返す", () => {
    expect(
      shouldShowOnboarding({
        bookCount: 1,
        isStandalone: false,
        onboardingDone: false,
      })
    ).toBe(false);
  });
});

describe("onboarding localStorage helpers", () => {
  it("window 未定義（SSR/Node）環境では false を返し例外を出さない", () => {
    expect(getOnboardingDoneSnapshot()).toBe(false);
    expect(() => markOnboardingDone()).not.toThrow();
  });

  it("markOnboardingDone で localStorage 保存とカスタムイベント発火が行われる", () => {
    const store = new Map<string, string>();
    const dispatchEvent = vi.fn();

    globalThis.window = {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => {
          store.set(key, value);
        },
      },
      dispatchEvent,
    } as unknown as Window & typeof globalThis;

    expect(getOnboardingDoneSnapshot()).toBe(false);

    markOnboardingDone();
    expect(store.get(ONBOARDING_DONE_STORAGE_KEY)).toBe("1");
    expect(getOnboardingDoneSnapshot()).toBe(true);
    expect(dispatchEvent).toHaveBeenCalledTimes(1);

    // すでに保存済みなら二重イベントを発火しない
    markOnboardingDone();
    expect(dispatchEvent).toHaveBeenCalledTimes(1);
  });

  it("localStorage が例外を投げても落ちない", () => {
    const dispatchEvent = vi.fn();

    globalThis.window = {
      localStorage: {
        getItem: () => {
          throw new Error("SecurityError");
        },
        setItem: () => {
          throw new Error("QuotaExceededError");
        },
      },
      dispatchEvent,
    } as unknown as Window & typeof globalThis;

    expect(getOnboardingDoneSnapshot()).toBe(false);
    expect(() => markOnboardingDone()).not.toThrow();
    expect(dispatchEvent).toHaveBeenCalledTimes(1);
  });
});
