import { cn } from "@/lib/utils";

function regretLine(v: number): string {
  if (v >= 80) return "Skip this and you'll hear about it for weeks.";
  if (v >= 65) return "High chance you'll wish you'd watched.";
  if (v >= 48) return "Some regret risk — depends on your night.";
  if (v >= 32) return "You'll probably be fine missing it.";
  return "Safe to skip. The recap has you covered.";
}

export function FomoMeter({ value }: { value: number }) {
  const v = Math.max(0, Math.min(100, value));
  const tone = v >= 65 ? "alarm" : v >= 48 ? "heat" : "signal";
  return (
    <div className="rounded-lg border bg-card p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            FOMO meter
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">Regret risk if you skip it</p>
        </div>
        <span
          className={cn(
            "font-display text-3xl font-bold tnum",
            tone === "alarm" && "text-alarm",
            tone === "heat" && "text-heat",
            tone === "signal" && "text-signal",
          )}
        >
          {Math.round(v)}
        </span>
      </div>
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={cn(
            "h-full rounded-full transition-all",
            tone === "alarm" && "bg-alarm",
            tone === "heat" && "bg-heat",
            tone === "signal" && "bg-signal",
          )}
          style={{ width: `${v}%` }}
        />
      </div>
      <p className="mt-2 text-sm text-foreground/80">{regretLine(v)}</p>
    </div>
  );
}
