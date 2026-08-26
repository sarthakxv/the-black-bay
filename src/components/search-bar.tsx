import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CATEGORY_GROUPS } from "@/lib/categories";

const selectClasses =
  "h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs dark:bg-input/30";

export function SearchBar({
  defaultQuery = "",
  defaultCategory = 0,
}: {
  defaultQuery?: string;
  defaultCategory?: number;
}) {
  return (
    <form action="/search" method="GET" className="flex flex-col gap-3 sm:flex-row">
      <Input
        type="search"
        name="q"
        placeholder="Search torrents…"
        defaultValue={defaultQuery}
        required
        minLength={1}
        className="flex-1"
      />
      <select name="cat" defaultValue={String(defaultCategory)} className={selectClasses}>
        <option value="0">All categories</option>
        {CATEGORY_GROUPS.flatMap((group) => [
          <option key={group.code} value={group.code}>
            {group.name}
          </option>,
          ...group.subcategories.map((sub) => (
            <option key={sub.code} value={sub.code}>
              {group.name} › {sub.name}
            </option>
          )),
        ])}
      </select>
      <Button type="submit">Search</Button>
    </form>
  );
}
