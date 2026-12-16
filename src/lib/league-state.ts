import u12SnapshotJson from "@/data/u12m-snapshot.json";
import u13SnapshotJson from "@/data/u13m-snapshot.json";
import {
  DEFAULT_FOCUS,
  getFocusOption,
  getLeague,
  type Fixture,
  type FocusKey,
  type LeagueDef,
  type LeagueKey,
  type PlayedMatch,
  type TeamId,
  type TeamStanding,
} from "./league-data";

export interface LeagueSnapshot {
  asOf: string;
  /** ISO timestamp of last successful fetch (UTC). */
  updatedAt?: string;
  source: "bundled" | "live";
  leagueKey: LeagueKey;
  teams: TeamStanding[];
  remaining: Fixture[];
  played: PlayedMatch[];
}

interface SnapshotFile {
  asOf: string;
  updatedAt?: string;
  leagueId?: number;
  seasonId?: number;
  teams: TeamStanding[];
  remaining: Fixture[];
  played: PlayedMatch[];
}

const BUNDLED_FILES: Record<LeagueKey, SnapshotFile> = {
  u13m: u13SnapshotJson as SnapshotFile,
  u12m: u12SnapshotJson as SnapshotFile,
};

export function bundledSnapshot(leagueKey: LeagueKey = "u13m"): LeagueSnapshot {
  const file = BUNDLED_FILES[leagueKey];
  return {
    asOf: file.asOf,
    updatedAt: file.updatedAt,
    source: "bundled",
    leagueKey,
    teams: file.teams.map((t) => ({ ...t })),
    remaining: file.remaining.map((f) => ({ ...f })),
    played: file.played.map((m) => ({ ...m })),
  };
}

export function bundledSnapshotForFocus(
  focusKey: FocusKey = DEFAULT_FOCUS,
): LeagueSnapshot {
  return bundledSnapshot(getFocusOption(focusKey).leagueKey);
}

export function emptyTeamStats(league: LeagueDef): Record<TeamId, TeamStanding> {
  const out: Record<TeamId, TeamStanding> = {};
  for (const team of league.teams) {
    out[team.id] = {
      id: team.id,
      name: team.name,
      shortName: team.shortName,
      points: 0,
      played: 0,
      wins: 0,
      losses: 0,
      scored: 0,
      conceded: 0,
    };
  }
  return out;
}

function h2hStats(
  matches: PlayedMatch[],
  group: Set<TeamId>,
  teamId: TeamId,
): { points: number; diff: number; scored: number } {
  let points = 0;
  let scored = 0;
  let conceded = 0;
  for (const m of matches) {
    if (!group.has(m.homeId) || !group.has(m.awayId)) continue;
    if (m.homeId !== teamId && m.awayId !== teamId) continue;
    if (m.homeId === teamId) {
      scored += m.homeScore;
      conceded += m.awayScore;
      points += m.homeScore > m.awayScore ? 2 : 1;
    } else {
      scored += m.awayScore;
      conceded += m.homeScore;
      points += m.awayScore > m.homeScore ? 2 : 1;
    }
  }
  return { points, diff: scored - conceded, scored };
}

export function buildTeamsFromPlayed(
  played: PlayedMatch[],
  league: LeagueDef,
): TeamStanding[] {
  const teams = emptyTeamStats(league);

  for (const m of played) {
    const home = teams[m.homeId];
    const away = teams[m.awayId];
    if (!home || !away) continue;
    home.played += 1;
    away.played += 1;
    home.scored += m.homeScore;
    home.conceded += m.awayScore;
    away.scored += m.awayScore;
    away.conceded += m.homeScore;

    if (m.homeScore > m.awayScore) {
      home.wins += 1;
      home.points += 2;
      away.losses += 1;
      away.points += 1;
    } else {
      away.wins += 1;
      away.points += 2;
      home.losses += 1;
      home.points += 1;
    }
  }

  const list = Object.values(teams);
  return list.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    const tied = new Set(list.filter((t) => t.points === a.points).map((t) => t.id));
    if (tied.size >= 2) {
      const aH = h2hStats(played, tied, a.id);
      const bH = h2hStats(played, tied, b.id);
      if (bH.points !== aH.points) return bH.points - aH.points;
      if (bH.diff !== aH.diff) return bH.diff - aH.diff;
      if (bH.scored !== aH.scored) return bH.scored - aH.scored;
    }
    const aDiff = a.scored - a.conceded;
    const bDiff = b.scored - b.conceded;
    if (bDiff !== aDiff) return bDiff - aDiff;
    return b.scored - a.scored;
  });
}

export function teamFromSnapshot(snapshot: LeagueSnapshot, id: TeamId): TeamStanding {
  const team = snapshot.teams.find((t) => t.id === id);
  if (!team) throw new Error(`Unknown team ${id}`);
  return team;
}

export function strengthFromTeam(team: TeamStanding): number {
  if (team.played === 0) return 0;
  return (team.scored - team.conceded) / team.played;
}

export function focusRemaining(
  snapshot: LeagueSnapshot,
  focusTeamId: TeamId,
): Fixture[] {
  return snapshot.remaining.filter(
    (f) => f.homeId === focusTeamId || f.awayId === focusTeamId,
  );
}

/** @deprecated use focusRemaining */
export function tornadoRemaining(snapshot: LeagueSnapshot): Fixture[] {
  return focusRemaining(snapshot, "tornado");
}

export function gamesLeftLabel(
  snapshot: LeagueSnapshot,
  focusTeamId: TeamId,
  gamesPerTeam?: number,
): number {
  const league = getLeague(snapshot.leagueKey);
  const limit = gamesPerTeam ?? league.gamesPerTeam;
  const focus = snapshot.teams.find((t) => t.id === focusTeamId);
  if (!focus) return focusRemaining(snapshot, focusTeamId).length;
  return Math.max(0, limit - focus.played);
}

export function formatTodayPl(): string {
  const now = new Date();
  return new Intl.DateTimeFormat("pl-PL", {
    timeZone: "Europe/Warsaw",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })
    .format(now)
    .replace(/\//g, ".");
}

/** e.g. "16.12.2026, 19:48" in Europe/Warsaw */
export function formatSnapshotStamp(snapshot: LeagueSnapshot): string {
  if (snapshot.updatedAt) {
    const d = new Date(snapshot.updatedAt);
    if (!Number.isNaN(d.getTime())) {
      return new Intl.DateTimeFormat("pl-PL", {
        timeZone: "Europe/Warsaw",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      })
        .format(d)
        .replace(/\//g, ".");
    }
  }
  return snapshot.asOf;
}
