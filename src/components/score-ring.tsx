import { watchColor } from "@/lib/engine";
import { cn } from "@/lib/utils";

interface ScoreRingProps {
  score: number; // 0-100
  confidence?: number; // 0-100, drawn as a faint inner arc
  size?: number;
  label?: string;
  className?: string;
}

const COLOR_VAR: Record<string, string> = {
  signal: "hsl(var(--signal))",
  heat: "hsl(var(--heat))",
  alarm: "hsl(var(--alarm))",
};

export function ScoreRing({ score, confidence, size = 132, label = "WATCH", className }: ScoreRingProps) {
  const s = Math.max(0, Math.min(100, score));
  const stroke = 9;
  const r = (size - stroke) / 2 - 1;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - s / 100);
  const color = COLOR_VAR[watchColor(s)];

  // Inner confidence arc
  const r2 = r - stroke - 4;
  const c2 = 2 * Math.PI * r2;
  const conf = confidence != null ? Math.max(0, Math.min(100, confidence)) : null;

  return (
    <div className={cn("relative grid place-items-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="hsl(var(--muted))" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.9s cubic-bezier(0.16,1,0.3,1)" }}
        />
        {conf != null && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r2}
            fill="none"
            stroke={color}
            strokeOpacity={0.28}
            strokeWidth={2}
            strokeLinecap="round"
            strokeDasharray={c2}
            strokeDashoffset={c2 * (1 - conf / 100)}
          />
        )}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className="font-display text-4xl font-bold tnum leading-none" style={{ color }}>
            {Math.round(s)}
          </div>
          <div className="mt-1 font-mono text-[10px] tracking-[0.2em] text-muted-foreground">{label}</div>
          {conf != null && (
            <div className="mt-0.5 font-mono text-[10px] text-muted-foreground/70">{Math.round(conf)}% conf</div>
          )}
        </div>
      </div>
    </div>
  );
}
