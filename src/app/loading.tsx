export default function Loading() {
  return (
    <div aria-label="Loading torrents" aria-busy="true">
      <div className="h-7 w-48 rounded-sm bg-muted" />
      <div className="mt-5 h-9 w-full rounded-md bg-muted" />
      <div className="mt-8 border-t border-rule">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="flex h-11 items-center gap-4 border-b border-rule">
            <div className="h-3 flex-1 rounded-sm bg-muted" />
            <div className="h-3 w-20 rounded-sm bg-muted" />
            <div className="h-3 w-12 rounded-sm bg-muted" />
          </div>
        ))}
      </div>
      <span className="sr-only">Loading torrent index</span>
    </div>
  );
}
