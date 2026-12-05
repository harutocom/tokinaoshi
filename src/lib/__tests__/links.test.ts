import { describe, expect, it } from "vitest";
import { parseSafeExternalUrl } from "@/lib/links";

describe("parseSafeExternalUrl", () => {
  it("空文字や undefined は null を返す", () => {
    expect(parseSafeExternalUrl(undefined)).toBeNull();
    expect(parseSafeExternalUrl("")).toBeNull();
    expect(parseSafeExternalUrl("   ")).toBeNull();
  });

  it("有効な https URL は前後の空白を除去して返す", () => {
    expect(parseSafeExternalUrl("  https://x.com/example  ")).toBe(
      "https://x.com/example"
    );
    expect(parseSafeExternalUrl("https://docs.google.com/forms/d/e/123/viewform")).toBe(
      "https://docs.google.com/forms/d/e/123/viewform"
    );
  });

  it("https 以外のスキームや不正な文字列は null を返す", () => {
    expect(parseSafeExternalUrl("http://example.com")).toBeNull();
    expect(parseSafeExternalUrl("javascript:alert(1)")).toBeNull();
    expect(parseSafeExternalUrl("not-a-url")).toBeNull();
  });
});
