import * as React from "react";
import { cn } from "@/lib/utils";

interface MetricBarProps {
  label: string;
  value: number; // 0-100
  hint?: string;
  tone?: "signal" | "heat" | "alarm" | "neutral";
}

const toneClass: Record<string, string> = {
  signal: "bg-signal",
  heat: "bg-heat",
  alarm: "bg-alarm",
  neutral: "bg-foreground/60",
};

export function MetricBar({ label, value, hint, tone = "neutral" }: MetricBarProps) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className="font-mono text-xs tnum text-foreground/90">{Math.round(v)}</span>
      </div>
      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={cn("h-full rounded-full transition-all", toneClass[tone])}
          style={{ width: `${v}%` }}
        />
      </div>
      {hint ? <p className="mt-1 text-[11px] text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
