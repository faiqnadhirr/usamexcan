import type { FanType, Match, MatchIntelligence, Prefs, SleepVerdict, Team } from "./types";
import { MATCHES } from "./data/schedule";
import { TEAM_BY_ID } from "./data/teams";
import { intelFor } from "./engine";
import { dayOf, kickoffMinutes, parseHM } from "./utils";

export interface ScoredMatch {
  match: Match;
  intel: MatchIntelligence;
}

export function scored(m: Match): ScoredMatch {
  return { match: m, intel: intelFor(m) };
}

export function matchesOn(day: string): ScoredMatch[] {
  return MATCHES.filter((m) => dayOf(m.kickoff) === day)
    .map(scored)
    .sort((a, b) => b.intel.watchScore - a.intel.watchScore);
}

export function matchesByKickoff(day: string): ScoredMatch[] {
  return MATCHES.filter((m) => dayOf(m.kickoff) === day)
    .map(scored)
    .sort((a, b) => a.match.kickoff.localeCompare(b.match.kickoff));
}

/** The single "if you watch one match" pick for a day. Prefers decided fixtures. */
export function heroFor(day: string): ScoredMatch | null {
  const all = matchesOn(day);
  if (all.length === 0) return null;
  const decided = all.filter((s) => s.match.homeTeamId && s.match.awayTeamId);
  const pool = decided.length ? decided : all;
  return pool.reduce((best, s) => (s.intel.watchScore > best.intel.watchScore ? s : best));
}

function teamName(id: string | null): string {
  return id ? TEAM_BY_ID[id]?.name ?? "TBD" : "TBD";
}

/** A single editorial headline for the day. */
export function dailyStory(day: string): { headline: string; sub: string } | null {
  const games = matchesOn(day);
  if (!games.length) return null;
  const top = games[0];
  const m = top.match;
  const intel = top.intel;

  if (m.stage === "final")
    return { headline: "It all comes down to this.", sub: "The World Cup final decides everything tonight." };
  if (m.stage === "sf")
    return { headline: "Two places in the final are up for grabs.", sub: "Win and play for the trophy. Lose and it's over." };
  if (m.stage === "qf" || m.stage === "r16" || m.stage === "r32") {
    const fav = teamName(m.homeTeamId) !== "TBD" ? teamName(m.homeTeamId) : (m.homeLabel ?? "The favourites");
    return {
      headline: `${stageLabel(m.stage)} day — survival or elimination.`,
      sub: `${fav} headline a day where every match ends someone's tournament.`,
    };
  }
  // Group stage: name the standout team and stakes.
  const hi = topTeamOf(top);
  if (m.matchday === 3)
    return {
      headline: `${hi} are fighting to stay in the World Cup.`,
      sub: `Group ${m.bracket} is decided today — qualification hangs in the balance.`,
    };
  if (m.matchday === 1)
    return {
      headline: `${hi} get their World Cup under way.`,
      sub: `The day's headline act: ${teamName(m.homeTeamId)} vs ${teamName(m.awayTeamId)}.`,
    };
  return {
    headline: `${hi} can take control of Group ${m.bracket}.`,
    sub: `A win today swings the group their way — ${intel.tag.toLowerCase()} viewing.`,
  };
}

function topTeamOf(s: ScoredMatch): string {
  const h = s.match.homeTeamId ? TEAM_BY_ID[s.match.homeTeamId] : null;
  const a = s.match.awayTeamId ? TEAM_BY_ID[s.match.awayTeamId] : null;
  if (h && a) return (h.rating >= a.rating ? h : a).name;
  return h?.name ?? a?.name ?? "The contenders";
}

function stageLabel(stage: string): string {
  return { r32: "Round of 32", r16: "Round of 16", qf: "Quarterfinal", sf: "Semifinal", third: "Third place", final: "Final" }[stage] ?? "Knockout";
}

// ── Sleep Advisor ──────────────────────────────────────────────────────────

export interface SleepItem {
  scored: ScoredMatch;
  verdict: SleepVerdict;
  reason: string;
  insideWindow: boolean;
}

const FAN_THRESHOLDS: Record<FanType, { stayUp: number; optional: number }> = {
  diehard: { stayUp: 58, optional: 44 },
  casual: { stayUp: 70, optional: 54 },
  neutral: { stayUp: 80, optional: 64 },
};

/**
 * Classify a day's matches against the user's awake window. Kickoff times are
 * treated as the user's local time (single-timezone MVP assumption).
 */
export function sleepPlan(day: string, prefs: Prefs): SleepItem[] {
  const wake = parseHM(prefs.wake);
  const bed = parseHM(prefs.bedtime);
  const overnight = bed < wake; // e.g. bed 01:00, wake 08:00
  const th = FAN_THRESHOLDS[prefs.fanType];

  return matchesByKickoff(day).map((s) => {
    const ko = kickoffMinutes(s.match.kickoff);
    const insideWindow = overnight ? ko >= wake && ko < bed : ko >= wake || ko < bed;

    const isFav =
      !!prefs.favoriteTeamId &&
      (s.match.homeTeamId === prefs.favoriteTeamId || s.match.awayTeamId === prefs.favoriteTeamId);
    const ws = s.intel.watchScore;

    let verdict: SleepVerdict;
    let reason: string;

    if (isFav) {
      verdict = "stay-up";
      reason = "Your team is playing — set an alarm if you have to.";
    } else if (ws >= th.stayUp) {
      verdict = insideWindow ? "stay-up" : "stay-up";
      reason = insideWindow
        ? `Falls in your window and rates ${ws}/100 — easy yes.`
        : `Worth breaking your sleep for: ${s.intel.tag.toLowerCase()} at ${ws}/100.`;
    } else if (ws >= th.optional) {
      verdict = insideWindow ? "optional" : "highlights";
      reason = insideWindow
        ? "Solid match if you're already up."
        : "Outside your window — catch the highlights instead.";
    } else {
      verdict = "highlights";
      reason = "Low stakes — the recap will cover anything that matters.";
    }
    return { scored: s, verdict, reason, insideWindow };
  });
}

