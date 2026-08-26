import { describe, expect, it } from "vitest";
import { ALL_CATEGORY, CATEGORY_GROUPS, categoryLabel, isValidCategory } from "./categories";

describe("categories", () => {
  it("defines all six TPB groups with their subcategories", () => {
    expect(CATEGORY_GROUPS.map((g) => g.code)).toEqual([100, 200, 300, 400, 500, 600]);
    const video = CATEGORY_GROUPS.find((g) => g.code === 200)!;
    expect(video.name).toBe("Video");
    expect(video.subcategories).toContainEqual({ code: 207, name: "HD Movies" });
  });

  it("accepts 0, every group code, and every subcategory code", () => {
    expect(isValidCategory(ALL_CATEGORY)).toBe(true);
    for (const g of CATEGORY_GROUPS) {
      expect(isValidCategory(g.code)).toBe(true);
      for (const s of g.subcategories) expect(isValidCategory(s.code)).toBe(true);
    }
  });

  it("rejects unknown codes", () => {
    expect(isValidCategory(12345)).toBe(false);
    expect(isValidCategory(-1)).toBe(false);
  });

  it("labels subcategories as Group › Sub", () => {
    expect(categoryLabel(207)).toBe("Video › HD Movies");
    expect(categoryLabel(200)).toBe("Video");
    expect(categoryLabel(ALL_CATEGORY)).toBe("All");
    expect(categoryLabel(99999)).toBe("Unknown");
  });
});
