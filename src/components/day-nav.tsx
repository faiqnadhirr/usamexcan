"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { addDays, formatDayLabel } from "@/lib/utils";
import { cn } from "@/lib/utils";

interface DayNavProps {
  day: string;
  start: string;
  end: string;
  onChange: (day: string) => void;
}

export function DayNav({ day, start, end, onChange }: DayNavProps) {
  const prev = addDays(day, -1);
  const next = addDays(day, 1);
  const atStart = day <= start;
  const atEnd = day >= end;

  return (
    <div className="flex items-center justify-between gap-2">
      <button
        aria-label="Previous day"
        disabled={atStart}
        onClick={() => onChange(prev)}
        className={cn(
          "grid h-9 w-9 place-items-center rounded-lg border transition-colors",
          atStart ? "opacity-30" : "hover:bg-accent",
        )}
      >
        <ChevronLeft className="h-5 w-5" />
      </button>
      <div className="text-center">
        <p className="font-display text-sm font-semibold leading-none">{formatDayLabel(day)}</p>
        <p className="mt-0.5 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
          World Cup 2026
        </p>
      </div>
      <button
        aria-label="Next day"
        disabled={atEnd}
        onClick={() => onChange(next)}
        className={cn(
          "grid h-9 w-9 place-items-center rounded-lg border transition-colors",
          atEnd ? "opacity-30" : "hover:bg-accent",
        )}
      >
        <ChevronRight className="h-5 w-5" />
      </button>
    </div>
  );
}
