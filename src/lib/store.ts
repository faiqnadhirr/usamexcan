"use client";

import { useCallback, useEffect, useState } from "react";
import type { Prefs } from "./types";
import { TOURNAMENT_END, TOURNAMENT_START } from "./data/schedule";
import { clampDay, todayInAppTz } from "./utils";
import { fetchGames, type LiveGame } from "./api/client";

const PREFS_KEY = "wcc:prefs:v1";

export const DEFAULT_PREFS: Prefs = {
  fanType: "casual",
  favoriteTeamId: null,
  bedtime: "23:30",
  wake: "07:00",
  watchedIds: [],
  simulatePast: false,
};

export function usePrefs() {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (raw) setPrefs({ ...DEFAULT_PREFS, ...JSON.parse(raw) });
    } catch {
      /* corrupt storage — fall back to defaults */
    }
    setReady(true);
  }, []);

  const update = useCallback((patch: Partial<Prefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      } catch {
        /* storage full / blocked — keep in-memory */
      }
      return next;
    });
  }, []);

  const toggleWatched = useCallback(
    (id: string) => {
      setPrefs((prev) => {
        const has = prev.watchedIds.includes(id);
        const watchedIds = has ? prev.watchedIds.filter((x) => x !== id) : [...prev.watchedIds, id];
        const next = { ...prev, watchedIds };
        try {
          localStorage.setItem(PREFS_KEY, JSON.stringify(next));
        } catch {}
        return next;
      });
    },
    [],
  );

  return { prefs, update, toggleWatched, ready };
}

/** Tracks the "current" tournament day, defaulting to today clamped into range. */
export function useTournamentDay() {
  const [day, setDay] = useState<string>(TOURNAMENT_START);

  useEffect(() => {
    const today = todayInAppTz();
    setDay(clampDay(today, TOURNAMENT_START, TOURNAMENT_END));
  }, []);

  const go = useCallback((next: string) => {
    setDay(clampDay(next, TOURNAMENT_START, TOURNAMENT_END));
  }, []);

  return { day, setDay: go, start: TOURNAMENT_START, end: TOURNAMENT_END };
}

/**
 * Ticking "now". Re-renders consumers on an interval so live status, the WIB
 * clock, and kickoff countdowns stay current without a backend. Defaults to a
 * 30s cadence — frequent enough for "starts in X", easy on the battery.
 */
export function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState<Date>(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

export type LiveConnStatus = "loading" | "ok" | "error" | "offline";

/**
 * Polls the live data API (via the same-origin proxy) on an interval and
 * exposes the games plus a connection status. The whole app stays usable on
 * bundled data if this never succeeds — `games` simply stays empty and the UI
 * shows the bundled experience.
 */
export function useLiveGames(intervalMs = 45_000) {
  const [games, setGames] = useState<LiveGame[]>([]);
  const [status, setStatus] = useState<LiveConnStatus>("loading");
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const refresh = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      setStatus("offline");
      return () => controller.abort();
    }

    fetchGames(controller.signal)
      .then((g) => {
        if (cancelled) return;
        setGames(g);
        setStatus("ok");
        setError(null);
        setUpdatedAt(new Date());
      })
      .catch((e: unknown) => {
        if (cancelled || controller.signal.aborted) return;
        setStatus("error");
        setError(e instanceof Error ? e.message : "request failed");
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [tick]);

  // Schedule the next poll.
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);

  return { games, status, updatedAt, error, refresh };
}
