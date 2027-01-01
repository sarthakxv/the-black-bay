"use client";

import { useCallback, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { ContentPreference } from "@/components/content-preference";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { cn } from "@/lib/utils";

export function AppHeader() {
  const pathname = usePathname();
  const router = useRouter();

  const focusSearch = useCallback((): void => {
    const input = document.querySelector<HTMLInputElement>("[data-main-search]");
    if (input) {
      input.focus();
      input.select();
      return;
    }
    router.push("/#search");
  }, [router]);

  useEffect(() => {
    function onShortcut(event: KeyboardEvent): void {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        focusSearch();
      }
    }
    window.addEventListener("keydown", onShortcut);
    return () => window.removeEventListener("keydown", onShortcut);
  }, [focusSearch]);

  const topActive = pathname.startsWith("/top");
  const browseActive = pathname === "/" || pathname.startsWith("/search");

  return (
    <header className="h-12 border-b border-rule bg-card">
      <div className="page-shell flex h-full items-center justify-between">
        <Link prefetch={false} href="/" className="flex items-center gap-1 text-[15px] sm:gap-2 sm:text-[18px] font-bold text-foreground">
          <Image src="/icon.png" alt="" width={28} height={28} loading="eager" unoptimized />
          theblackbay
        </Link>
        <nav aria-label="Primary navigation" className="flex h-full items-center gap-1 sm:gap-6">
          <Link
            prefetch={false}
            href="/"
            aria-current={browseActive ? "page" : undefined}
            className={cn(
              "relative hidden h-full items-center text-[12px] text-muted-foreground transition-colors duration-150 hover:text-foreground sm:flex",
              browseActive && "text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-foreground",
            )}
          >
            Browse
          </Link>
          <Link
            prefetch={false}
            href="/top"
            aria-current={topActive ? "page" : undefined}
            className={cn(
              "relative flex h-full items-center text-[12px] text-muted-foreground transition-colors duration-150 hover:text-foreground",
              topActive && "text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-foreground",
            )}
          >
            Top 100
          </Link>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={focusSearch}
              aria-label="Focus search"
              className="flex h-8 items-center gap-1.5 rounded-sm border border-rule-strong bg-background px-2 text-[11px] text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground"
            >
              <Search className="size-3.5 sm:hidden" strokeWidth={1.75} />
              <span className="hidden sm:inline">⌘K</span>
            </button>
            <ContentPreference />
            <ThemeSwitcher />
          </div>
        </nav>
      </div>
    </header>
  );
}
