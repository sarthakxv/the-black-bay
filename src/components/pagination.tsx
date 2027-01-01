import Link from "next/link";
import { Button } from "@/components/ui/button";

function href(base: string, page: number): string {
  const separator = base.includes("?") ? "&" : "?";
  return `${base}${separator}page=${page}`;
}

export function Pagination({ base, page, totalPages }: { base: string; page: number; totalPages: number }) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="mt-5 flex items-center justify-between border-t border-rule pt-4 sm:justify-center sm:gap-6">
      {page > 1 ? (
        <Button variant="outline" size="sm" asChild>
          <Link prefetch={false} href={href(base, page - 1)}>Previous</Link>
        </Button>
      ) : (
        <Button variant="outline" size="sm" disabled>
          Previous
        </Button>
      )}
      <span className="text-[11px] tabular-nums text-muted-foreground" aria-current="page">
        Page {page} of {totalPages}
      </span>
      {page < totalPages ? (
        <Button variant="outline" size="sm" asChild>
          <Link prefetch={false} href={href(base, page + 1)}>Next</Link>
        </Button>
      ) : (
        <Button variant="outline" size="sm" disabled>
          Next
        </Button>
      )}
    </nav>
  );
}
