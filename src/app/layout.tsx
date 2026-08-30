import type { Metadata } from "next";
import { AppHeader } from "@/components/app-header";
import { THEME_BOOTSTRAP_SCRIPT } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "theblackbay", template: "%s · theblackbay" },
  description: "A quiet, fast index for torrent discovery.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP_SCRIPT }} />
      </head>
      <body className="min-h-dvh antialiased">
        <a
          href="#main-content"
          className="fixed left-3 top-3 z-50 -translate-y-20 rounded-md bg-primary px-3 py-2 text-xs text-primary-foreground focus:translate-y-0"
        >
          Skip to content
        </a>
        <AppHeader />
        <main id="main-content" className="page-shell py-7 sm:py-8 lg:pb-16">{children}</main>
      </body>
    </html>
  );
}
