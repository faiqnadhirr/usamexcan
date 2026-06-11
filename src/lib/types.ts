// Core domain types for World Cup Concierge.
// The app is fully client-side; these shapes describe bundled tournament data
// and the derived "intelligence" the engine computes on top of it.

export type Stage = "group" | "r32" | "r16" | "qf" | "sf" | "third" | "final";

export interface Team {
  id: string;
  name: string;
  nameFa: string;
  fifaCode: string;
  group: string; // A–L
  flag: string; // emoji
  /** Power index 0–100 (overall strength). */
  rating: number;
  /** Attacking output 0–100. */
  attack: number;
  /** Defensive solidity 0–100. */
  defense: number;
  /** 0–1: how open / high-scoring their games tend to be. */
  style: number;
}

export interface GroupTable {
  group: string;
  teamIds: string[];
}

export interface Stadium {
  id: string;
  name: string;
  city: string;
  country: string;
  capacity: number;
}

export interface Match {
  id: string;
  stage: Stage;
  /** Group letter for group games; "R32"/"R16"/"QF"/"SF"/"3RD"/"FINAL" otherwise. */
  bracket: string;
  matchday: number;
  /** ISO datetime (kickoff). Treated as the match's local time. */
  kickoff: string;
  stadiumId: string;
  homeTeamId: string | null; // null when knockout slot is undecided
  awayTeamId: string | null;
  homeLabel?: string; // e.g. "Winner Group A" when team unknown
  awayLabel?: string;
  // Result fields — empty until played.
  finished: boolean;
  homeScore: number | null;
  awayScore: number | null;
}

/** All scores are 0–100 unless noted. */
export interface MatchIntelligence {
  matchId: string;
  watchScore: number; // headline verdict
  confidence: number; // how sure the engine is
  importance: number;
  entertainment: number;
  upsetPotential: number;
  goalPotential: number;
  tournamentImpact: number;
  fomo: number;
  /** Modelled win probabilities (home, draw, away) summing to ~1. */
  prob: { home: number; draw: number; away: number };
  narrative: string;
  tag: string; // short verdict label e.g. "Unmissable"
}

export type FanType = "diehard" | "casual" | "neutral";

export interface Prefs {
  fanType: FanType;
  favoriteTeamId: string | null;
  bedtime: string; // "HH:MM"
  wake: string; // "HH:MM"
  watchedIds: string[];
  simulatePast: boolean; // clearly-labelled demo of results for the recap
}

export type SleepVerdict = "stay-up" | "optional" | "highlights";
