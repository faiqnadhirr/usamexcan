"use client";

import { useMemo } from "react";
import { useTournamentDay } from "@/lib/store";
import { dailyStory, heroFor, matchesByKickoff } from "@/lib/selectors";
import { todayInAppTz } from "@/lib/utils";
import { DayNav } from "@/components/day-nav";
import { HeroCard } from "@/components/hero-card";
import { DailyStory } from "@/components/daily-story";
import { MatchCard } from "@/components/match-card";
import { LiveStatus } from "@/components/live-status";
import { LiveScores } from "@/components/live-scores";

export default function TodayPage() {
  const { day, setDay, start, end } = useTournamentDay();

  const { hero, story, rest, all } = useMemo(() => {
    const hero = heroFor(day);
    const story = dailyStory(day);
    const all = matchesByKickoff(day);
    const rest = all.filter((s) => s.match.id !== hero?.match.id);
    return { hero, story, rest, all };
  }, [day]);

  const isToday = day === todayInAppTz();

  return (
    <div className="space-y-5">
      <header className="space-y-4">
        <div>
          <h1 className="font-display text-2xl font-bold leading-none">Concierge</h1>
          <p className="mt-1 text-sm text-muted-foreground">Your World Cup, triaged.</p>
        </div>
        <DayNav day={day} start={start} end={end} onChange={setDay} />
        <LiveStatus matches={all} isToday={isToday} />
      </header>

      {story && <DailyStory headline={story.headline} sub={story.sub} />}

      <LiveScores />

      {hero ? (
        <HeroCard scored={hero} />
      ) : (
        <EmptyState text="No matches scheduled on this day. Use the arrows to find the next matchday." />
      )}

      {rest.length > 0 && (
        <section className="space-y-3">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            Also on today · {rest.length}
          </h3>
          <div className="space-y-2.5">
            {rest.map((s) => (
              <MatchCard key={s.match.id} scored={s} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
      {text}
    </div>
  );
}
