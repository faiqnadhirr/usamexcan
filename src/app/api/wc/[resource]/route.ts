import { NextResponse } from "next/server";

/**
 * Server-side proxy for the World Cup data API.
 *
 * Why this exists: the app runs in the browser, and a public API may not send
 * CORS headers — which would make a direct client `fetch` fail. Running the
 * request here (on Vercel's edge/server) sidesteps CORS entirely; the client
 * only ever talks to its own origin (`/api/wc/games`, etc.).
 *
 * It is a thin pass-through: no database, no storage — just fetch + cache.
 * Point it at a different provider with the WC_API_BASE env var.
 */

const API_BASE = process.env.WC_API_BASE ?? "https://worldcup26.ir/get";
const ALLOWED = new Set(["games", "groups", "teams", "stadiums"]);

// Revalidate windows (seconds). Live games change often; teams/stadiums never do.
const REVALIDATE: Record<string, number> = {
  games: 30,
  groups: 60,
  teams: 86_400,
  stadiums: 86_400,
};

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ resource: string }> }) {
  const { resource } = await ctx.params;

  if (!ALLOWED.has(resource)) {
    return NextResponse.json({ error: `Unknown resource "${resource}"` }, { status: 400 });
  }

  const url = `${API_BASE}/${resource}`;
  try {
    const upstream = await fetch(url, {
      headers: { Accept: "application/json" },
      next: { revalidate: REVALIDATE[resource] ?? 60 },
      signal: AbortSignal.timeout(8000),
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { error: `Upstream ${upstream.status}`, source: url },
        { status: 502 },
      );
    }

    // Pass the body through untouched; normalization happens client-side so the
    // raw shape stays inspectable.
    const text = await upstream.text();
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      return NextResponse.json({ error: "Upstream returned non-JSON", source: url }, { status: 502 });
    }

    return NextResponse.json(
      { ok: true, resource, fetchedAt: new Date().toISOString(), data },
      { headers: { "Cache-Control": `public, s-maxage=${REVALIDATE[resource] ?? 60}, stale-while-revalidate=120` } },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "fetch failed";
    return NextResponse.json({ error: message, source: url }, { status: 504 });
  }
}
