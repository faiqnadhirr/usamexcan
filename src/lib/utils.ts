import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/* ------------------------------------------------------------------ *
 * Time zone
 * The whole app runs on Indonesia Western Time (WIB / GMT+7), not the
 * viewer's device zone. Bundled kickoff strings (e.g. "2026-06-11T13:00:00")
 * are interpreted as WIB wall-clock and anchored to a real instant here, so
 * "today", kickoff display, the sleep window, and live status all line up.
 * ------------------------------------------------------------------ */
export const APP_TZ = "Asia/Jakarta";
export const APP_TZ_LABEL = "WIB";
const APP_TZ_OFFSET = "+07:00";

/** Turn a (possibly zone-less) kickoff string into a true instant in WIB. */
export function kickoffInstant(iso: string): Date {
  const hasZone = /([zZ])|([+-]\d{2}:?\d{2})$/.test(iso);
  return new Date(hasZone ? iso : `${iso}${APP_TZ_OFFSET}`);
}

/** "2026-06-11T13:00:00" -> "2026-06-11" (the WIB calendar day). */
export function dayOf(iso: string): string {
  return iso.slice(0, 10);
}

export function parseHM(hm: string): number {
  const [h, m] = hm.split(":").map(Number);
  return h * 60 + (m || 0);
}

/** Minutes-since-midnight of a kickoff, in WIB. */
export function kickoffMinutes(iso: string): number {
  const t = iso.slice(11, 16);
  return parseHM(t);
}

/** Today's date (YYYY-MM-DD) in WIB — independent of the device's zone. */
export function todayInAppTz(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Current minutes-since-midnight in WIB. */
export function nowMinutesInAppTz(now: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: APP_TZ,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return h * 60 + m;
}

/** Live wall-clock string in WIB, e.g. "21:07". */
export function nowClock(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: APP_TZ,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now);
}

export function formatKickoff(iso: string): string {
  const t = new Intl.DateTimeFormat("en-US", {
    timeZone: APP_TZ,
    hour: "numeric",
    minute: "2-digit",
  }).format(kickoffInstant(iso));
  return `${t} ${APP_TZ_LABEL}`;
}

export function formatDayLabel(day: string): string {
  const d = new Date(`${day}T12:00:00${APP_TZ_OFFSET}`);
  return new Intl.DateTimeFormat("en-US", {
    timeZone: APP_TZ,
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(d);
}

export function shortDay(day: string): string {
  const d = new Date(`${day}T12:00:00${APP_TZ_OFFSET}`);
  return new Intl.DateTimeFormat("en-US", {
    timeZone: APP_TZ,
    weekday: "short",
    day: "numeric",
  }).format(d);
}

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00${APP_TZ_OFFSET}`);
  d.setUTCDate(d.getUTCDate() + n);
  return todayInAppTz(d);
}

export function clampDay(day: string, lo: string, hi: string): string {
  if (day < lo) return lo;
  if (day > hi) return hi;
  return day;
}

/* ------------------------------------------------------------------ *
 * Live status — derived from the real current instant vs kickoff.
 * A match is treated as "live" for ~115 min after kickoff (90' + halftime
 * + stoppage). This drives the realtime indicator, not real scores.
 * ------------------------------------------------------------------ */
const MATCH_RUNTIME_MIN = 115;

export type MatchState = "upcoming" | "soon" | "live" | "ended";

export interface TimeStatus {
  state: MatchState;
  minutesUntilKickoff: number; // negative once kicked off
}

export function matchTimeStatus(iso: string, now: Date = new Date()): TimeStatus {
  const diffMin = Math.round((kickoffInstant(iso).getTime() - now.getTime()) / 60000);
  if (diffMin <= -MATCH_RUNTIME_MIN) return { state: "ended", minutesUntilKickoff: diffMin };
  if (diffMin <= 0) return { state: "live", minutesUntilKickoff: diffMin };
  if (diffMin <= 90) return { state: "soon", minutesUntilKickoff: diffMin };
  return { state: "upcoming", minutesUntilKickoff: diffMin };
}

/** "in 2h 15m" / "in 40m" / "kicking off". */
export function formatCountdown(minutes: number): string {
  if (minutes <= 0) return "kicking off";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `in ${m}m`;
  if (m === 0) return `in ${h}h`;
  return `in ${h}h ${m}m`;
}
