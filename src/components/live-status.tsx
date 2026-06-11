"use client";

import Link from "next/link";
import type { ScoredMatch } from "@/lib/selectors";
import { teamFor } from "@/components/team-side";
import { useNow } from "@/lib/store";
import {
  APP_TZ_LABEL,
  nowClock,
  matchTimeStatus,
  formatCountdown,
  formatKickoff,
  cn,
} from "@/lib/utils";

function pairLabel(m: ScoredMatch["match"]): string {
  const h = teamFor(m.homeTeamId)?.name ?? m.homeLabel ?? "TBD";
  const a = teamFor(m.awayTeamId)?.name ?? m.awayLabel ?? "TBD";
  return `${h} v ${a}`;
}

/**
 * Always shows the live WIB clock. When the viewed day is the real current day,
 * it also surfaces what's live right now or the next kickoff — ticking on its
 * own via useNow(). This is realtime status from the device clock, not scores.
 */
export function LiveStatus({ matches, isToday }: { matches: ScoredMatch[]; isToday: boolean }) {
  const now = useNow(30_000);
  const clock = nowClock(now);

  let body: React.ReactNode = null;

  if (isToday && matches.length) {
    const withStatus = matches.map((s) => ({ s, st: matchTimeStatus(s.match.kickoff, now) }));
    const live = withStatus.find((x) => x.st.state === "live");
    const next = withStatus.find((x) => x.st.state === "soon" || x.st.state === "upcoming");

    if (live) {
      body = (
        <Link href={`/matches/${live.s.match.id}`} className="flex items-center gap-2 hover:underline">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-alarm opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-alarm" />
          </span>
          <span className="font-semibold text-alarm">LIVE</span>
          <span className="truncate text-muted-foreground">{pairLabel(live.s.match)}</span>
        </Link>
      );
    } else if (next) {
      body = (
        <Link href={`/matches/${next.s.match.id}`} className="flex items-center gap-2 hover:underline">
          <span className="font-semibold text-signal">Next</span>
          <span className="truncate text-muted-foreground">
            {pairLabel(next.s.match)} · {formatCountdown(next.st.minutesUntilKickoff)} (
            {formatKickoff(next.s.match.kickoff)})
          </span>
        </Link>
      );
    } else {
      body = <span className="text-muted-foreground">All of today&apos;s matches are done.</span>;
    }
  }

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 rounded-xl border bg-card px-3.5 py-2.5 text-xs",
        body ? "" : "text-muted-foreground",
      )}
    >
      <div className="min-w-0 flex-1">{body ?? <span>Showing times in {APP_TZ_LABEL} (GMT+7)</span>}</div>
      <div className="flex shrink-0 items-center gap-1.5 font-mono">
        <span className="tnum text-foreground">{clock}</span>
        <span className="text-muted-foreground">{APP_TZ_LABEL}</span>
      </div>
    </div>
  );
}