// ── What Did I Miss (morning recap) ──────────────────────────────────────────

export interface Recap {
  day: string;
  played: ScoredMatch[];
  topResult?: { s: ScoredMatch; line: string };
  biggestUpset?: { s: ScoredMatch; line: string };
  mustSee?: { s: ScoredMatch; line: string };
  qualification: string[];
}

export function recapFor(day: string, prefs: Prefs): Recap {
  let games = matchesOn(day).map((s) => ({ ...s, match: { ...s.match } }));

  // Optional, clearly-labelled simulation so the feature is demonstrable before
  // real results exist. Uses the engine's win probabilities + a seeded roll.
  if (prefs.simulatePast) games = games.map(simulateResult);

  const played = games.filter((s) => s.match.finished);

  const recap: Recap = { day, played, qualification: [] };
  if (!played.length) return recap;

  const byImportance = [...played].sort((a, b) => b.intel.importance - a.intel.importance);
  const top = byImportance[0];
  recap.topResult = { s: top, line: resultLine(top) };

  const upsets = played
    .map((s) => ({ s, mag: upsetMagnitude(s) }))
    .filter((u) => u.mag > 0)
    .sort((a, b) => b.mag - a.mag);
  if (upsets.length) recap.biggestUpset = { s: upsets[0].s, line: `Upset alert — ${resultLine(upsets[0].s)}` };

  const mustSee = [...played].sort((a, b) => totalGoals(b) - totalGoals(a))[0];
  if (mustSee && totalGoals(mustSee) >= 3)
    recap.mustSee = { s: mustSee, line: `${totalGoals(mustSee)} goals: ${resultLine(mustSee)}` };

  recap.qualification = played
    .filter((s) => s.match.stage === "group" && s.match.matchday === 3 && decisiveWin(s))
    .map((s) => `${winnerName(s)} advance from Group ${s.match.bracket}.`);

  return recap;
}

function simulateResult(s: ScoredMatch): ScoredMatch {
  const m = s.match;
  if (!m.homeTeamId || !m.awayTeamId) return s; // can't simulate TBD knockouts
  const roll = seededUnit(m.id);
  const { home, draw } = s.intel.prob;
  let hs: number, as: number;
  if (roll < home) [hs, as] = [goalsFor(m.homeTeamId, m.id, 1), goalsFor(m.awayTeamId, m.id, 9) - 1];
  else if (roll < home + draw) {
    const g = goalsFor(m.homeTeamId, m.id, 3);
    [hs, as] = [g, g];
  } else [hs, as] = [goalsFor(m.homeTeamId, m.id, 7) - 1, goalsFor(m.awayTeamId, m.id, 2)];
  return {
    ...s,
    match: { ...m, finished: true, homeScore: Math.max(0, hs), awayScore: Math.max(0, as) },
  };
}

function seededUnit(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}
function goalsFor(teamId: string, id: string, salt: number): number {
  const t = TEAM_BY_ID[teamId];
  const base = t ? t.attack / 45 : 1.2;
  const u = seededUnit(id + ":" + salt);
  return Math.round(base * (0.4 + u * 1.3));
}

function totalGoals(s: ScoredMatch): number {
  return (s.match.homeScore ?? 0) + (s.match.awayScore ?? 0);
}
function decisiveWin(s: ScoredMatch): boolean {
  return s.match.homeScore !== s.match.awayScore;
}
function winnerName(s: ScoredMatch): string {
  const m = s.match;
  if (m.homeScore === null || m.awayScore === null) return "—";
  const id = m.homeScore > m.awayScore ? m.homeTeamId : m.awayTeamId;
  return id ? TEAM_BY_ID[id]?.name ?? "TBD" : "TBD";
}
function resultLine(s: ScoredMatch): string {
  const m = s.match;
  const h = m.homeTeamId ? TEAM_BY_ID[m.homeTeamId]?.name : m.homeLabel;
  const a = m.awayTeamId ? TEAM_BY_ID[m.awayTeamId]?.name : m.awayLabel;
  return `${h} ${m.homeScore}–${m.awayScore} ${a}`;
}
function upsetMagnitude(s: ScoredMatch): number {
  const m = s.match;
  if (m.homeScore === null || m.awayScore === null || m.homeScore === m.awayScore) return 0;
  const homeWon = m.homeScore > m.awayScore;
  const winnerProb = homeWon ? s.intel.prob.home : s.intel.prob.away;
  // The less likely the winner was, the bigger the upset.
  return winnerProb < 0.33 ? (0.33 - winnerProb) * 100 : 0;
}

export function favoriteTeams(): Team[] {
  return Object.values(TEAM_BY_ID).sort((a, b) => a.name.localeCompare(b.name));
}
