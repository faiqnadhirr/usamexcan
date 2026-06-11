"use client";

import { useMemo, useState } from "react";
import { useTournamentDay, usePrefs } from "@/lib/store";
import { matchesByKickoff, matchesOn, type ScoredMatch } from "@/lib/selectors";
import { DayNav } from "@/components/day-nav";
import { MatchCard } from "@/components/match-card";
import { cn } from "@/lib/utils";

type Sort = "ranked" | "time";
type Filter = "all" | "group" | "knockout";

export default function MatchesPage() {
  const { day, setDay, start, end } = useTournamentDay();
  const { prefs } = usePrefs();
  const [sort, setSort] = useState<Sort>("ranked");
  const [filter, setFilter] = useState<Filter>("all");

  const list = useMemo(() => {
    const base: ScoredMatch[] = sort === "ranked" ? matchesOn(day) : matchesByKickoff(day);
    return base.filter((s) => {
      if (filter === "group") return s.match.stage === "group";
      if (filter === "knockout") return s.match.stage !== "group";
      return true;
    });
  }, [day, sort, filter]);

  return (
    <div className="space-y-5">
      <header className="space-y-4">
        <div>
          <h1 className="font-display text-2xl font-bold leading-none">Matches</h1>
          <p className="mt-1 text-sm text-muted-foreground">Every game, scored and ranked.</p>
        </div>
        <DayNav day={day} start={start} end={end} onChange={setDay} />
      </header>

      <div className="flex items-center justify-between gap-2">
        <SegGroup<Filter>
          value={filter}
          onChange={setFilter}
          options={[
            ["all", "All"],
            ["group", "Group"],
            ["knockout", "Knockout"],
          ]}
        />
        <SegGroup<Sort>
          value={sort}
          onChange={setSort}
          options={[
            ["ranked", "Ranked"],
            ["time", "By time"],
          ]}
        />
      </div>

      {list.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          Nothing matches this filter today.
        </div>
      ) : (
        <div className="space-y-2.5">
          {list.map((s) => (
            <MatchCard key={s.match.id} scored={s} watched={prefs.watchedIds.includes(s.match.id)} />
          ))}
        </div>
      )}
    </div>
  );
}

function SegGroup<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: Array<[T, string]>;
}) {
  return (
    <div className="flex rounded-lg border p-0.5">
      {options.map(([val, label]) => (
        <button
          key={val}
          onClick={() => onChange(val)}
          className={cn(
            "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
            value === val ? "bg-accent text-foreground" : "text-muted-foreground",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
