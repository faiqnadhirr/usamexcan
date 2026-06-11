import type { Match, Stage } from "../types";

// The official fixture list (exact dates/venues per game) wasn't bundled in the
// source README, so the group-stage fixtures here are generated deterministically
// from the REAL group draw using a standard 4-team round robin. Kickoff days fall
// inside the official windows; venues rotate through the 16 host stadiums.
// Knockout games use placeholder slot labels until the bracket resolves.

const GROUPS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L"];
const KICK_TIMES = ["13:00", "16:00", "19:00", "22:00"];

// Round-robin pairings for 4 teams (indices into a group's team list).
const RR: Array<Array<[number, number]>> = [
  [[0, 1], [2, 3]], // matchday 1
  [[0, 2], [3, 1]], // matchday 2
  [[0, 3], [1, 2]], // matchday 3
];

function iso(date: string, time: string): string {
  return `${date}T${time}:00`;
}

function teamIdsForGroup(g: number): string[] {
  return [g * 4 + 1, g * 4 + 2, g * 4 + 3, g * 4 + 4].map(String);
}

function buildGroupStage(): Match[] {
  const out: Match[] = [];
  let id = 1;
  let slot = 0;

  // Iterate matchday-major so the calendar reads naturally.
  for (let md = 0; md < 3; md++) {
    for (let g = 0; g < 12; g++) {
      const ids = teamIdsForGroup(g);
      // MD1 → Jun 11–16, MD2 → Jun 18–23, MD3 → Jun 24–27.
      const dayBase = md === 0 ? 11 : md === 1 ? 18 : 24;
      const dayOffset = md === 2 ? Math.floor(g / 3) : Math.floor(g / 2);
      const day = String(dayBase + dayOffset).padStart(2, "0");
      const date = `2026-06-${day}`;

      for (const [h, a] of RR[md]) {
        const time = KICK_TIMES[slot % KICK_TIMES.length];
        out.push({
          id: String(id),
          stage: "group",
          bracket: GROUPS[g],
          matchday: md + 1,
          kickoff: iso(date, time),
          stadiumId: String((slot % 16) + 1),
          homeTeamId: ids[h],
          awayTeamId: ids[a],
          finished: false,
          homeScore: null,
          awayScore: null,
        });
        id++;
        slot++;
      }
    }
  }
  return out;
}

interface KOSpec {
  bracket: string;
  stage: Stage;
  matchday: number;
  date: string;
  home: string;
  away: string;
}

function buildKnockout(): Match[] {
  const r32Labels: Array<[string, string]> = [
    ["Winner Group A", "Runner-up Group B"],
    ["Winner Group C", "Third A/B/F"],
    ["Winner Group E", "Runner-up Group F"],
    ["Winner Group I", "Third C/E/H"],
    ["Winner Group D", "Runner-up Group G"],
    ["Winner Group F", "Third B/E/F/I"],
    ["Winner Group G", "Runner-up Group A"],
    ["Winner Group K", "Third D/E/I/J"],
    ["Winner Group B", "Runner-up Group E"],
    ["Winner Group L", "Third E/H/I/J"],
    ["Winner Group J", "Runner-up Group H"],
    ["Winner Group H", "Third A/D/G/I"],
    ["Winner Group A", "Third C/D/F/G"],
    ["Winner Group F", "Runner-up Group C"],
    ["Runner-up Group D", "Runner-up Group I"],
    ["Winner Group A", "Runner-up Group L"],
  ];

  const specs: KOSpec[] = [];

  // Round of 32 — ids 73–88, Jun 28–Jul 3.
  for (let i = 0; i < 16; i++) {
    const day = 28 + Math.floor(i / 3); // Jun 28 → Jul 3 (rolls past 30)
    specs.push({
      bracket: "R32",
      stage: "r32",
      matchday: 4,
      date: dayInRange(day),
      home: r32Labels[i][0],
      away: r32Labels[i][1],
    });
  }
  // Round of 16 — ids 89–96, Jul 4–7.
  for (let i = 0; i < 8; i++) {
    specs.push({
      bracket: "R16",
      stage: "r16",
      matchday: 5,
      date: `2026-07-0${4 + Math.floor(i / 2)}`,
      home: `Winner Match ${73 + i * 2}`,
      away: `Winner Match ${74 + i * 2}`,
    });
  }
  // Quarterfinals — ids 97–100, Jul 9–11.
  for (let i = 0; i < 4; i++) {
    specs.push({
      bracket: "QF",
      stage: "qf",
      matchday: 6,
      date: `2026-07-${String(9 + Math.floor(i / 2)).padStart(2, "0")}`,
      home: `Winner Match ${89 + i * 2}`,
      away: `Winner Match ${90 + i * 2}`,
    });
  }
  // Semifinals — ids 101–102, Jul 14–15.
  specs.push({ bracket: "SF", stage: "sf", matchday: 7, date: "2026-07-14", home: "Winner Match 97", away: "Winner Match 98" });
  specs.push({ bracket: "SF", stage: "sf", matchday: 7, date: "2026-07-15", home: "Winner Match 99", away: "Winner Match 100" });
  // Third place — id 103, Jul 18.
  specs.push({ bracket: "3RD", stage: "third", matchday: 8, date: "2026-07-18", home: "Loser Match 101", away: "Loser Match 102" });
  // Final — id 104, Jul 19.
  specs.push({ bracket: "FINAL", stage: "final", matchday: 9, date: "2026-07-19", home: "Winner Match 101", away: "Winner Match 102" });

  return specs.map((s, i) => ({
    id: String(73 + i),
    stage: s.stage,
    bracket: s.bracket,
    matchday: s.matchday,
    kickoff: iso(s.date, KICK_TIMES[i % KICK_TIMES.length]),
    stadiumId: String((i % 16) + 1),
    homeTeamId: null,
    awayTeamId: null,
    homeLabel: s.home,
    awayLabel: s.away,
    finished: false,
    homeScore: null,
    awayScore: null,
  }));
}

// Map a "Jun day that may exceed 30" into a valid late-June / early-July date.
function dayInRange(day: number): string {
  if (day <= 30) return `2026-06-${String(day).padStart(2, "0")}`;
  return `2026-07-${String(day - 30).padStart(2, "0")}`;
}

export const MATCHES: Match[] = [...buildGroupStage(), ...buildKnockout()];

export const MATCH_BY_ID: Record<string, Match> = Object.fromEntries(
  MATCHES.map((m) => [m.id, m]),
);

export const TOURNAMENT_START = "2026-06-11";
export const TOURNAMENT_END = "2026-07-19";
