import type { Team } from "../types";

// Group assignments are taken verbatim from the provided worldcup26.ir README.
// Ratings (rating / attack / defense / style) are an editorial power index used
// only to drive the concierge's heuristics — they are estimates, not official.
// style: 0 = grind-it-out, 1 = goal-fest.

const raw: Array<[string, string, string, string, number, number, number, number]> = [
  // name, nameFa, fifaCode, group, rating, attack, defense, style
  // ── Group A
  ["Mexico", "مکزیک", "MEX", "A", 80, 78, 76, 0.6],
  ["South Africa", "آفریقای جنوبی", "RSA", "A", 66, 62, 64, 0.5],
  ["South Korea", "کره جنوبی", "KOR", "A", 76, 75, 72, 0.6],
  ["Czech Republic", "جمهوری چک", "CZE", "A", 74, 72, 73, 0.5],
  // ── Group B
  ["Canada", "کانادا", "CAN", "B", 76, 77, 71, 0.62],
  ["Switzerland", "سوئیس", "SUI", "B", 81, 76, 82, 0.42],
  ["Qatar", "قطر", "QAT", "B", 64, 63, 62, 0.5],
  ["Bosnia and Herzegovina", "بوسنی و هرزگوین", "BIH", "B", 71, 73, 68, 0.58],
  // ── Group C
  ["Brazil", "برزیل", "BRA", "C", 91, 90, 84, 0.7],
  ["Morocco", "مراکش", "MAR", "C", 83, 78, 84, 0.45],
  ["Haiti", "هائیتی", "HAI", "C", 58, 57, 55, 0.55],
  ["Scotland", "اسکاتلند", "SCO", "C", 73, 70, 73, 0.48],
  // ── Group D
  ["United States", "ایالات متحده", "USA", "D", 80, 79, 75, 0.6],
  ["Paraguay", "پاراگوئه", "PAR", "D", 73, 69, 75, 0.42],
  ["Australia", "استرالیا", "AUS", "D", 74, 71, 73, 0.5],
  ["Turkiye", "ترکیه", "TUR", "D", 81, 82, 74, 0.66],
  // ── Group E
  ["Germany", "آلمان", "GER", "E", 88, 87, 80, 0.66],
  ["Curacao", "کوراسائو", "CUW", "E", 60, 60, 57, 0.56],
  ["Ivory Coast", "ساحل عاج", "CIV", "E", 78, 78, 74, 0.6],
  ["Ecuador", "اکوادور", "ECU", "E", 79, 74, 80, 0.45],
  // ── Group F
  ["Netherlands", "هلند", "NED", "F", 87, 85, 82, 0.62],
  ["Japan", "ژاپن", "JPN", "F", 82, 81, 76, 0.64],
  ["Tunisia", "تونس", "TUN", "F", 71, 66, 73, 0.4],
  ["Sweden", "سوئد", "SWE", "F", 76, 78, 72, 0.6],
  // ── Group G
  ["Belgium", "بلژیک", "BEL", "G", 85, 85, 78, 0.64],
  ["Egypt", "مصر", "EGY", "G", 75, 74, 73, 0.52],
  ["Iran", "ایران", "IRN", "G", 72, 68, 75, 0.4],
  ["New Zealand", "نیوزیلند", "NZL", "G", 62, 60, 61, 0.5],
  // ── Group H
  ["Spain", "اسپانیا", "ESP", "H", 92, 90, 85, 0.66],
  ["Cape Verde", "کیپ ورد", "CPV", "H", 67, 67, 64, 0.58],
  ["Saudi Arabia", "عربستان", "KSA", "H", 68, 66, 67, 0.5],
  ["Uruguay", "اروگوئه", "URU", "H", 84, 82, 82, 0.55],
  // ── Group I
  ["France", "فرانسه", "FRA", "I", 90, 90, 84, 0.66],
  ["Senegal", "سنگال", "SEN", "I", 81, 79, 80, 0.55],
  ["Norway", "نروژ", "NOR", "I", 80, 84, 72, 0.7],
  ["Iraq", "عراق", "IRQ", "I", 65, 63, 64, 0.5],
  // ── Group J
  ["Argentina", "آرژانتین", "ARG", "J", 91, 89, 85, 0.62],
  ["Algeria", "الجزایر", "ALG", "J", 76, 76, 72, 0.58],
  ["Austria", "اتریش", "AUT", "J", 80, 79, 77, 0.6],
  ["Jordan", "اردن", "JOR", "J", 66, 64, 66, 0.46],
  // ── Group K
  ["Portugal", "پرتغال", "POR", "K", 89, 88, 81, 0.66],
  ["Colombia", "کلمبیا", "COL", "K", 83, 81, 80, 0.6],
  ["Uzbekistan", "ازبکستان", "UZB", "K", 67, 65, 67, 0.48],
  ["Congo DR", "کنگو", "COD", "K", 70, 70, 67, 0.56],
  // ── Group L
  ["England", "انگلیس", "ENG", "L", 89, 87, 84, 0.58],
  ["Croatia", "کرواسی", "CRO", "L", 83, 80, 81, 0.55],
  ["Ghana", "غنا", "GHA", "L", 74, 73, 71, 0.58],
  ["Panama", "پاناما", "PAN", "L", 66, 64, 65, 0.5],
];

