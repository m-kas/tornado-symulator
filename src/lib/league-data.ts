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

export const LEAGUE_NAME = "U-13 M";
export const SEASON_NAME = "2026/2027";
export const FOCUS_TEAM: TeamId = "tornado";
export const GAMES_PER_TEAM = 14;
export const LEAGUE_ID = 207;
export const SEASON_ID = 29;
