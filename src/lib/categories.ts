export interface Category {
  code: number;
  name: string;
}

export interface CategoryGroup extends Category {
  subcategories: Category[];
}

export const ALL_CATEGORY = 0;

export const CATEGORY_GROUPS: CategoryGroup[] = [
  {
    code: 100,
    name: "Audio",
    subcategories: [
      { code: 101, name: "Music" },
      { code: 102, name: "Audio Books" },
      { code: 103, name: "Sound Clips" },
      { code: 104, name: "FLAC" },
      { code: 199, name: "Other" },
    ],
  },
  {
    code: 200,
    name: "Video",
    subcategories: [
      { code: 201, name: "Movies" },
      { code: 202, name: "Movies DVDR" },
      { code: 203, name: "Music Videos" },
      { code: 204, name: "Movie Clips" },
      { code: 205, name: "TV Shows" },
      { code: 206, name: "Handheld" },
      { code: 207, name: "HD Movies" },
      { code: 208, name: "HD TV Shows" },
      { code: 209, name: "3D" },
      { code: 210, name: "Cam/Dub" },
      { code: 299, name: "Other" },
    ],
  },
  {
    code: 300,
    name: "Applications",
    subcategories: [
      { code: 301, name: "Windows" },
      { code: 302, name: "Mac" },
      { code: 303, name: "UNIX" },
      { code: 304, name: "Handheld" },
      { code: 305, name: "iOS" },
      { code: 306, name: "Android" },
      { code: 399, name: "Other OS" },
    ],
  },
  {
    code: 400,
    name: "Games",
    subcategories: [
      { code: 401, name: "PC" },
      { code: 402, name: "Mac" },
      { code: 403, name: "PSx" },
      { code: 404, name: "XBOX360" },
      { code: 405, name: "Wii" },
      { code: 406, name: "Handheld" },
      { code: 407, name: "iOS" },
      { code: 408, name: "Android" },
      { code: 499, name: "Other" },
    ],
  },
  {
    code: 500,
    name: "Porn",
    subcategories: [
      { code: 501, name: "Movies" },
      { code: 502, name: "Movies DVDR" },
      { code: 503, name: "Pictures" },
      { code: 504, name: "Games" },
      { code: 505, name: "HD Movies" },
      { code: 506, name: "Movie Clips" },
      { code: 599, name: "Other" },
    ],
  },
  {
    code: 600,
    name: "Other",
    subcategories: [
      { code: 601, name: "Ebooks" },
      { code: 602, name: "Comics" },
      { code: 603, name: "Pictures" },
      { code: 604, name: "Covers" },
      { code: 605, name: "Physibles" },
      { code: 699, name: "Other" },
    ],
  },
];

const LABELS = new Map<number, string>([
  [ALL_CATEGORY, "All"],
  ...CATEGORY_GROUPS.flatMap((group) => [
    [group.code, group.name] as const,
    ...group.subcategories.map((sub) => [sub.code, `${group.name} › ${sub.name}`] as const),
  ]),
]);

export function isValidCategory(code: number): boolean {
  return LABELS.has(code);
}

export function categoryLabel(code: number): string {
  return LABELS.get(code) ?? "Unknown";
}

export function categoryLeafLabel(code: number): string {
  if (code === ALL_CATEGORY) return "All";
  for (const group of CATEGORY_GROUPS) {
    if (group.code === code) return group.name;
    const subcategory = group.subcategories.find((item) => item.code === code);
    if (subcategory) return subcategory.name;
  }
  return "Unknown";
}

export function categoryParentLabel(code: number): string {
  if (code === ALL_CATEGORY) return "All";
  const group = CATEGORY_GROUPS.find(
    (item) => item.code === code || item.subcategories.some((subcategory) => subcategory.code === code),
  );
  return group?.name ?? "Unknown";
}

export function categoryParentCode(code: number): number {
  if (code === ALL_CATEGORY) return ALL_CATEGORY;
  const group = CATEGORY_GROUPS.find(
    (item) => item.code === code || item.subcategories.some((subcategory) => subcategory.code === code),
  );
  return group?.code ?? ALL_CATEGORY;
}
