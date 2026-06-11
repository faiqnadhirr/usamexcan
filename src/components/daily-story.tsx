interface DailyStoryProps {
  headline: string;
  sub: string;
}

export function DailyStory({ headline, sub }: DailyStoryProps) {
  return (
    <section className="animate-fade-up rounded-2xl border border-heat/20 bg-gradient-to-br from-heat/10 to-transparent p-4">
      <div className="mb-1.5 flex items-center gap-2">
        <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-heat" />
        <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-heat">
          Today&apos;s story
        </span>
      </div>
      <h2 className="text-balance font-display text-xl font-bold leading-tight">{headline}</h2>
      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{sub}</p>
    </section>
  );
}
