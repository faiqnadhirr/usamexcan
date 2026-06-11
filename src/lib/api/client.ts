import { normalizeGames, type LiveGame } from "./normalize";

/** Same-origin proxy endpoints — never call the upstream API directly from the
 * browser (CORS). The route handler does that server-side. */
export async function fetchGames(signal?: AbortSignal): Promise<LiveGame[]> {
  const res = await fetch("/api/wc/games", {
    signal,
    headers: { Accept: "application/json" },
    cache: "no-store",
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error ?? `HTTP ${res.status}`);
  }
  const payload = await res.json();
  return normalizeGames(payload);
}

export type { LiveGame };
