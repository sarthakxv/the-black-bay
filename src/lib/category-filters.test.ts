import { NextRequest } from "next/server";
import { afterEach, expect, it, vi } from "vitest";
import { GET as search } from "../app/api/torrents/search/route";
import { GET as top } from "../app/api/torrents/top/route";
import { CATEGORY_GROUPS } from "./categories";

afterEach(() => vi.unstubAllGlobals());

const filters = CATEGORY_GROUPS.flatMap(group => [group, ...group.subcategories]);

it.each(filters)("queries Knaben for $code ($name) in search and Top", async ({ code }) => {
  const fetchMock = vi.fn(async (url: string) => {
    const params = new URL(url).searchParams;
    expect(params.get("c")).toMatch(/^\d+(,\d+)*$/);
    expect(params.has("xxx")).toBe(code >= 500 && code < 600);
    return Response.json({ hits: [{ hash: "a".repeat(40), title: "Test", categoryId: [Number(params.get("c")!.split(",")[0])] }] });
  });
  vi.stubGlobal("fetch", fetchMock);
  const options = { headers: { cookie: "tbb-adult=on" } };
  const results = await search(new NextRequest(`http://localhost/search?q=test&cat=${code}`, options));
  const ranking = await top(new NextRequest(`http://localhost/top?category=${code}`, options));
  expect(await results.json()).toHaveLength(1);
  expect(await ranking.json()).toHaveLength(1);
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

it.each([103, 204, 206, 210, 402, 407, 408, 502, 505, 506, 603, 604, 605, "201abc"])(
  "rejects unavailable category %s without an unfiltered request",
  async code => {
    const fetchMock = vi.fn(async () => Response.json({ hits: [] }));
    vi.stubGlobal("fetch", fetchMock);
    expect((await search(new NextRequest(`http://localhost/search?q=test&cat=${code}`))).status).toBe(400);
    expect((await top(new NextRequest(`http://localhost/top?category=${code}`))).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  },
);
