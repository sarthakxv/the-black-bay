import { cookies } from "next/headers";
import { adultEnabled } from "@/lib/content-preference";
import { ContentProvider } from "@/components/content-preference";
import type { Metadata } from "next";
import { PrivateAnalytics } from "@/components/private-analytics";
import { AppHeader } from "@/components/app-header";
import { config } from "@/lib/config";
import { DEFAULT_DESCRIPTION, LAN_ROBOTS, SITE_NAME } from "@/lib/seo";
import { THEME_BOOTSTRAP_SCRIPT } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(config.siteUrl),
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  description: DEFAULT_DESCRIPTION,
  robots: LAN_ROBOTS,
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP_SCRIPT }} />
      </head>
      <body className="flex min-h-dvh flex-col antialiased">
        <a
          href="#main-content"
          className="fixed left-3 top-3 z-50 -translate-y-20 rounded-md bg-primary px-3 py-2 text-xs text-primary-foreground focus:translate-y-0"
        >
          Skip to content
        </a>
        <ContentProvider enabled={adultEnabled(await cookies())}>
          <AppHeader />
          <main id="main-content" className="page-shell flex flex-1 flex-col py-7 sm:py-8 lg:pb-16">{children}</main>
        </ContentProvider>
        <PrivateAnalytics />
      </body>
    </html>
  );
}
