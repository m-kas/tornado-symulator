export type TeamId =
  | "tornado"
  | "sokol"
  | "krosno"
  | "siarka"
  | "stal"
  | "basket"
  | "wilki"
  | "dziki";

export type MatchOutcome = "home" | "away" | "unset";

export interface TeamStanding {
  id: TeamId;
  name: string;
  shortName: string;
  points: number;
  played: number;
  wins: number;
  losses: number;
  scored: number;
  conceded: number;
}

export interface Fixture {
  id: string;
  round: number;
  date: string;
  homeId: TeamId;
  awayId: TeamId;
  /** Known final score if already played — not used for remaining fixtures. */
  homeScore?: number;
  awayScore?: number;
}

export interface PlayedMatch {
  homeId: TeamId;
  awayId: TeamId;
  homeScore: number;
  awayScore: number;
}

/** Snapshot from podkarpackikosz.com.pl — U-13 M, sezon 2026/2027 (stan ok. 16.12.2026). */
export const SNAPSHOT_DATE = "16.12.2026";
export const LEAGUE_NAME = "U-13 M";
export const SEASON_NAME = "2026/2027";
export const FOCUS_TEAM: TeamId = "tornado";
export const GAMES_PER_TEAM = 14;

export const TEAMS: TeamStanding[] = [
  {
    id: "tornado",
    name: "TORNADO Rzeszów",
    shortName: "Tornado",
    points: 16,
    played: 10,
    wins: 6,
    losses: 4,
    scored: 672,
    conceded: 615,
  },
  {
    id: "sokol",
    name: "PGE Akademia Koszykówki Sokół Łańcut",
    shortName: "Sokół Łańcut",
    points: 16,
    played: 9,
    wins: 7,
    losses: 2,
    scored: 698,
    conceded: 511,
  },
  {
    id: "krosno",
    name: "Akademia Koszykówki Junior Basket MOSiR Krosno",
    shortName: "Krosno",
    points: 15,
    played: 8,
    wins: 7,
    losses: 1,
    scored: 734,
    conceded: 480,
  },
  {
    id: "siarka",
    name: "MKKS Siarka Tarnobrzeg",
    shortName: "Siarka",
    points: 15,
    played: 10,
    wins: 5,
    losses: 5,
    scored: 655,
    conceded: 735,
  },
  {
    id: "stal",
    name: "ZKS Stal Stalowa Wola",
    shortName: "Stal SW",
    points: 14,
    played: 9,
    wins: 5,
    losses: 4,
    scored: 757,
    conceded: 659,
  },
  {
    id: "basket",
    name: "UKS BASKET 15 Przemyśl",
    shortName: "Basket 15",
    points: 12,
    played: 9,
    wins: 3,
    losses: 6,
    scored: 605,
    conceded: 698,
  },
  {
    id: "wilki",
    name: "Wilki Rzeszów",
    shortName: "Wilki",
    points: 11,
    played: 9,
    wins: 2,
    losses: 7,
    scored: 569,
    conceded: 757,
  },
  {
    id: "dziki",
    name: "DZIKI MIELEC",
    shortName: "Dziki",
    points: 9,
    played: 8,
    wins: 1,
    losses: 7,
    scored: 429,
    conceded: 664,
  },
];

/** Remaining fixtures only (win = 2 pkt, loss = 1 pkt), chronological. */
export const REMAINING_FIXTURES: Fixture[] = [
  {
    id: "r13-dziki-tornado",
    round: 13,
    date: "19.12.2026",
    homeId: "dziki",
    awayId: "tornado",
  },
  {
    id: "r13-wilki-basket",
    round: 13,
    date: "19.12.2026",
    homeId: "wilki",
    awayId: "basket",
  },
  {
    id: "r13-krosno-stal",
    round: 13,
    date: "20.12.2026",
    homeId: "krosno",
    awayId: "stal",
  },
  {
    id: "r14-stal-wilki",
    round: 14,
    date: "02.01.2027",
    homeId: "stal",
    awayId: "wilki",
  },
  {
    id: "r14-basket-dziki",
    round: 14,
    date: "02.01.2027",
    homeId: "basket",
    awayId: "dziki",
  },
  {
    id: "r14-tornado-sokol",
    round: 14,
    date: "02.01.2027",
    homeId: "tornado",
    awayId: "sokol",
  },
  {
    id: "r15-sokol-basket",
    round: 15,
    date: "09.01.2027",
    homeId: "sokol",
    awayId: "basket",
  },
  {
    id: "r15-dziki-stal",
    round: 15,
    date: "09.01.2027",
    homeId: "dziki",
    awayId: "stal",
  },
  {
    id: "r15-wilki-krosno",
    round: 15,
    date: "09.01.2027",
    homeId: "wilki",
    awayId: "krosno",
  },
  {
    id: "r11-siarka-dziki",
    round: 11,
    date: "10.01.2027",
    homeId: "siarka",
    awayId: "dziki",
  },
  {
    id: "r16-dziki-krosno",
    round: 16,
    date: "16.01.2027",
    homeId: "dziki",
    awayId: "krosno",
  },
  {
    id: "r16-sokol-stal",
    round: 16,
    date: "16.01.2027",
    homeId: "sokol",
    awayId: "stal",
  },
  {
    id: "r16-basket-siarka",
    round: 16,
    date: "16.01.2027",
    homeId: "basket",
    awayId: "siarka",
  },
  {
    id: "r17-siarka-stal",
    round: 17,
    date: "06.02.2027",
    homeId: "siarka",
    awayId: "stal",
  },
  {
    id: "r17-sokol-krosno",
    round: 17,
    date: "06.02.2027",
    homeId: "sokol",
    awayId: "krosno",
  },
  {
    id: "r17-dziki-wilki",
    round: 17,
    date: "06.02.2027",
    homeId: "dziki",
    awayId: "wilki",
  },
  {
    id: "r11-krosno-tornado",
    round: 11,
    date: "07.02.2027",
    homeId: "krosno",
    awayId: "tornado",
  },
  {
    id: "r18-sokol-wilki",
    round: 18,
    date: "13.02.2027",
    homeId: "sokol",
    awayId: "wilki",
  },
  {
    id: "r18-krosno-siarka",
    round: 18,
    date: "13.02.2027",
    homeId: "krosno",
    awayId: "siarka",
  },
  {
    id: "r18-basket-tornado",
    round: 18,
    date: "13.02.2027",
    homeId: "basket",
    awayId: "tornado",
  },
];

