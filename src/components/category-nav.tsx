"use client";

import { useContext } from "react";
import { AdultContentContext } from "./content-preference";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { ALL_CATEGORY, CATEGORY_GROUPS } from "@/lib/categories";

const NAV_CATEGORY_CODES = [200, 100, 300, 400, 600, 500];

export function CategoryNav({ activeCode }: { activeCode?: number }) {
  const adult = useContext(AdultContentContext);
  const isActive = (code: number) => (activeCode ?? ALL_CATEGORY) === code;
  return (
    <nav aria-label="Torrent categories" className="overflow-x-auto border-b border-rule">
      <div className="flex min-w-max items-end gap-7 sm:gap-8">
        <Link
          prefetch={false}
          href="/top"
          aria-current={isActive(ALL_CATEGORY) ? "page" : undefined}
          className={cn(
            "relative flex h-9 items-center text-[12px] text-muted-foreground transition-colors duration-150 hover:text-foreground",
            isActive(ALL_CATEGORY) && "text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-foreground",
          )}
        >
          All
        </Link>
        {NAV_CATEGORY_CODES.filter(code => adult || code !== 500).map((code) => CATEGORY_GROUPS.find((group) => group.code === code)).map((group) => group ? (
          <Link
            prefetch={false}
            key={group.code}
            href={`/top/${group.code}`}
            aria-current={isActive(group.code) ? "page" : undefined}
            className={cn(
              "relative flex h-9 items-center text-[12px] text-muted-foreground transition-colors duration-150 hover:text-foreground",
              isActive(group.code) && "text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-foreground",
            )}
          >
            {group.name}
          </Link>
        ) : null)}
      </div>
    </nav>
  );
}
