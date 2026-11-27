import { describe, expect, test } from "vitest";

import { escapeXml } from "../lib/helpers/xml.helper";

describe("escapeXml", () => {
  test("should escape the five XML special characters", () => {
    expect(escapeXml(`<a & "b" 'c'>`)).toBe(
      "&lt;a &amp; &quot;b&quot; &apos;c&apos;&gt;"
    );
  });

  test("should keep tab, line feed, carriage return and any legal character", () => {
    expect(escapeXml("a\tb\nc\rd ü  � 😀")).toBe("a\tb\nc\rd ü  � 😀");
  });

  test("should drop characters XML 1.0 cannot carry", () => {
    expect(escapeXml("a\0b\x1Fc\uD800d￾e￿")).toBe("abcde");
  });
});