/** Played matches used for head-to-head tiebreakers. */
export const PLAYED_MATCHES: PlayedMatch[] = [
  { homeId: "stal", awayId: "tornado", homeScore: 100, awayScore: 72 },
  { homeId: "wilki", awayId: "siarka", homeScore: 95, awayScore: 71 },
  { homeId: "dziki", awayId: "sokol", homeScore: 47, awayScore: 94 },
  { homeId: "dziki", awayId: "siarka", homeScore: 57, awayScore: 58 },
  { homeId: "basket", awayId: "stal", homeScore: 61, awayScore: 94 },
  { homeId: "tornado", awayId: "krosno", homeScore: 54, awayScore: 55 },
  { homeId: "sokol", awayId: "siarka", homeScore: 101, awayScore: 37 },
  { homeId: "wilki", awayId: "tornado", homeScore: 57, awayScore: 69 },
  { homeId: "krosno", awayId: "basket", homeScore: 103, awayScore: 50 },
  { homeId: "stal", awayId: "krosno", homeScore: 80, awayScore: 95 },
  { homeId: "tornado", awayId: "dziki", homeScore: 56, awayScore: 58 },
  { homeId: "basket", awayId: "wilki", homeScore: 77, awayScore: 59 },
  { homeId: "dziki", awayId: "basket", homeScore: 67, awayScore: 68 },
  { homeId: "sokol", awayId: "tornado", homeScore: 57, awayScore: 65 },
  { homeId: "wilki", awayId: "stal", homeScore: 66, awayScore: 91 },
  { homeId: "tornado", awayId: "siarka", homeScore: 69, awayScore: 58 },
  { homeId: "stal", awayId: "dziki", homeScore: 90, awayScore: 43 },
  { homeId: "krosno", awayId: "wilki", homeScore: 117, awayScore: 34 },
  { homeId: "basket", awayId: "sokol", homeScore: 76, awayScore: 53 },
  { homeId: "stal", awayId: "sokol", homeScore: 70, awayScore: 100 },
  { homeId: "krosno", awayId: "dziki", homeScore: 108, awayScore: 32 },
  { homeId: "siarka", awayId: "basket", homeScore: 75, awayScore: 72 },
  { homeId: "wilki", awayId: "dziki", homeScore: 94, awayScore: 85 },
  { homeId: "stal", awayId: "siarka", homeScore: 66, awayScore: 67 },
  { homeId: "krosno", awayId: "sokol", homeScore: 63, awayScore: 64 },
  { homeId: "tornado", awayId: "basket", homeScore: 77, awayScore: 53 },
  { homeId: "wilki", awayId: "sokol", homeScore: 67, awayScore: 71 },
  { homeId: "siarka", awayId: "krosno", homeScore: 86, awayScore: 110 },
  { homeId: "tornado", awayId: "stal", homeScore: 87, awayScore: 79 },
  { homeId: "sokol", awayId: "dziki", homeScore: 96, awayScore: 40 },
  { homeId: "siarka", awayId: "wilki", homeScore: 101, awayScore: 55 },
  { homeId: "stal", awayId: "basket", homeScore: 87, awayScore: 68 },
  { homeId: "basket", awayId: "krosno", homeScore: 80, awayScore: 83 },
  { homeId: "tornado", awayId: "wilki", homeScore: 75, awayScore: 42 },
  { homeId: "siarka", awayId: "sokol", homeScore: 46, awayScore: 62 },
  { homeId: "siarka", awayId: "tornado", homeScore: 56, awayScore: 48 },
];

export function teamById(id: TeamId): TeamStanding {
  const team = TEAMS.find((t) => t.id === id);
  if (!team) throw new Error(`Unknown team ${id}`);
  return team;
}

export function strengthRating(team: TeamStanding): number {
  if (team.played === 0) return 0;
  return (team.scored - team.conceded) / team.played;
}

export const TORNADO_REMAINING = REMAINING_FIXTURES.filter(
  (f) => f.homeId === FOCUS_TEAM || f.awayId === FOCUS_TEAM,
);
