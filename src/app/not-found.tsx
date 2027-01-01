import type { Metadata } from "next";
import Link from "next/link";
import { notFoundSeo, toMetadata } from "@/lib/seo";

export const metadata: Metadata = toMetadata(notFoundSeo());

export default function NotFound() {
  return (
    <div className="border-y border-rule py-8">
      <h1 className="text-[22px] font-semibold text-balance">Page not found</h1>
      <p className="mt-1 text-[13px] text-muted-foreground">That page is not in the index.</p>
      <Link prefetch={false} href="/" className="mt-3 inline-block text-[12px] underline underline-offset-4">
        Back to search
      </Link>
    </div>
  );
}
