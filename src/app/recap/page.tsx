"use client";

import { useMemo } from "react";
import Link from "next/link";
import { Trophy, Flame, Sparkles, CheckCircle2, FlaskConical, Coffee } from "lucide-react";
import { usePrefs, useTournamentDay } from "@/lib/store";
import { recapFor, type ScoredMatch } from "@/lib/selectors";
import { DayNav } from "@/components/day-nav";
import { TeamSide } from "@/components/team-side";
import { cn, todayInAppTz } from "@/lib/utils";
import { watchColor } from "@/lib/engine";

export default function RecapPage() {
  const { day, setDay, start, end } = useTournamentDay();
  const { prefs, update, ready } = usePrefs();

  const recap = useMemo(() => (ready ? recapFor(day, prefs) : null), [day, prefs, ready]);
  const today = useMemo(() => todayInAppTz(), []);
  const isFuture = day > today;

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-2xl font-bold leading-none">What did I miss?</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          The morning brief — the result that mattered, the shock, and the one to rewatch.
        </p>
      </header>

      <DayNav day={day} start={start} end={end} onChange={setDay} />

      {/* Simulate toggle — clearly labelled, since real results don't exist yet */}
      <button
        onClick={() => update({ simulatePast: !prefs.simulatePast })}
        className={cn(
          "flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors",
          prefs.simulatePast ? "border-heat/40 bg-heat/10" : "hover:bg-accent",
        )}
      >
        <FlaskConical className={cn("h-5 w-5 shrink-0", prefs.simulatePast ? "text-heat" : "text-muted-foreground")} />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">
            {prefs.simulatePast ? "Demo results: ON" : "Preview the recap"}
          </span>
          <span className="mt-0.5 block text-xs text-muted-foreground">
            Real scores aren&apos;t in yet. Simulate plausible outcomes to see how the recap reads.
          </span>
        </span>
        <span
          className={cn(
            "relative h-6 w-11 shrink-0 rounded-full transition-colors",
            prefs.simulatePast ? "bg-heat" : "bg-muted",
          )}
        >
          <span
            className={cn(
              "absolute top-0.5 h-5 w-5 rounded-full bg-background transition-transform",
              prefs.simulatePast ? "left-0.5 translate-x-5" : "left-0.5",
            )}
          />
        </span>
      </button>

      {!ready ? null : recap && recap.played.length ? (
        <div className="space-y-3">
          {recap.topResult && (
            <RecapCard
              icon={Trophy}
              tone="text-signal"
              kicker="Result of the day"
              s={recap.topResult.s}
              line={recap.topResult.line}
            />
          )}
          {recap.biggestUpset && (
            <RecapCard
              icon={Flame}
              tone="text-alarm"
              kicker="Biggest upset"
              s={recap.biggestUpset.s}
              line={recap.biggestUpset.line}
            />
          )}
          {recap.mustSee && (
            <RecapCard
              icon={Sparkles}
              tone="text-heat"
              kicker="Must-see highlight"
              s={recap.mustSee.s}
              line={recap.mustSee.line}
            />
          )}

          {recap.qualification.length > 0 && (
            <section className="rounded-2xl border bg-card p-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-signal">
                <CheckCircle2 className="h-4 w-4" /> Bracket moves
              </h3>
              <ul className="mt-3 space-y-2">
                {recap.qualification.map((q, i) => (
                  <li key={i} className="flex gap-2 text-sm text-muted-foreground">
                    <span className="text-signal">&rarr;</span>
                    {q}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <p className="px-1 pt-1 font-mono text-[11px] text-muted-foreground">
            {recap.played.length} match{recap.played.length === 1 ? "" : "es"} played
            {prefs.simulatePast && " · simulated"}
          </p>
        </div>
      ) : (
        <EmptyState isFuture={isFuture} onSimulate={() => update({ simulatePast: true })} />
      )}
    </div>
  );
}

function RecapCard({
  icon: Icon,
  tone,
  kicker,
  s,
  line,
}: {
  icon: typeof Trophy;
  tone: string;
  kicker: string;
  s: ScoredMatch;
  line: string;
}) {
  const { match, intel } = s;
  const wcTone = watchColor(intel.watchScore);
  return (
    <Link
      href={`/matches/${match.id}`}
      className="block rounded-2xl border bg-card p-4 transition-colors hover:bg-accent"
    >
      <div className="flex items-center justify-between">
        <h3 className={cn("flex items-center gap-2 text-xs font-semibold uppercase tracking-wide", tone)}>
          <Icon className="h-4 w-4" /> {kicker}
        </h3>
        <span
          className={cn(
            "font-mono text-xs",
            wcTone === "signal" && "text-signal",
            wcTone === "heat" && "text-heat",
            wcTone === "alarm" && "text-alarm",
          )}
        >
          WS {intel.watchScore}
        </span>
      </div>

      <div className="mt-3 space-y-1.5">
        <TeamSide match={match} side="home" score={match.homeScore ?? undefined} size="lg" />
        <TeamSide match={match} side="away" score={match.awayScore ?? undefined} size="lg" />
      </div>

      <p className="mt-3 border-t pt-3 text-sm text-muted-foreground">{line}</p>
    </Link>
  );
}

function EmptyState({ isFuture, onSimulate }: { isFuture: boolean; onSimulate: () => void }) {
  return (
    <div className="rounded-2xl border border-dashed p-8 text-center">
      <Coffee className="mx-auto h-8 w-8 text-muted-foreground" />
      <p className="mt-3 text-sm font-medium">
        {isFuture ? "These matches haven't kicked off yet." : "Nothing in the books for this day."}
      </p>
      <p className="mx-auto mt-1 max-w-xs text-xs text-muted-foreground">
        The recap fills in once results land. Want to see how it&apos;ll look? Preview it with simulated scores.
      </p>
      <button
        onClick={onSimulate}
        className="mt-4 inline-flex items-center gap-2 rounded-lg border border-heat/40 bg-heat/10 px-4 py-2 text-sm font-semibold text-heat transition-colors hover:bg-heat/20"
      >
        <FlaskConical className="h-4 w-4" /> Preview with demo results
      </button>
    </div>
  );
}
