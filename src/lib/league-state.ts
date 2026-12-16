import snapshotJson from "@/data/league-snapshot.json";
import {
  FOCUS_TEAM,
  GAMES_PER_TEAM,
  type Fixture,
  type PlayedMatch,
  type TeamId,
  type TeamStanding,
} from "./league-data";

export interface LeagueSnapshot {
  asOf: string;
  source: "bundled" | "live";
  teams: TeamStanding[];
  remaining: Fixture[];
  played: PlayedMatch[];
}

interface SnapshotFile {
  asOf: string;
  updatedAt?: string;
  teams: TeamStanding[];
  remaining: Fixture[];
  played: PlayedMatch[];
}

const file = snapshotJson as SnapshotFile;

export function bundledSnapshot(): LeagueSnapshot {
  return {
    asOf: file.asOf,
    source: "bundled",
    teams: file.teams.map((t) => ({ ...t })),
    remaining: file.remaining.map((f) => ({ ...f })),
    played: file.played.map((m) => ({ ...m })),
  };
}

export function emptyTeamStats(): Record<TeamId, TeamStanding> {
  const base: Record<
    TeamId,
    Omit<TeamStanding, "points" | "played" | "wins" | "losses" | "scored" | "conceded">
  > = {
    tornado: {
      id: "tornado",
      name: "TORNADO Rzeszów",
      shortName: "Tornado",
    },
    sokol: {
      id: "sokol",
      name: "PGE Akademia Koszykówki Sokół Łańcut",
      shortName: "Sokół Łańcut",
    },
    krosno: {
      id: "krosno",
      name: "Akademia Koszykówki Junior Basket MOSiR Krosno",
      shortName: "Krosno",
    },
    siarka: {
      id: "siarka",
      name: "MKKS Siarka Tarnobrzeg",
      shortName: "Siarka",
    },
    stal: {
      id: "stal",
      name: "ZKS Stal Stalowa Wola",
      shortName: "Stal SW",
    },
    basket: {
      id: "basket",
      name: "UKS BASKET 15 Przemyśl",
      shortName: "Basket 15",
    },
    wilki: {
      id: "wilki",
      name: "Wilki Rzeszów",
      shortName: "Wilki",
    },
    dziki: {
      id: "dziki",
      name: "DZIKI MIELEC",
      shortName: "Dziki",
    },
  };

  const out = {} as Record<TeamId, TeamStanding>;
  for (const id of Object.keys(base) as TeamId[]) {
    out[id] = {
      ...base[id],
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

export function buildTeamsFromPlayed(played: PlayedMatch[]): TeamStanding[] {
  const teams = emptyTeamStats();

  for (const m of played) {
    const home = teams[m.homeId];
    const away = teams[m.awayId];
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

export function tornadoRemaining(snapshot: LeagueSnapshot): Fixture[] {
  return snapshot.remaining.filter(
    (f) => f.homeId === FOCUS_TEAM || f.awayId === FOCUS_TEAM,
  );
}

export function gamesLeftLabel(snapshot: LeagueSnapshot): number {
  const tornado = snapshot.teams.find((t) => t.id === FOCUS_TEAM);
  if (!tornado) return tornadoRemaining(snapshot).length;
  return Math.max(0, GAMES_PER_TEAM - tornado.played);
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
