import type { Match } from "@/lib/types";
import { TEAM_BY_ID } from "@/lib/data/teams";
import { cn } from "@/lib/utils";

export function teamFor(id: string | null) {
  return id ? TEAM_BY_ID[id] ?? null : null;
}

interface SideProps {
  match: Match;
  side: "home" | "away";
  score?: number | null;
  align?: "left" | "right";
  size?: "sm" | "lg";
}

export function TeamSide({ match, side, score, align = "left", size = "sm" }: SideProps) {
  const id = side === "home" ? match.homeTeamId : match.awayTeamId;
  const label = side === "home" ? match.homeLabel : match.awayLabel;
  const team = teamFor(id);

  const name = team?.name ?? label ?? "TBD";
  const flag = team?.flag ?? "🏆";
  const big = size === "lg";

  return (
    <div
      className={cn(
        "flex min-w-0 items-center gap-2",
        align === "right" && "flex-row-reverse text-right",
      )}
    >
      <span className={cn("shrink-0", big ? "text-2xl" : "text-xl")} aria-hidden>
        {flag}
      </span>
      <span className="min-w-0">
        <span
          className={cn(
            "block truncate font-medium leading-tight",
            big ? "text-base" : "text-sm",
            !team && "text-muted-foreground",
          )}
        >
          {name}
        </span>
        {team && big && (
          <span className="font-mono text-[10px] text-muted-foreground">{team.fifaCode}</span>
        )}
      </span>
      {score != null && (
        <span className={cn("ml-auto font-display font-bold tnum", big ? "text-xl" : "text-base")}>
          {score}
        </span>
      )}
    </div>
  );
}
