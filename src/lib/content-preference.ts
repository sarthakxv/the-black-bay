export const ADULT_COOKIE = "tbb-adult";

export function adultEnabled(store: { get(name: string): { value: string } | undefined }): boolean {
  return store.get(ADULT_COOKIE)?.value === "on";
}
