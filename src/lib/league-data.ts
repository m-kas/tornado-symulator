export type TeamId = string;

export type LeagueKey = "u13m" | "u12m";

export type FocusKey = "u13m-tornado" | "u12m-tornado" | "u12m-tornado-ii";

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
  homeScore?: number;
  awayScore?: number;
}

export interface PlayedMatch {
  homeId: TeamId;
  awayId: TeamId;
  homeScore: number;
  awayScore: number;
}

export interface TeamDef {
  id: TeamId;
  name: string;
  shortName: string;
  /** Name patterns for schedule parsing — more specific entries first. */
  patterns: RegExp[];
}

export interface LeagueDef {
  key: LeagueKey;
  leagueId: number;
  seasonId: number;
  leagueName: string;
  seasonName: string;
  gamesPerTeam: number;
  /** Relative path under src/data used by the refresh script. */
  snapshotFile: string;
  teams: TeamDef[];
}

export interface FocusOption {
  key: FocusKey;
  label: string;
  leagueKey: LeagueKey;
  focusTeamId: TeamId;
  brandTitle: string;
}

export const SEASON_NAME = "2026/2027";
export const SEASON_ID = 29;

export const U13M: LeagueDef = {
  key: "u13m",
  leagueId: 207,
  seasonId: SEASON_ID,
  leagueName: "U-13 M",
  seasonName: SEASON_NAME,
  gamesPerTeam: 14,
  snapshotFile: "u13m-snapshot.json",
  teams: [
    {
      id: "tornado",
      name: "TORNADO Rzeszów",
      shortName: "Tornado",
      patterns: [/^TORNADO\s+Rzesz[oó]w$/i, /^Tornado$/i],
    },
    {
      id: "sokol",
      name: "PGE Akademia Koszykówki Sokół Łańcut",
      shortName: "Sokół Łańcut",
      patterns: [
        /^PGE\s+Akademia\s+Koszyk[oó]wki\s+Sok[oó][łl]\s+[ŁL]a[nń]cut$/i,
        /^Sok[oó][łl]\s+[ŁL]a[nń]cut$/i,
        /^Sok[oó][łl]$/i,
      ],
    },
    {
      id: "krosno",
      name: "Akademia Koszykówki Junior Basket MOSiR Krosno",
      shortName: "Krosno",
      patterns: [
        /^Akademia\s+Koszyk[oó]wki\s+Junior\s+Basket\s+MOSiR\s+Krosno$/i,
        /^Junior\s+Basket\s+MOSiR\s+Krosno$/i,
        /^Krosno$/i,
      ],
    },
    {
      id: "siarka",
      name: "MKKS Siarka Tarnobrzeg",
      shortName: "Siarka",
      patterns: [
        /^M[łl]odzie[zż]owy\s+Koszykarski\s+Klub\s+Sportowy\s+Siarka\s+Tarnobrzeg$/i,
        /^MKKS\s+Siarka\s+Tarnobrzeg$/i,
        /^Siarka$/i,
      ],
    },
    {
      id: "stal",
      name: "ZKS Stal Stalowa Wola",
      shortName: "Stal SW",
      patterns: [/^ZKS\s+Stal\s+Stalowa\s+Wola$/i, /^Stal\s+SW$/i, /^Stal$/i],
    },
    {
      id: "basket",
      name: "UKS BASKET 15 Przemyśl",
      shortName: "Basket 15",
      patterns: [/^UKS\s+BASKET\s+15\s+Przemy[sś]l$/i, /^Basket\s+15$/i],
    },
    {
      id: "wilki",
      name: "Wilki Rzeszów",
      shortName: "Wilki",
      patterns: [/^Wilki\s+Rzesz[oó]w$/i, /^Wilki$/i],
    },
    {
      id: "dziki",
      name: "DZIKI MIELEC",
      shortName: "Dziki",
      patterns: [/^DZIKI\s+MIELEC$/i, /^Dziki$/i],
    },
  ],
};

