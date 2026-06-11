"use client";

import { useMemo } from "react";
import { MoonStar, Clock, Film } from "lucide-react";
import { usePrefs, useTournamentDay } from "@/lib/store";
import { favoriteTeams, sleepPlan, type SleepItem } from "@/lib/selectors";
import type { FanType, SleepVerdict } from "@/lib/types";
import { DayNav } from "@/components/day-nav";
import { formatKickoff, cn } from "@/lib/utils";
import { TeamSide } from "@/components/team-side";

const FAN_LABELS: Array<[FanType, string, string]> = [
  ["diehard", "Die-hard", "Wake me for anything good"],
  ["casual", "Casual", "Only the big ones"],
  ["neutral", "Neutral", "Just the unmissable"],
];

const SECTIONS: Array<{ key: SleepVerdict; title: string; icon: typeof MoonStar; tone: string }> = [
  { key: "stay-up", title: "Worth staying awake for", icon: MoonStar, tone: "text-signal" },
  { key: "optional", title: "Optional viewing", icon: Clock, tone: "text-heat" },
  { key: "highlights", title: "Sleep — catch highlights", icon: Film, tone: "text-muted-foreground" },
];

export default function SleepPage() {
  const { day, setDay, start, end } = useTournamentDay();
  const { prefs, update, ready } = usePrefs();
  const teams = useMemo(() => favoriteTeams(), []);

  const plan = useMemo(() => (ready ? sleepPlan(day, prefs) : []), [day, prefs, ready]);
  const grouped = useMemo(() => {
    const g: Record<SleepVerdict, SleepItem[]> = { "stay-up": [], optional: [], highlights: [] };
    for (const item of plan) g[item.verdict].push(item);
    return g;
  }, [plan]);

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-2xl font-bold leading-none">Sleep advisor</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          What&apos;s worth losing sleep over, based on your night. Times in WIB (GMT+7).
        </p>
      </header>

      <div className="space-y-4 rounded-2xl border bg-card p-4">
        <div className="grid grid-cols-2 gap-3">
          <TimeField label="Bedtime" value={prefs.bedtime} onChange={(v) => update({ bedtime: v })} />
          <TimeField label="Wake up" value={prefs.wake} onChange={(v) => update({ wake: v })} />
        </div>

        <div>
          <p className="mb-2 text-xs text-muted-foreground">Fan type</p>
          <div className="grid grid-cols-3 gap-2">
            {FAN_LABELS.map(([val, label, sub]) => (
              <button
                key={val}
                onClick={() => update({ fanType: val })}
                className={cn(
                  "rounded-lg border p-2 text-left transition-colors",
                  prefs.fanType === val ? "border-signal/40 bg-signal/10" : "hover:bg-accent",
                )}
              >
                <span className={cn("block text-xs font-semibold", prefs.fanType === val && "text-signal")}>
                  {label}
                </span>
                <span className="mt-0.5 block text-[10px] leading-tight text-muted-foreground">{sub}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs text-muted-foreground">Your team (optional)</p>
          <select
            value={prefs.favoriteTeamId ?? ""}
            onChange={(e) => update({ favoriteTeamId: e.target.value || null })}
            className="h-10 w-full rounded-lg border bg-background px-3 text-sm"
          >
            <option value="">No team — I&apos;m neutral</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.flag} {t.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <DayNav day={day} start={start} end={end} onChange={setDay} />

      {plan.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          No matches this day. Try another date.
        </div>
      ) : (
        SECTIONS.map(({ key, title, icon: Icon, tone }) =>
          grouped[key].length ? (
            <section key={key} className="space-y-2.5">
              <h3 className={cn("flex items-center gap-2 text-sm font-semibold", tone)}>
                <Icon className="h-4 w-4" /> {title}
                <span className="font-mono text-xs text-muted-foreground">{grouped[key].length}</span>
              </h3>
              {grouped[key].map((item) => (
                <SleepRow key={item.scored.match.id} item={item} />
              ))}
            </section>
          ) : null,
        )
      )}
    </div>
  );
}

function SleepRow({ item }: { item: SleepItem }) {
  const { match, intel } = item.scored;
  return (
    <div className="rounded-lg border bg-card p-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <TeamSide match={match} side="home" />
          <TeamSide match={match} side="away" />
        </div>
        <div className="text-right">
          <p className="font-mono text-xs text-muted-foreground">{formatKickoff(match.kickoff)}</p>
          <p className="font-display text-lg font-bold tnum">{intel.watchScore}</p>
        </div>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{item.reason}</p>
    </div>
  );
}

function TimeField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs text-muted-foreground">{label}</span>
      <input
        type="time"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full rounded-lg border bg-background px-3 text-sm tnum"
      />
    </label>
  );
}
