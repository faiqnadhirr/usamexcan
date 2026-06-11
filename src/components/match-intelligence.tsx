import type { Match, MatchIntelligence } from "@/lib/types";
import { TEAM_BY_ID } from "@/lib/data/teams";
import { MetricBar } from "@/components/ui/metric-bar";

function toneFor(v: number): "signal" | "heat" | "alarm" | "neutral" {
  if (v >= 70) return "signal";
  if (v >= 50) return "heat";
  if (v >= 30) return "neutral";
  return "neutral";
}

export function MatchIntelligence({ match, intel }: { match: Match; intel: MatchIntelligence }) {
  const metrics: Array<{ label: string; value: number; hint?: string }> = [
    { label: "Importance", value: intel.importance, hint: "What's at stake for these teams" },
    { label: "Entertainment", value: intel.entertainment, hint: "How fun it should be to watch" },
    { label: "Upset potential", value: intel.upsetPotential, hint: "Chance the underdog stuns the favourite" },
    { label: "Goal potential", value: intel.goalPotential, hint: "Likelihood of an open, high-scoring game" },
    { label: "Tournament impact", value: intel.tournamentImpact, hint: "How much the result reshapes the World Cup" },
  ];

  const h = match.homeTeamId ? TEAM_BY_ID[match.homeTeamId] : null;
  const a = match.awayTeamId ? TEAM_BY_ID[match.awayTeamId] : null;
  const known = h && a;

  return (
    <div className="space-y-5 rounded-lg border bg-card p-4">
      <div className="space-y-4">
        {metrics.map((m) => (
          <MetricBar key={m.label} label={m.label} value={m.value} hint={m.hint} tone={toneFor(m.value)} />
        ))}
      </div>

      <div>
        <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
          Win probability
        </p>
        {known ? (
          <>
            <div className="flex h-7 w-full overflow-hidden rounded-md text-[11px] font-medium">
              <div
                className="flex items-center justify-center bg-signal/25 text-signal"
                style={{ width: `${intel.prob.home * 100}%` }}
                title={`${h!.name} win`}
              >
                {Math.round(intel.prob.home * 100)}%
              </div>
              <div
                className="flex items-center justify-center bg-muted text-muted-foreground"
                style={{ width: `${intel.prob.draw * 100}%` }}
                title="Draw"
              >
                {Math.round(intel.prob.draw * 100)}%
              </div>
              <div
                className="flex items-center justify-center bg-heat/25 text-heat"
                style={{ width: `${intel.prob.away * 100}%` }}
                title={`${a!.name} win`}
              >
                {Math.round(intel.prob.away * 100)}%
              </div>
            </div>
            <div className="mt-1.5 flex justify-between font-mono text-[10px] text-muted-foreground">
              <span>{h!.fifaCode}</span>
              <span>DRAW</span>
              <span>{a!.fifaCode}</span>
            </div>
          </>
        ) : (
          <p className="text-xs text-muted-foreground">
            Teams aren&apos;t set yet — probabilities unlock once the bracket fills in.
          </p>
        )}
      </div>
    </div>
  );
}
