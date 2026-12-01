import { z } from "zod";
import { ALL_CATEGORY, categoryParentCode } from "./categories";
import { infoHashSchema, type TorrentSummary } from "./torrent-model";

export const KNABEN_BASE_URL = "https://api.knaben.org";

// Knaben and APIBay have different category trees. Retain the app's category URLs
// where the provider has an equivalent, and leave unmatched subcategories empty.
const categoryMap = new Map<number, number[]>([
  [100, [1000000]], [101, [1001000, 1002000, 6007000]], [102, [1003000]],
  [104, [1002000]], [199, [1005000, 1006000]],
  [200, [2000000, 3000000, 6000000, 1004000]], [201, [3000000]],
  [202, [3004000]], [203, [1004000, 6005000]], [205, [2000000]],
  [207, [3001000, 3003000]], [208, [2001000, 2003000]], [209, [3007000]],
  [299, [2008000, 3008000, 6000000]],
  [300, [4002000, 4003000, 4004000, 8000000]], [301, [4002000]],
  [302, [4003000]], [303, [4004000]], [304, [8000000]], [305, [8002000]],
  [306, [8001000]], [399, [8003000]],
  [400, [4001000, 7000000]], [401, [4001000]],
  [403, [7001000, 7002000, 7003000, 7004000]], [404, [7007000]],
  [405, [7011000, 7012000]], [406, [7005000, 7006000, 7010000, 7013000]],
  [499, [7008000, 7009000, 7014000, 7015000]],
  [500, [5000000]], [501, [5001000]], [503, [5002000]],
  [504, [5003000]], [599, [5004000, 5005000]],
  [600, [9000000, 10000000]], [601, [9001000]], [602, [9002000]],
  [699, [9003000, 9004000, 9005000, 10001000]],
]);

const listingCategories = new Map<number, number>([
  [1000000, 100], [1001000, 101], [1002000, 104], [1003000, 102],
  [1004000, 203], [1005000, 199], [1006000, 199],
  [2000000, 205], [2001000, 208], [2002000, 205], [2003000, 208], [2008000, 299],
  [3000000, 201], [3001000, 207], [3002000, 201], [3003000, 207],
  [3004000, 202], [3005000, 201], [3006000, 201], [3007000, 209], [3008000, 299],
  [4000000, 300], [4001000, 401], [4002000, 301], [4003000, 302], [4004000, 303],
  [5000000, 500], [5001000, 501], [5002000, 503], [5003000, 504], [5004000, 599], [5005000, 599],
  [6000000, 299], [6001000, 299], [6002000, 299], [6003000, 299], [6004000, 299],
  [6005000, 203], [6006000, 601], [6007000, 101], [6008000, 299],
  [7000000, 400], [7001000, 403], [7002000, 403], [7003000, 403], [7004000, 403],
  [7005000, 406], [7006000, 406], [7007000, 404], [7008000, 499], [7009000, 499],
  [7010000, 406], [7011000, 405], [7012000, 405], [7013000, 406], [7014000, 499],
  [8000000, 304], [8001000, 306], [8002000, 305], [8003000, 399],
  [9000000, 600], [9001000, 601], [9002000, 602], [9003000, 699],
  [9004000, 699], [9005000, 699], [10000000, 699], [10001000, 699],
]);

export function knabenListingParams(category: number | "all", size: number): URLSearchParams | undefined {
  const params = new URLSearchParams({ o: "seeders", d: "desc", s: String(size) });
  if (category === "all" || category === ALL_CATEGORY) return params;
  const mapped = categoryMap.get(category);
  if (!mapped) return undefined;
  params.set("c", mapped.join(","));
  if (categoryParentCode(category) === 500) params.set("xxx", "");
  return params;
}

const rowSchema = z.object({
  hash: infoHashSchema.nullish(),
  title: z.string().min(1),
  categoryId: z.array(z.number()),
  seeders: z.number().nullish(),
  peers: z.number().nullish(),
  bytes: z.number().nullish(),
  date: z.string().nullish(),
  description: z.string().nullish(),
});

export const knabenPayloadSchema = z.object({ hits: z.array(z.unknown()) });

export function knabenRows(hits: unknown[]): { summary: TorrentSummary; description: string }[] {
  const rows = new Map<string, { summary: TorrentSummary; description: string }>();
  let validRows = 0;
  for (const hit of hits) {
    const parsed = rowSchema.safeParse(hit);
    if (!parsed.success) continue;
    validRows += 1;
    const { hash, title, categoryId, seeders, peers, bytes, date, description } = parsed.data;
    if (!hash) continue;
    const infoHash = hash.toUpperCase();
    if (rows.has(infoHash)) continue;

    const added = Date.parse(date ?? "");
    const subcategories = categoryId.filter((code) => code % 1_000_000 !== 0);
    const category = [...subcategories, ...categoryId]
      .map((code) => listingCategories.get(code)).find((code) => code !== undefined);
    rows.set(infoHash, {
      summary: {
        id: infoHash,
        name: title,
        infoHash,
        category: category ?? 699,
        seeders: seeders ?? 0,
        leechers: peers ?? 0,
        sizeBytes: bytes ?? 0,
        addedUnix: Number.isFinite(added) ? Math.floor(added / 1_000) : undefined,
      },
      description: description ?? "",
    });
  }
  if (hits.length && validRows === 0) throw new Error("Invalid Knaben listing payload");
  return [...rows.values()];
}
