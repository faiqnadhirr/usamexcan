import type { Match, MatchIntelligence, Team } from "./types";
import { TEAM_BY_ID } from "./data/teams";
import { buildNarrative } from "./narrative";

const clamp = (x: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, x));
const r = (x: number) => Math.round(x);

const STAGE_IMPORTANCE: Record<string, number> = {
  group1: 42, group2: 52, group3: 66,
  r32: 72, r16: 80, qf: 87, sf: 93, third: 64, final: 100,
};
const STAGE_IMPACT: Record<string, number> = {
  group1: 30, group2: 45, group3: 70,
  r32: 72, r16: 80, qf: 88, sf: 94, third: 50, final: 100,
};
// Typical strength for an as-yet-undecided knockout slot, so TBD games still score.
const STAGE_TYPICAL: Record<string, number> = {
  r32: 78, r16: 80, qf: 83, sf: 85, third: 82, final: 87,
};

function stageKey(m: Match): string {
  return m.stage === "group" ? `group${m.matchday}` : m.stage;
}

interface Strength {
  rating: number;
  attack: number;
  defense: number;
  style: number;
}

function strengthOf(team: Team | null, fallbackRating: number): Strength {
  if (team) return { rating: team.rating, attack: team.attack, defense: team.defense, style: team.style };
  // Undecided slot: synthesise a plausible average competitor for the stage.
  return { rating: fallbackRating, attack: fallbackRating - 3, defense: fallbackRating - 4, style: 0.58 };
}

function winProbabilities(h: Strength, a: Strength) {
  const HOME_EDGE = 2;
  const diff = h.rating + HOME_EDGE - a.rating;
  const pHomeTwoWay = 1 / (1 + Math.pow(10, -diff / 22));
  const draw = clamp(0.3 - Math.abs(diff) * 0.004, 0.14, 0.3);
  const home = (1 - draw) * pHomeTwoWay;
  const away = (1 - draw) * (1 - pHomeTwoWay);
  return { home, draw, away, pHomeTwoWay };
}

export function computeIntelligence(m: Match): MatchIntelligence {
  const key = stageKey(m);
  const typical = STAGE_TYPICAL[m.stage] ?? 78;
  const home = m.homeTeamId ? TEAM_BY_ID[m.homeTeamId] : null;
  const away = m.awayTeamId ? TEAM_BY_ID[m.awayTeamId] : null;
  const known = !!(home && away);

  const hS = strengthOf(home, typical);
  const aS = strengthOf(away, typical);

  const { home: pH, draw: pD, away: pA, pHomeTwoWay } = winProbabilities(hS, aS);
  const favTwoWay = Math.max(pHomeTwoWay, 1 - pHomeTwoWay);
  const closeness = 1 - Math.abs(pHomeTwoWay - 0.5) * 2;

  const attackFactor = (hS.attack + aS.attack) / 2;
  const defenseFactor = (hS.defense + aS.defense) / 2;
  const styleFactor = ((hS.style + aS.style) / 2) * 100;
  const avgRating = (hS.rating + aS.rating) / 2;

  const goalPotential = clamp(attackFactor * 0.5 + styleFactor * 0.35 - (defenseFactor - 70) * 0.6 + 25);

  const entertainment = clamp(
    closeness * 100 * 0.45 + goalPotential * 0.35 + (avgRating - 60) * 0.6 + 10,
  );

  // Upset interest peaks when there's a clear favourite who is still beatable
  // (≈75% favourite). Symmetric bump that fades toward coin-flips and walkovers.
  const gap = favTwoWay - 0.5; // 0..0.5
  const underdog = 1 - favTwoWay;
  const upsetPotential = clamp(underdog * gap * 12.8 * 100);

  let importance = STAGE_IMPORTANCE[key] ?? 50;
  let tournamentImpact = STAGE_IMPACT[key] ?? 60;

  // Marquee bonus: two heavyweights or one giant raise the stakes & spectacle.
  const blockbuster = hS.rating >= 85 && aS.rating >= 85;
  const hasGiant = Math.max(hS.rating, aS.rating) >= 88;
  const marquee = blockbuster ? 10 : hasGiant ? 4 : 0;

  importance = clamp(importance + (blockbuster ? 6 : 0));
  tournamentImpact = clamp(tournamentImpact + (blockbuster ? 4 : 0));

  const entertainmentAdj = clamp(entertainment + marquee);

  let watchScore = clamp(
    importance * 0.28 +
      entertainmentAdj * 0.24 +
      upsetPotential * 0.14 +
      goalPotential * 0.13 +
      tournamentImpact * 0.21 +
      marquee,
  );

  const fomo = clamp(
    entertainmentAdj * 0.3 +
      importance * 0.24 +
      upsetPotential * 0.2 +
      tournamentImpact * 0.18 +
      goalPotential * 0.08 +
      marquee,
  );

  // Confidence: how much we trust the verdict.
  let confidence = 72;
  if (!known) confidence -= 28;
  else if (m.stage !== "group") confidence += 12;
  if (m.stage === "group" && m.matchday === 1) confidence -= 6;
  if (m.stage === "group" && m.matchday === 3) confidence += 4;
  const ratingGap = Math.abs(hS.rating - aS.rating);
  confidence += ratingGap > 20 ? 6 : ratingGap < 6 ? -4 : 0;
  confidence = clamp(confidence, 30, 96);

  const tag = verdictTag(watchScore);

  const intel: MatchIntelligence = {
    matchId: m.id,
    watchScore: r(watchScore),
    confidence: r(confidence),
    importance: r(importance),
    entertainment: r(entertainmentAdj),
    upsetPotential: r(upsetPotential),
    goalPotential: r(goalPotential),
    tournamentImpact: r(tournamentImpact),
    fomo: r(fomo),
    prob: { home: round2(pH), draw: round2(pD), away: round2(pA) },
    narrative: "",
    tag,
  };
  intel.narrative = buildNarrative(m, intel, { home, away });
  return intel;
}

function verdictTag(score: number): string {
  if (score >= 82) return "Unmissable";
  if (score >= 70) return "Big match";
  if (score >= 58) return "Worth a look";
  if (score >= 44) return "Optional";
  return "Skippable";
}

const round2 = (x: number) => Math.round(x * 100) / 100;

// Memoised lookups so the whole tournament is only scored once per session.
const cache = new Map<string, MatchIntelligence>();
export function intelFor(m: Match): MatchIntelligence {
  const cached = cache.get(m.id);
  if (cached) return cached;
  const intel = computeIntelligence(m);
  cache.set(m.id, intel);
  return intel;
}

export function watchColor(score: number): "signal" | "heat" | "alarm" {
  if (score >= 72) return "signal";
  if (score >= 52) return "heat";
  return "alarm";
}
