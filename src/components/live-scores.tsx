"use client";

import { RefreshCw, Wifi, WifiOff, Radio } from "lucide-react";
import { useLiveGames } from "@/lib/store";
import type { LiveGame } from "@/lib/api/client";
import { TEAM_BY_CODE, TEAM_BY_NAME } from "@/lib/data/teams";
import { nowClock, cn } from "@/lib/utils";

function enrich(name?: string, code?: string): { label: string; flag: string } {
  const byCode = code ? TEAM_BY_CODE[code.toUpperCase()] : undefined;
  const byName = name ? TEAM_BY_NAME[name.toLowerCase().replace(/[^a-z]/g, "")] : undefined;
  const t = byCode ?? byName;
  return { label: t?.name ?? name ?? code ?? "TBD", flag: t?.flag ?? "🏳️" };
}

function GameRow({ g }: { g: LiveGame }) {
  const home = enrich(g.homeName, g.homeCode);
  const away = enrich(g.awayName, g.awayCode);
  const hasScore = g.homeScore !== undefined && g.awayScore !== undefined;
  const live = g.state === "live";

  return (
    <div className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2.5">
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center gap-2">
          <span aria-hidden>{home.flag}</span>
          <span className="truncate text-sm">{home.label}</span>
        </div>
        <div className="flex items-center gap-2">
          <span aria-hidden>{away.flag}</span>
          <span className="truncate text-sm">{away.label}</span>
        </div>
      </div>

      <div className="shrink-0 text-right">
        {hasScore ? (
          <div className="font-display text-lg font-bold leading-tight tnum">
            <div>{g.homeScore}</div>
            <div>{g.awayScore}</div>
          </div>
        ) : (
          <span className="font-mono text-[11px] text-muted-foreground">vs</span>
        )}
      </div>

      <div className="w-16 shrink-0 text-right">
        {live ? (
          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase text-alarm">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-alarm opacity-75" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-alarm" />
            </span>
            {g.minute ?? "live"}
          </span>
        ) : (
          <span className="font-mono text-[10px] uppercase text-muted-foreground">
            {g.state === "finished" ? "FT" : g.statusRaw ?? g.state}
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * Real data straight from the API (via the proxy). Decoupled from the bundled
 * schedule so it's trustworthy: what you see here is what the API reports.
 * If the API is unreachable, the panel says so and the rest of the app carries
 * on with its bundled intelligence.
 */
export function LiveScores() {
  const { games, status, updatedAt, error, refresh } = useLiveGames(45_000);

  // Surface live first, then finished, then a few upcoming — cap the list.
  const ranked = [...games].sort((a, b) => rank(a) - rank(b));
  const live = ranked.filter((g) => g.state === "live");
  const finished = ranked.filter((g) => g.state === "finished");
  const visible = (live.length || finished.length ? [...live, ...finished] : ranked).slice(0, 12);

  return (
    <section className="space-y-3 rounded-2xl border bg-card p-4">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-display text-sm font-semibold">
          <Radio className="h-4 w-4 text-signal" /> Live &amp; results
        </h2>
        <div className="flex items-center gap-2">
          <ConnBadge status={status} />
          <button
            onClick={refresh}
            aria-label="Refresh"
            className="rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", status === "loading" && "animate-spin")} />
          </button>
        </div>
      </div>

      {status === "loading" && !games.length ? (
        <p className="py-3 text-center text-xs text-muted-foreground">Connecting to live data…</p>
      ) : status === "error" ? (
        <div className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
          Couldn&apos;t reach live data{error ? ` (${error})` : ""}. Showing bundled schedule elsewhere; live
          scores will appear here once the API responds.
        </div>
      ) : status === "offline" ? (
        <p className="py-3 text-center text-xs text-muted-foreground">
          You&apos;re offline — live scores resume when you reconnect.
        </p>
      ) : visible.length === 0 ? (
        <p className="py-3 text-center text-xs text-muted-foreground">
          No live or recent games reported by the API right now.
        </p>
      ) : (
        <div className="space-y-2">{visible.map((g, i) => <GameRow key={g.id ?? i} g={g} />)}</div>
      )}

      {updatedAt && status === "ok" && (
        <p className="text-right font-mono text-[10px] text-muted-foreground">
          updated {nowClock(updatedAt)} WIB · auto-refreshes
        </p>
      )}
    </section>
  );
}

function rank(g: LiveGame): number {
  return g.state === "live" ? 0 : g.state === "finished" ? 1 : g.state === "scheduled" ? 2 : 3;
}

function ConnBadge({ status }: { status: ReturnType<typeof useLiveGames>["status"] }) {
  if (status === "ok")
    return (
      <span className="inline-flex items-center gap-1 font-mono text-[10px] text-signal">
        <Wifi className="h-3 w-3" /> live
      </span>
    );
  if (status === "loading")
    return <span className="font-mono text-[10px] text-muted-foreground">…</span>;
  return (
    <span className="inline-flex items-center gap-1 font-mono text-[10px] text-muted-foreground">
      <WifiOff className="h-3 w-3" /> offline
    </span>
  );
}