export const U12M: LeagueDef = {
  key: "u12m",
  leagueId: 87,
  seasonId: SEASON_ID,
  leagueName: "U-12 M",
  seasonName: SEASON_NAME,
  gamesPerTeam: 10,
  snapshotFile: "u12m-snapshot.json",
  // More specific names (II / I) must come before the base club names.
  teams: [
    {
      id: "tornado-ii",
      name: "TORNADO Rzeszów II",
      shortName: "Tornado II",
      patterns: [/^TORNADO\s+Rzesz[oó]w\s+II$/i, /^Tornado\s+II$/i],
    },
    {
      id: "tornado",
      name: "TORNADO Rzeszów",
      shortName: "Tornado",
      patterns: [/^TORNADO\s+Rzesz[oó]w$/i, /^Tornado$/i],
    },
    {
      id: "wilki-ii",
      name: "Wilki Rzeszów II",
      shortName: "Wilki II",
      patterns: [/^Wilki\s+Rzesz[oó]w\s+II$/i, /^Wilki\s+II$/i],
    },
    {
      id: "wilki",
      name: "Wilki Rzeszów",
      shortName: "Wilki",
      patterns: [/^Wilki\s+Rzesz[oó]w$/i, /^Wilki$/i],
    },
    {
      id: "basket-ii",
      name: "UKS BASKET 15 Przemyśl II",
      shortName: "Basket 15 II",
      patterns: [
        /^UKS\s+BASKET\s+15\s+Przemy[sś]l\s+II$/i,
        /^Basket\s+15\s+II$/i,
      ],
    },
    {
      id: "basket-i",
      name: "UKS BASKET 15 Przemyśl I",
      shortName: "Basket 15 I",
      patterns: [
        /^UKS\s+BASKET\s+15\s+Przemy[sś]l\s+I$/i,
        /^Basket\s+15\s+I$/i,
      ],
    },
    {
      id: "sokol",
      name: "PGE Akademia Koszykówki Sokół Łańcut",
      shortName: "Sokół Łańcut",
      patterns: [
        /^PGE\s+Akademia\s+Koszyk[oó]wki\s+Sok[oó][łl]\s+[ŁL]a[nń]cut$/i,
        /^Sok[oó][łl]\s+[ŁL]a[nń]cut$/i,
        /^Sok[oó][łl]$/i,
      ],
    },
    {
      id: "krosno",
      name: "Akademia Koszykówki Junior Basket MOSiR Krosno",
      shortName: "Krosno",
      patterns: [
        /^Akademia\s+Koszyk[oó]wki\s+Junior\s+Basket\s+MOSiR\s+Krosno$/i,
        /^Junior\s+Basket\s+MOSiR\s+Krosno$/i,
        /^Krosno$/i,
      ],
    },
    {
      id: "siarka",
      name: "Młodzieżowy Koszykarski Klub Sportowy Siarka Tarnobrzeg",
      shortName: "Siarka",
      patterns: [
        /^M[łl]odzie[zż]owy\s+Koszykarski\s+Klub\s+Sportowy\s+Siarka\s+Tarnobrzeg$/i,
        /^MKKS\s+Siarka\s+Tarnobrzeg$/i,
        /^Siarka$/i,
      ],
    },
    {
      id: "ropczyce",
      name: "Stowarzyszenie Basket School Ropczyce",
      shortName: "Ropczyce",
      patterns: [
        /^Stowarzyszenie\s+Basket\s+School\s+Ropczyce$/i,
        /^Basket\s+School\s+Ropczyce$/i,
        /^Ropczyce$/i,
      ],
    },
    {
      id: "spz",
      name: "SPZ WJM RZESZÓW",
      shortName: "SPZ WJM",
      patterns: [/^SPZ\s+WJM\s+RZESZ[OÓ]W$/i, /^SPZ\s+WJM$/i, /^SPZ$/i],
    },
  ],
};

export const LEAGUES: Record<LeagueKey, LeagueDef> = {
  u13m: U13M,
  u12m: U12M,
};

export const LEAGUE_LIST: LeagueDef[] = [U13M, U12M];

export const FOCUS_OPTIONS: FocusOption[] = [
  {
    key: "u13m-tornado",
    label: "Tornado Rzeszów (U-13 M)",
    leagueKey: "u13m",
    focusTeamId: "tornado",
    brandTitle: "TORNADO Rzeszów · U-13 M",
  },
  {
    key: "u12m-tornado",
    label: "Tornado Rzeszów (U-12 M)",
    leagueKey: "u12m",
    focusTeamId: "tornado",
    brandTitle: "TORNADO Rzeszów · U-12 M",
  },
  {
    key: "u12m-tornado-ii",
    label: "Tornado Rzeszów II (U-12 M)",
    leagueKey: "u12m",
    focusTeamId: "tornado-ii",
    brandTitle: "TORNADO Rzeszów II · U-12 M",
  },
];

export const DEFAULT_FOCUS: FocusKey = "u13m-tornado";

export function getFocusOption(key: FocusKey): FocusOption {
  const found = FOCUS_OPTIONS.find((o) => o.key === key);
  if (!found) throw new Error(`Unknown focus ${key}`);
  return found;
}

export function getLeague(key: LeagueKey): LeagueDef {
  return LEAGUES[key];
}

/** @deprecated use FocusOption / LeagueDef */
export const LEAGUE_NAME = U13M.leagueName;
export const FOCUS_TEAM: TeamId = "tornado";
export const GAMES_PER_TEAM = U13M.gamesPerTeam;
export const LEAGUE_ID = U13M.leagueId;
