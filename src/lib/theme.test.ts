import { describe, expect, it } from "vitest";
import { parseThemePreference, resolveTheme, THEME_BOOTSTRAP_SCRIPT } from "./theme";

describe("parseThemePreference", () => {
  it.each(["light", "dark", "system"] as const)("accepts %s", (theme) => {
    expect(parseThemePreference(theme)).toBe(theme);
  });

  it.each([null, undefined, "", "Dark", "auto", 1])(
    "defaults invalid value %j to system",
    (value) => {
      expect(parseThemePreference(value)).toBe("system");
    },
  );
});

describe("resolveTheme", () => {
  it("keeps explicit themes independent of the system preference", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });

  it("resolves system from the operating system preference", () => {
    expect(resolveTheme("system", false)).toBe("light");
    expect(resolveTheme("system", true)).toBe("dark");
  });
});

describe("THEME_BOOTSTRAP_SCRIPT", () => {
  it("contains the fixed storage key and accepted preferences", () => {
    expect(THEME_BOOTSTRAP_SCRIPT).toContain("theblackbay-theme");
    expect(THEME_BOOTSTRAP_SCRIPT).toContain('stored === "light"');
    expect(THEME_BOOTSTRAP_SCRIPT).toContain('stored === "dark"');
    expect(THEME_BOOTSTRAP_SCRIPT).toContain('stored === "system"');
  });
});
