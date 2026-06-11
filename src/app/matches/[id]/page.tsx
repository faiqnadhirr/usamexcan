"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Check, MapPin } from "lucide-react";
import { MATCH_BY_ID } from "@/lib/data/schedule";
import { STADIUM_BY_ID } from "@/lib/data/stadiums";
import { intelFor } from "@/lib/engine";
import { usePrefs } from "@/lib/store";
import { formatKickoff, formatDayLabel, dayOf, cn } from "@/lib/utils";
import { ScoreRing } from "@/components/score-ring";
import { TeamSide } from "@/components/team-side";
import { MatchIntelligence } from "@/components/match-intelligence";
import { FomoMeter } from "@/components/fomo-meter";
import { Badge } from "@/components/ui/badge";

const STAGE_LABEL: Record<string, string> = {
  group: "Group stage",
  r32: "Round of 32",
  r16: "Round of 16",
  qf: "Quarterfinal",
  sf: "Semifinal",
  third: "Third-place playoff",
  final: "Final",
};

export default function MatchPage() {
  const params = useParams<{ id: string }>();
  const { prefs, toggleWatched } = usePrefs();
  const match = MATCH_BY_ID[params.id];

  if (!match) {
    return (
      <div className="space-y-4">
        <BackLink />
        <p className="text-sm text-muted-foreground">That match doesn&apos;t exist.</p>
      </div>
    );
  }

  const intel = intelFor(match);
  const venue = STADIUM_BY_ID[match.stadiumId];
  const stage =
    match.stage === "group"
      ? `Group ${match.bracket} · Matchday ${match.matchday}`
      : STAGE_LABEL[match.stage];
  const watched = prefs.watchedIds.includes(match.id);

  return (
    <div className="space-y-5">
      <BackLink />

      <header className="space-y-1">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-signal">{stage}</p>
        <p className="text-sm text-muted-foreground">
          {formatDayLabel(dayOf(match.kickoff))} · {formatKickoff(match.kickoff)}
        </p>
      </header>

      <section className="flex items-center gap-4 rounded-2xl border bg-card p-4">
        <ScoreRing score={intel.watchScore} confidence={intel.confidence} size={120} />
        <div className="min-w-0 flex-1 space-y-3">
          <TeamSide match={match} side="home" size="lg" score={match.finished ? match.homeScore : undefined} />
          <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">vs</div>
          <TeamSide match={match} side="away" size="lg" score={match.finished ? match.awayScore : undefined} />
        </div>
      </section>

      <div className="flex items-center gap-2">
        <Badge variant={intel.watchScore >= 72 ? "signal" : intel.watchScore >= 52 ? "heat" : "alarm"}>
          {intel.tag}
        </Badge>
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
          <MapPin className="h-3.5 w-3.5" /> {venue?.name}, {venue?.city}
        </span>
      </div>

      <p className="text-balance text-[15px] leading-relaxed text-foreground/90">{intel.narrative}</p>

      <MatchIntelligence match={match} intel={intel} />

      <FomoMeter value={intel.fomo} />

      <button
        onClick={() => toggleWatched(match.id)}
        className={cn(
          "flex w-full items-center justify-center gap-2 rounded-lg border py-3 text-sm font-medium transition-colors",
          watched
            ? "border-signal/40 bg-signal/10 text-signal"
            : "hover:bg-accent text-foreground",
        )}
      >
        {watched ? <Check className="h-4 w-4" /> : null}
        {watched ? "Watched" : "Mark as watched"}
      </button>
    </div>
  );
}

function BackLink() {
  return (
    <Link href="/matches" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
      <ArrowLeft className="h-4 w-4" /> All matches
    </Link>
  );
}
