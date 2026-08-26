import { describe, expect, it } from "vitest";
import { PAGE_SIZE, paginate } from "./paginate";

describe("paginate", () => {
  const items = Array.from({ length: 75 }, (_, i) => i);

  it("slices the requested page and reports totals", () => {
    const result = paginate(items, 2);
    expect(PAGE_SIZE).toBe(30);
    expect(result.totalItems).toBe(75);
    expect(result.totalPages).toBe(3);
    expect(result.items).toEqual(Array.from({ length: 30 }, (_, i) => 30 + i));
  });

  it("clamps out-of-range pages into range", () => {
    expect(paginate(items, 0).page).toBe(1);
    expect(paginate(items, 99).page).toBe(3);
    expect(paginate(items, 99).items.length).toBe(15);
  });

  it("never yields fewer than one page", () => {
    const result = paginate([], 1);
    expect(result.totalPages).toBe(1);
    expect(result.items).toEqual([]);
  });
});
