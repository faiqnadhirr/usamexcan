import Link from "next/link";
import type { ScoredMatch } from "@/lib/selectors";
import { watchColor } from "@/lib/engine";
import { STADIUM_BY_ID } from "@/lib/data/stadiums";
import { formatKickoff } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { TeamSide } from "@/components/team-side";
import { cn } from "@/lib/utils";

const STAGE_CHIP: Record<string, string> = {
  group: "Group",
  r32: "Round of 32",
  r16: "Round of 16",
  qf: "Quarterfinal",
  sf: "Semifinal",
  third: "3rd place",
  final: "Final",
};

export function MatchCard({ scored, watched }: { scored: ScoredMatch; watched?: boolean }) {
  const { match: m, intel } = scored;
  const tone = watchColor(intel.watchScore);
  const venue = STADIUM_BY_ID[m.stadiumId];
  const stageLabel = m.stage === "group" ? `Group ${m.bracket} · MD${m.matchday}` : STAGE_CHIP[m.stage];

  return (
    <Link
      href={`/matches/${m.id}`}
      className="block rounded-lg border bg-card p-3.5 transition-colors hover:border-foreground/20 active:scale-[0.99]"
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] uppercase tracking-wide text-muted-foreground">
          {stageLabel}
        </span>
        <div className="flex items-center gap-2">
          {watched && <span className="text-[10px] text-muted-foreground">watched</span>}
          <span className="font-mono text-[11px] text-muted-foreground">{formatKickoff(m.kickoff)}</span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <TeamSide match={m} side="home" score={m.finished ? m.homeScore : undefined} />
          <TeamSide match={m} side="away" score={m.finished ? m.awayScore : undefined} />
        </div>
        <div
          className={cn(
            "flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg border tnum",
            tone === "signal" && "border-signal/30 bg-signal/10 text-signal",
            tone === "heat" && "border-heat/30 bg-heat/10 text-heat",
            tone === "alarm" && "border-alarm/30 bg-alarm/10 text-alarm",
          )}
        >
          <span className="font-display text-lg font-bold leading-none">{intel.watchScore}</span>
          <span className="text-[8px] tracking-widest opacity-70">WATCH</span>
        </div>
      </div>

      <div className="mt-2.5 flex items-center gap-2">
        <Badge variant={tone}>{intel.tag}</Badge>
        <span className="truncate text-xs text-muted-foreground">{venue?.city}</span>
      </div>
    </Link>
  );
}
