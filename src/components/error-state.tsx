"use client";

export function ErrorState({ title = "Index unavailable", message }: { title?: string; message?: string }) {
  return (
    <div className="border-y border-rule py-8" role="status">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-[13px] text-muted-foreground text-pretty">
        {message ?? "Could not reach the index. Try again shortly."}
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="mt-3 text-[12px] underline underline-offset-4 hover:text-muted-foreground"
      >
        Try again
      </button>
    </div>
  );
}
