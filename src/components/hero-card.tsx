import Link from "next/link";
import type { ScoredMatch } from "@/lib/selectors";
import { STADIUM_BY_ID } from "@/lib/data/stadiums";
import { formatKickoff } from "@/lib/utils";
import { ScoreRing } from "@/components/score-ring";
import { TeamSide } from "@/components/team-side";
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

export function HeroCard({ scored }: { scored: ScoredMatch }) {
  const { match: m, intel } = scored;
  const venue = STADIUM_BY_ID[m.stadiumId];
  const stage = m.stage === "group" ? `Group ${m.bracket} · Matchday ${m.matchday}` : STAGE_LABEL[m.stage];

  return (
    <section className="animate-fade-up overflow-hidden rounded-2xl border bg-card">
      <div className="flex items-center justify-between border-b bg-signal/5 px-4 py-2.5">
        <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-signal">
          Watch this one
        </span>
        <span className="font-mono text-[11px] text-muted-foreground">{formatKickoff(m.kickoff)}</span>
      </div>

      <div className="flex items-center gap-4 p-4">
        <ScoreRing score={intel.watchScore} confidence={intel.confidence} size={120} />
        <div className="min-w-0 flex-1 space-y-3">
          <TeamSide match={m} side="home" size="lg" />
          <div className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">vs</div>
          <TeamSide match={m} side="away" size="lg" />
        </div>
      </div>

      <div className="px-4">
        <Badge variant="signal" className="mr-2">
          {intel.tag}
        </Badge>
        <span className="font-mono text-[11px] text-muted-foreground">
          {stage} · {venue?.city}
        </span>
      </div>

      <p className="text-balance px-4 pb-1 pt-3 text-sm leading-relaxed text-foreground/85">
        {intel.narrative}
      </p>

      <Link
        href={`/matches/${m.id}`}
        className="m-4 mt-3 block rounded-lg border border-signal/30 bg-signal/10 py-2.5 text-center text-sm font-medium text-signal transition-colors hover:bg-signal/15"
      >
        Full breakdown →
      </Link>
    </section>
  );
}
