import Image from "next/image";
import { cn } from "@/lib/utils";

export function IndexLoading({ className, retrying = false }: { className?: string; retrying?: boolean }) {
  return (
    <div role="status" className={cn("grid min-h-40 place-content-center justify-items-center gap-3 text-center", className)}>
      <Image src="/icon.png" alt="" width={48} height={48} className="motion-safe:animate-pulse" loading="eager" unoptimized />
      <p className="text-[13px] text-muted-foreground">
        {retrying ? "Retrying the index from your browser…" : "Loading torrent index…"}
      </p>
    </div>
  );
}
