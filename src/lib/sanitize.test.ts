import { describe, expect, it } from "vitest";
import { sanitizeDescription } from "./sanitize";

describe("sanitizeDescription", () => {
  it("strips script tags and their contents", () => {
    expect(sanitizeDescription("<p>ok</p><script>alert(1)</script>")).toBe("<p>ok</p>");
  });

  it("strips event handler attributes", () => {
    expect(sanitizeDescription('<img src="https://x.test/a.jpg" onerror="alert(1)">'))
      .toBe('<img src="https://x.test/a.jpg" />');
  });

  it("keeps benign formatting markup", () => {
    const html = "<p><b>bold</b> and <i>italic</i></p>";
    expect(sanitizeDescription(html)).toBe(html);
  });

  it("drops javascript: URLs", () => {
    expect(sanitizeDescription('<a href="javascript:alert(1)">x</a>')).not.toContain("javascript:");
  });
});
