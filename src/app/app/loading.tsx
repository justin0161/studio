/**
 * Shown the instant you click to another page in the app, while that page is put together.
 * The sidebar and top bar stay where they are; only the main area shows this calm outline.
 */
export default function Loading() {
  const bar = "rounded-lg bg-ink/[.06] animate-pulse";
  return (
    <div aria-busy="true" aria-label="Loading" className="mx-auto w-full max-w-6xl px-1 py-2">
      <div className={`${bar} h-8 w-56`} />
      <div className={`${bar} mt-3 h-4 w-80 max-w-full`} />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="rounded-2xl border border-line bg-panel p-5">
            <div className={`${bar} h-4 w-1/3`} />
            <div className={`${bar} mt-4 h-7 w-1/2`} />
            <div className={`${bar} mt-5 h-16 w-full`} />
          </div>
        ))}
      </div>
    </div>
  );
}
