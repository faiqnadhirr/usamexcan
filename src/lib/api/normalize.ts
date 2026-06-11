/**
 * Normalizes the upstream API's "games" payload into a stable shape the UI can
 * rely on. The exact field names from worldcup26.ir aren't documented, so this
 * tries a range of common aliases and degrades gracefully — any field it can't
 * find is simply left undefined rather than throwing.
 *
 * Once you share a real `curl https://worldcup26.ir/get/games` sample, the
 * alias lists below can be trimmed to the exact keys.
 */

export interface LiveGame {
  id?: string;
  homeName?: string;
  awayName?: string;
  homeCode?: string; // FIFA 3-letter, if present
  awayCode?: string;
  homeScore?: number;
  awayScore?: number;
  /** Raw status string from the API, e.g. "live", "FT", "scheduled". */
  statusRaw?: string;
  /** Coarse status we derive for the UI. */
  state: "scheduled" | "live" | "finished" | "unknown";
  kickoffIso?: string;
  group?: string;
  minute?: string; // e.g. "67'" when live
}

type Obj = Record<string, unknown>;

function isObj(v: unknown): v is Obj {
  return typeof v === "object" && v !== null;
}

/** First defined value among candidate keys (case-insensitive, nested-aware). */
function pick(o: Obj, keys: string[]): unknown {
  const lower: Record<string, unknown> = {};
  for (const k of Object.keys(o)) lower[k.toLowerCase()] = o[k];
  for (const k of keys) {
    const v = lower[k.toLowerCase()];
    if (v !== undefined && v !== null && v !== "") return v;
  }
  return undefined;
}

function asString(v: unknown): string | undefined {
  if (typeof v === "string") return v;
  if (typeof v === "number") return String(v);
  return undefined;
}

function asNumber(v: unknown): number | undefined {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "" && !Number.isNaN(Number(v))) return Number(v);
  return undefined;
}

/** A team field may be a string ("Brazil"), or an object ({name, code, score}). */
function teamBits(v: unknown): { name?: string; code?: string; score?: number } {
  if (typeof v === "string") return { name: v };
  if (isObj(v)) {
    return {
      name: asString(pick(v, ["name", "title", "team", "country", "team_name"])),
      code: asString(pick(v, ["code", "fifa", "fifacode", "fifa_code", "abbr", "short"]))?.toUpperCase(),
      score: asNumber(pick(v, ["score", "goals", "result"])),
    };
  }
  return {};
}

function deriveState(raw: string | undefined, finished: boolean, live: boolean): LiveGame["state"] {
  const s = (raw ?? "").toLowerCase();
  if (live || /live|in.?play|1st|2nd|first.?half|second.?half|\d+'/.test(s)) return "live";
  if (finished || /finished|full.?time|\bft\b|ended|complete|played/.test(s)) return "finished";
  if (/sched|upcoming|not.?started|ns|fixture|pending|timed/.test(s)) return "scheduled";
  return "unknown";
}

function normalizeOne(g: Obj): LiveGame {
  // Teams can live under various keys, or be split into *_home / *_away fields.
  const home = teamBits(pick(g, ["home", "home_team", "homeTeam", "team_home", "teamA", "team1"]));
  const away = teamBits(pick(g, ["away", "away_team", "awayTeam", "team_away", "teamB", "team2"]));

  const homeName =
    home.name ?? asString(pick(g, ["home_name", "homeName", "home_team_name", "host"]));
  const awayName =
    away.name ?? asString(pick(g, ["away_name", "awayName", "away_team_name", "guest", "visitor"]));

  const homeScore =
    home.score ??
    asNumber(pick(g, ["home_score", "homeScore", "home_goals", "score_home", "goals_home", "fthg"]));
  const awayScore =
    away.score ??
    asNumber(pick(g, ["away_score", "awayScore", "away_goals", "score_away", "goals_away", "ftag"]));

  const statusRaw = asString(pick(g, ["status", "state", "match_status", "phase", "time_status"]));
  const finishedFlag = pick(g, ["finished", "is_finished", "completed", "played"]) === true;
  const liveFlag = pick(g, ["live", "is_live", "inplay"]) === true;

  return {
    id: asString(pick(g, ["id", "match_id", "game_id", "fixture_id", "_id"])),
    homeName,
    awayName,
    homeCode: home.code ?? asString(pick(g, ["home_code", "homeCode"]))?.toUpperCase(),
    awayCode: away.code ?? asString(pick(g, ["away_code", "awayCode"]))?.toUpperCase(),
    homeScore,
    awayScore,
    statusRaw,
    state: deriveState(statusRaw, finishedFlag || (homeScore !== undefined && awayScore !== undefined), liveFlag),
    kickoffIso: asString(pick(g, ["kickoff", "date", "datetime", "start_time", "utcDate", "time", "match_date"])),
    group: asString(pick(g, ["group", "group_name", "groupLetter"])),
    minute: asString(pick(g, ["minute", "elapsed", "clock", "min"])),
  };
}

/** Accepts whatever the proxy returns and pulls out an array of games. */
export function normalizeGames(payload: unknown): LiveGame[] {
  // The proxy wraps as { ok, data }. Unwrap, then locate the array.
  let data: unknown = payload;
  if (isObj(payload) && "data" in payload) data = (payload as Obj).data;

  let arr: unknown[] = [];
  if (Array.isArray(data)) arr = data;
  else if (isObj(data)) {
    // Common envelopes: { games: [...] } / { matches: [...] } / { results: [...] }
    const inner = pick(data, ["games", "matches", "fixtures", "results", "data", "items"]);
    if (Array.isArray(inner)) arr = inner;
  }

  return arr.filter(isObj).map((g) => normalizeOne(g as Obj));
}
