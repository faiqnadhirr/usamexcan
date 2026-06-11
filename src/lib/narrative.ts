import type { Match, MatchIntelligence, Team } from "./types";
import { STADIUM_BY_ID } from "./data/stadiums";

interface Sides {
  home: Team | null;
  away: Team | null;
}

const STAGE_NAME: Record<string, string> = {
  r32: "Round of 32",
  r16: "Round of 16",
  qf: "quarterfinal",
  sf: "semifinal",
  third: "third-place playoff",
  final: "Final",
};

// Deterministic pick so server and client agree (no Math.random in render path).
function pick<T>(arr: T[], seed: string): T {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  return arr[Math.abs(h) % arr.length];
}

export function buildNarrative(m: Match, intel: MatchIntelligence, { home, away }: Sides): string {
  const venue = STADIUM_BY_ID[m.stadiumId];
  const where = venue ? `${venue.city}` : "";

  // Undecided knockout slot — speak in bracket terms.
  if (!home || !away) {
    const hl = m.homeLabel ?? "TBD";
    const al = m.awayLabel ?? "TBD";
    if (m.stage === "final")
      return `The match the whole tournament builds toward. ${hl} meet ${al} in ${where} with the World Cup on the line.`;
    if (m.stage === "third")
      return `Pride and a medal on the line: ${hl} face ${al}, both still stinging from a semifinal exit.`;
    const sn = STAGE_NAME[m.stage] ?? "knockout tie";
    return `${sn}: ${hl} vs ${al}. One mistake ends a World Cup — whoever turns up wins, whoever blinks goes home.`;
  }

  // Identify favourite / underdog from win probabilities.
  const homeFav = intel.prob.home >= intel.prob.away;
  const fav = homeFav ? home : away;
  const dog = homeFav ? away : home;
  const tight = Math.abs(intel.prob.home - intel.prob.away) < 0.12;
  const blockbuster = home.rating >= 85 && away.rating >= 85;

  // Knockout with known teams.
  if (m.stage !== "group") {
    const sn = STAGE_NAME[m.stage] ?? "knockout tie";
    if (m.stage === "final")
      return `${home.name} vs ${away.name} for the World Cup. ${
        tight ? "Too close to call." : `${fav.name} carry the form, but finals rewrite the script.`
      }`;
    if (tight)
      return `A ${sn} on a knife edge. ${home.name} and ${away.name} are evenly matched — extra time feels likely.`;
    if (intel.upsetPotential >= 55)
      return `${fav.name} are favourites, but ${dog.name} have the tools to cause a ${sn} shock and send them home.`;
    return `${fav.name} should have enough to see off ${dog.name}, but in a ${sn} one moment decides everything.`;
  }

  // Group stage.
  if (m.matchday === 3) {
    const lines = [
      `Group ${m.bracket} is decided here. Qualification — and possibly top spot — rides on the result between ${home.name} and ${away.name}.`,
      `Matchday 3 in Group ${m.bracket}: a win likely sends ${home.name} or ${away.name} through, a slip could send them home.`,
      `The group-stage finale for ${home.name} and ${away.name}. With places in the Round of 32 on the line, expect nerves and intent in ${where}.`,
    ];
    return pick(lines, m.id);
  }
  if (m.matchday === 2) {
    if (tight)
      return `A pivotal Group ${m.bracket} clash. ${home.name} and ${away.name} are level on paper, and the loser leaves themselves a mountain to climb.`;
    return `${fav.name} can take control of Group ${m.bracket} with a win, but ${dog.name} badly need points to keep their hopes alive.`;
  }
  // Matchday 1.
  if (blockbuster)
    return `A heavyweight opener: ${home.name} against ${away.name} in ${where}. Two contenders setting an early marker in Group ${m.bracket}.`;
  if (tight)
    return `Group ${m.bracket} opens with a genuine 50-50. ${home.name} and ${away.name} both know early points are priceless.`;
  if (intel.upsetPotential >= 55)
    return `${fav.name} start as favourites, but ${dog.name} have enough quality to make this opener uncomfortable.`;
  return `${fav.name} are expected to ease past ${dog.name} to open Group ${m.bracket} — though World Cup openers rarely go to plan.`;
}
