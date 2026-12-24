// Who is on a website right now, and where they've come from today, worked out
// from page views. Pure, so it can be tested without a database.

export type ViewRow = { visitor_hash: string | null; path: string; device: string | null; country: string | null; city: string | null; lat: number | null; lng: number | null; created_at: string };

export type LivePerson = { id: string; path: string; device: string; country: string | null; city: string | null; lat: number | null; lng: number | null; at: string };
export type LivePlace = { lat: number; lng: number; count: number; city: string | null; country: string | null };
export type LiveSnapshot = { online: number; people: LivePerson[]; today: LivePlace[]; todayVisitors: number; checkedAt: string };

/** Someone counts as online if they opened a page in the last five minutes. */
export const ONLINE_MS = 5 * 60 * 1000;

export function summariseLive(rows: ViewRow[], now = Date.now()): LiveSnapshot {
  const latest = new Map<string, ViewRow>();
  const todayVisitors = new Set<string>();
  const places = new Map<string, LivePlace & { seen: Set<string> }>();
  for (const r of rows) {
    const who = r.visitor_hash ?? `anon-${r.created_at}`;
    todayVisitors.add(who);
    const prev = latest.get(who);
    if (!prev || prev.created_at < r.created_at) latest.set(who, r);
    if (r.lat != null && r.lng != null) {
      const key = `${r.lat.toFixed(1)},${r.lng.toFixed(1)}`;
      const p = places.get(key) ?? { lat: r.lat, lng: r.lng, count: 0, city: r.city, country: r.country, seen: new Set<string>() };
      if (!p.seen.has(who)) { p.seen.add(who); p.count++; }
      places.set(key, p);
    }
  }
  const people = [...latest.entries()]
    .filter(([, r]) => now - new Date(r.created_at).getTime() <= ONLINE_MS)
    .map(([id, r]) => ({ id: id.slice(0, 12), path: r.path, device: r.device ?? "unknown", country: r.country, city: r.city, lat: r.lat, lng: r.lng, at: r.created_at }))
    .sort((a, b) => b.at.localeCompare(a.at));
  return {
    online: people.length,
    people: people.slice(0, 30),
    today: [...places.values()].sort((a, b) => b.count - a.count).slice(0, 60).map(({ seen: _seen, ...p }) => p),
    todayVisitors: todayVisitors.size,
    checkedAt: new Date(now).toISOString(),
  };
}

/** A country code as its flag emoji (GB → 🇬🇧). */
export function flag(country: string | null) {
  if (!country || !/^[A-Z]{2}$/.test(country)) return "";
  return String.fromCodePoint(...[...country].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}
