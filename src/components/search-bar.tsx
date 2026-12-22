"use client";

import { AdultContentContext } from "./content-preference";
import { useContext, useEffect, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { Select } from "radix-ui";
import { CATEGORY_GROUPS } from "@/lib/categories";

export function SearchBar({
  defaultQuery = "",
  defaultCategory = 0,
}: {
  defaultQuery?: string;
  defaultCategory?: number;
}) {
  const adult = useContext(AdultContentContext);
  const [category, setCategory] = useState(String(defaultCategory));

  useEffect(() => {
    if (window.location.hash === "#search") {
      document.querySelector<HTMLInputElement>("[data-main-search]")?.focus();
    }
  }, []);

  return (
    <form action="/search" method="GET" className="flex flex-col gap-2 sm:flex-row" id="search">
      <div className="flex min-w-0 flex-1">
        <input
          type="search"
          name="q"
          placeholder="Search movies, shows, software…"
          defaultValue={defaultQuery}
          required
          minLength={1}
          data-main-search
          aria-label="Search the index"
          className="h-9 min-w-0 flex-1 rounded-l-md border border-r-0 border-input bg-card px-3 text-[13px] outline-none placeholder:text-muted-foreground focus-visible:relative focus-visible:z-10"
        />
        <input type="hidden" name="cat" value={category} />
        <Select.Root value={category} onValueChange={setCategory}>
          <Select.Trigger
            aria-label="Torrent category"
            className="flex h-9 w-40 shrink-0 items-center justify-between gap-2 rounded-r-md border border-input bg-card px-3 text-[12px] text-foreground outline-none transition-colors duration-150 hover:bg-accent focus-visible:relative focus-visible:z-10 sm:w-48"
          >
            <Select.Value />
            <Select.Icon>
              <ChevronDown className="size-3.5 text-muted-foreground" strokeWidth={1.75} />
            </Select.Icon>
          </Select.Trigger>
          <Select.Portal>
            <Select.Content
              position="popper"
              sideOffset={4}
              className="z-30 max-h-80 min-w-56 overflow-hidden rounded-md border border-rule-strong bg-popover shadow-xs duration-150 ease-out [transform-origin:var(--radix-select-content-transform-origin,center)] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95"
            >
              <Select.Viewport className="p-1">
                <Select.Item
                  value="0"
                  className="relative flex h-8 cursor-default select-none items-center rounded-sm px-2 text-[12px] outline-none data-[highlighted]:bg-accent"
                >
                  <Select.ItemText>All categories</Select.ItemText>
                </Select.Item>
                {CATEGORY_GROUPS.filter(group => adult || group.code !== 500).map((group) => (
                  <Select.Group key={group.code}>
                    <Select.Label className="px-2 pb-1 pt-2 text-[10px] font-semibold uppercase text-muted-foreground">
                      {group.name}
                    </Select.Label>
                    <Select.Item
                      value={String(group.code)}
                      className="relative flex h-8 cursor-default select-none items-center rounded-sm px-2 text-[12px] outline-none data-[highlighted]:bg-accent"
                    >
                      <Select.ItemText>All {group.name}</Select.ItemText>
                    </Select.Item>
                    {group.subcategories.map((sub) => (
                      <Select.Item
                        key={sub.code}
                        value={String(sub.code)}
                        className="relative flex h-8 cursor-default select-none items-center rounded-sm px-2 text-[12px] outline-none data-[highlighted]:bg-accent"
                      >
                        <Select.ItemText>{sub.name}</Select.ItemText>
                      </Select.Item>
                    ))}
                  </Select.Group>
                ))}
              </Select.Viewport>
            </Select.Content>
          </Select.Portal>
        </Select.Root>
      </div>
      <button
        type="submit"
        aria-label="Search"
        className="flex h-9 items-center justify-center gap-2 rounded-md bg-primary px-4 text-[12px] font-medium text-primary-foreground transition-[color,background-color,border-color,box-shadow,transform] duration-150 ease-out active:scale-[0.97] hover:bg-primary/90 sm:size-9 sm:px-0"
      >
        <Search className="size-4" strokeWidth={1.75} />
        <span className="sm:sr-only">Search</span>
      </button>
    </form>
  );
}