export const TEAMS: Team[] = raw.map(
  ([name, nameFa, fifaCode, group, rating, attack, defense, style], i) => ({
    id: String(i + 1),
    name,
    nameFa,
    fifaCode,
    group,
    rating,
    attack,
    defense,
    style,
    flag: codeToFlag(fifaCode, name),
  }),
);

export const TEAM_BY_ID: Record<string, Team> = Object.fromEntries(
  TEAMS.map((t) => [t.id, t]),
);

/** Lookup by FIFA 3-letter code (upper-cased) — used to enrich live API data. */
export const TEAM_BY_CODE: Record<string, Team> = Object.fromEntries(
  TEAMS.map((t) => [t.fifaCode.toUpperCase(), t]),
);

/** Lookup by normalized name — fallback when the API gives names, not codes. */
export const TEAM_BY_NAME: Record<string, Team> = Object.fromEntries(
  TEAMS.map((t) => [t.name.toLowerCase().replace(/[^a-z]/g, ""), t]),
);

// Emoji flag fallback table (FIFA codes don't map cleanly to ISO, so map by hand).
function codeToFlag(code: string, name: string): string {
  const map: Record<string, string> = {
    MEX: "🇲🇽", RSA: "🇿🇦", KOR: "🇰🇷", CZE: "🇨🇿", CAN: "🇨🇦", SUI: "🇨🇭",
    QAT: "🇶🇦", BIH: "🇧🇦", BRA: "🇧🇷", MAR: "🇲🇦", HAI: "🇭🇹", SCO: "🏴",
    USA: "🇺🇸", PAR: "🇵🇾", AUS: "🇦🇺", TUR: "🇹🇷", GER: "🇩🇪", CUW: "🇨🇼",
    CIV: "🇨🇮", ECU: "🇪🇨", NED: "🇳🇱", JPN: "🇯🇵", TUN: "🇹🇳", SWE: "🇸🇪",
    BEL: "🇧🇪", EGY: "🇪🇬", IRN: "🇮🇷", NZL: "🇳🇿", ESP: "🇪🇸", CPV: "🇨🇻",
    KSA: "🇸🇦", URU: "🇺🇾", FRA: "🇫🇷", SEN: "🇸🇳", NOR: "🇳🇴", IRQ: "🇮🇶",
    ARG: "🇦🇷", ALG: "🇩🇿", AUT: "🇦🇹", JOR: "🇯🇴", POR: "🇵🇹", COL: "🇨🇴",
    UZB: "🇺🇿", COD: "🇨🇩", ENG: "🏴", CRO: "🇭🇷", GHA: "🇬🇭", PAN: "🇵🇦",
  };
  return map[code] ?? "🏳️";
}
