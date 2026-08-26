import Link from "next/link";
import { cn } from "@/lib/utils";
import { ALL_CATEGORY, CATEGORY_GROUPS } from "@/lib/categories";

const pill =
  "rounded-full border px-3 py-1 text-sm transition-colors hover:bg-accent hover:text-accent-foreground";

export function CategoryNav({ activeCode }: { activeCode?: number }) {
  const isActive = (code: number) => (activeCode ?? ALL_CATEGORY) === code;
  return (
    <nav className="flex flex-wrap justify-center gap-2">
      <Link href="/top" className={cn(pill, isActive(ALL_CATEGORY) && "bg-primary text-primary-foreground")}>
        All
      </Link>
      {CATEGORY_GROUPS.map((group) => (
        <Link
          key={group.code}
          href={`/top/${group.code}`}
          className={cn(pill, isActive(group.code) && "bg-primary text-primary-foreground")}
        >
          {group.name}
        </Link>
      ))}
    </nav>
  );
}
