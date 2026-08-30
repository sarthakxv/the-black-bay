"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Monitor, Moon, Sun } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { Button } from "@/components/ui/button";
import {
  parseThemePreference,
  resolveTheme,
  THEME_PREFERENCES,
  THEME_STORAGE_KEY,
  type ThemePreference,
} from "@/lib/theme";

const DARK_MODE_QUERY = "(prefers-color-scheme: dark)";

const THEME_LABELS: Record<ThemePreference, string> = {
  light: "Light",
  dark: "Dark",
  system: "System",
};

function ThemeIcon({ theme }: { theme: ThemePreference }) {
  const Icon = theme === "light" ? Sun : theme === "dark" ? Moon : Monitor;
  return <Icon className="size-3.5" strokeWidth={1.75} aria-hidden="true" />;
}

function readStoredTheme(): ThemePreference {
  try {
    return parseThemePreference(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return "system";
  }
}

function writeStoredTheme(theme: ThemePreference): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // The selected theme still applies for this page when storage is unavailable.
  }
}

function systemPrefersDark(): boolean {
  try {
    return window.matchMedia(DARK_MODE_QUERY).matches;
  } catch {
    return false;
  }
}

export function ThemeSwitcher() {
  const [theme, setTheme] = useState<ThemePreference>("system");
  const themeRef = useRef<ThemePreference>("system");
  const themeTransitionTimer = useRef<number | undefined>(undefined);

  function applyTheme(preference: ThemePreference, systemIsDark: boolean, withTransition = false): void {
    const resolved = resolveTheme(preference, systemIsDark);
    const root = document.documentElement;

    if (withTransition) {
      root.classList.add("theme-transition");
      window.clearTimeout(themeTransitionTimer.current);
      themeTransitionTimer.current = window.setTimeout(() => {
        root.classList.remove("theme-transition");
      }, 250);
    }

    root.classList.toggle("dark", resolved === "dark");
    root.dataset.theme = preference;
    root.style.colorScheme = resolved;
  }

  useEffect(() => {
    const initialTheme = parseThemePreference(document.documentElement.dataset.theme ?? readStoredTheme());
    themeRef.current = initialTheme;
    setTheme(initialTheme);
    applyTheme(initialTheme, systemPrefersDark());

    let mediaQuery: MediaQueryList | undefined;
    try {
      mediaQuery = window.matchMedia(DARK_MODE_QUERY);
    } catch {
      mediaQuery = undefined;
    }

    const handleSystemChange = (event: MediaQueryListEvent): void => {
      if (themeRef.current === "system") {
        applyTheme("system", event.matches);
      }
    };

    const handleStorage = (event: StorageEvent): void => {
      if (event.key !== THEME_STORAGE_KEY) return;

      const nextTheme = parseThemePreference(event.newValue);
      themeRef.current = nextTheme;
      setTheme(nextTheme);
      applyTheme(nextTheme, mediaQuery?.matches ?? systemPrefersDark());
    };

    mediaQuery?.addEventListener("change", handleSystemChange);
    window.addEventListener("storage", handleStorage);

    return () => {
      window.clearTimeout(themeTransitionTimer.current);
      mediaQuery?.removeEventListener("change", handleSystemChange);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  function selectTheme(value: string): void {
    const nextTheme = parseThemePreference(value);
    themeRef.current = nextTheme;
    setTheme(nextTheme);
    writeStoredTheme(nextTheme);
    applyTheme(nextTheme, systemPrefersDark(), true);
  }

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button
          variant="outline"
          size="icon-sm"
          aria-label={`Theme: ${THEME_LABELS[theme]}`}
          title={`Theme: ${THEME_LABELS[theme]}`}
          className="rounded-sm bg-background text-muted-foreground hover:text-foreground"
        >
          <ThemeIcon theme={theme} />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          sideOffset={4}
          align="end"
          className="z-50 w-40 rounded-md border border-rule-strong bg-popover p-1 text-popover-foreground shadow-xs duration-150 ease-out [transform-origin:var(--radix-dropdown-menu-content-transform-origin,center)] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95"
        >
          <DropdownMenu.Label className="px-2 py-1.5 text-[10px] font-semibold uppercase text-muted-foreground">
            Appearance
          </DropdownMenu.Label>
          <DropdownMenu.RadioGroup value={theme} onValueChange={selectTheme}>
            {THEME_PREFERENCES.map((option) => (
              <DropdownMenu.RadioItem
                key={option}
                value={option}
                className="relative flex h-8 cursor-default select-none items-center gap-2 rounded-sm px-2 pr-7 text-[12px] outline-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground"
              >
                <ThemeIcon theme={option} />
                {THEME_LABELS[option]}
                <DropdownMenu.ItemIndicator className="absolute right-2">
                  <Check className="size-3.5" aria-hidden="true" />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
