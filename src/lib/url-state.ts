/**
 * Keeps which part of a page you're on in the address bar, without reloading, so the
 * sidebar can show where you are and the link can be shared or reopened.
 * (The app router keeps useSearchParams in step with history.replaceState.)
 */
export function setQuery(key: string, value: string | null) {
  if (typeof window === "undefined") return;
  const u = new URL(window.location.href);
  if (value) u.searchParams.set(key, value); else u.searchParams.delete(key);
  window.history.replaceState(null, "", u.pathname + u.search + u.hash);
}
