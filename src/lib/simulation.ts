import { FOCUS_TEAM, type Fixture, type MatchOutcome, type PlayedMatch, type TeamId, type TeamStanding } from "./league-data";
import {
  bundledSnapshot,
  strengthFromTeam,
  teamFromSnapshot,
  type LeagueSnapshot,
} from "./league-state";

export type OutcomeMap = Record<string, MatchOutcome>;

export interface SimulatedStanding extends TeamStanding {
  place: number;
  diff: number;
}

export interface ScenarioResult {
  standings: SimulatedStanding[];
  tornadoPlace: number;
  tornadoPoints: number;
  tornadoWins: number;
  tornadoLosses: number;
}

function cloneTeams(snapshot: LeagueSnapshot): TeamStanding[] {
  return snapshot.teams.map((t) => ({ ...t }));
}

function applyResult(
  teams: Map<TeamId, TeamStanding>,
  homeId: TeamId,
  awayId: TeamId,
  homeWon: boolean,
  homeScore: number,
  awayScore: number,
) {
  const home = teams.get(homeId)!;
  const away = teams.get(awayId)!;

  home.played += 1;
  away.played += 1;
  home.scored += homeScore;
  home.conceded += awayScore;
  away.scored += awayScore;
  away.conceded += homeScore;

  if (homeWon) {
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

function rankTeams(
  teams: TeamStanding[],
  played: PlayedMatch[],
  simulatedMatches: PlayedMatch[],
): SimulatedStanding[] {
  const allMatches = [...played, ...simulatedMatches];
  const sorted = [...teams].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;

    const tiedIds = new Set(
      teams.filter((t) => t.points === a.points).map((t) => t.id),
    );

    if (tiedIds.size >= 2) {
      const aH2h = h2hStats(allMatches, tiedIds, a.id);
      const bH2h = h2hStats(allMatches, tiedIds, b.id);
      if (bH2h.points !== aH2h.points) return bH2h.points - aH2h.points;
      if (bH2h.diff !== aH2h.diff) return bH2h.diff - aH2h.diff;
      if (bH2h.scored !== aH2h.scored) return bH2h.scored - aH2h.scored;
    }

    const aDiff = a.scored - a.conceded;
    const bDiff = b.scored - b.conceded;
    if (bDiff !== aDiff) return bDiff - aDiff;
    if (b.scored !== a.scored) return b.scored - a.scored;
    return a.name.localeCompare(b.name, "pl");
  });

  return sorted.map((t, i) => ({
    ...t,
    place: i + 1,
    diff: t.scored - t.conceded,
  }));
}

function defaultMargin(
  snapshot: LeagueSnapshot,
  homeId: TeamId,
  awayId: TeamId,
  homeWon: boolean,
): [number, number] {
  const homeStr = strengthFromTeam(teamFromSnapshot(snapshot, homeId));
  const awayStr = strengthFromTeam(teamFromSnapshot(snapshot, awayId));
  const gap = Math.abs(homeStr - awayStr);
  const margin = Math.max(4, Math.round(8 + gap * 0.55));
  const base = 68;
  if (homeWon) return [base + Math.round(margin / 2), base - Math.round(margin / 2)];
  return [base - Math.round(margin / 2), base + Math.round(margin / 2)];
}

export function emptyOutcomes(snapshot: LeagueSnapshot = bundledSnapshot()): OutcomeMap {
  return Object.fromEntries(
    snapshot.remaining.map((f) => [f.id, "unset"]),
  ) as OutcomeMap;
}

export function applyScenario(
  outcomes: OutcomeMap,
  snapshot: LeagueSnapshot = bundledSnapshot(),
): ScenarioResult {
  const teamList = cloneTeams(snapshot);
  const teams = new Map(teamList.map((t) => [t.id, t]));
  const simulated: PlayedMatch[] = [];

  for (const fixture of snapshot.remaining) {
    const outcome = outcomes[fixture.id];
    if (outcome === "unset" || outcome === undefined) {
      throw new Error(`Brak wyniku dla meczu ${fixture.id}`);
    }

    const homeWon = outcome === "home";
    const [homeScore, awayScore] = defaultMargin(
      snapshot,
      fixture.homeId,
      fixture.awayId,
      homeWon,
    );

    applyResult(teams, fixture.homeId, fixture.awayId, homeWon, homeScore, awayScore);
    simulated.push({
      homeId: fixture.homeId,
      awayId: fixture.awayId,
      homeScore,
      awayScore,
    });
  }

  const standings = rankTeams([...teams.values()], snapshot.played, simulated);
  const tornado = standings.find((t) => t.id === FOCUS_TEAM)!;

  return {
    standings,
    tornadoPlace: tornado.place,
    tornadoPoints: tornado.points,
    tornadoWins: tornado.wins,
    tornadoLosses: tornado.losses,
  };
}

function winProbability(
  snapshot: LeagueSnapshot,
  homeId: TeamId,
  awayId: TeamId,
): number {
  const home = strengthFromTeam(teamFromSnapshot(snapshot, homeId)) + 3;
  const away = strengthFromTeam(teamFromSnapshot(snapshot, awayId));
  const diff = home - away;
  return 1 / (1 + Math.exp(-diff / 12));
}

export type PresetId =
  | "optimistic"
  | "realistic"
  | "pessimistic"
  | "title_race"
  | "custom";

export interface PresetMeta {
  id: Exclude<PresetId, "custom">;
  name: string;
  description: string;
}

export const PRESET_META: PresetMeta[] = [
  {
    id: "optimistic",
    name: "Optymistyczny",
    description:
      "Tornado wygrywa wszystkie pozostałe mecze; w innych wygrywają faworyci formy.",
  },
  {
    id: "realistic",
    name: "Realistyczny",
    description:
      "Tornado wygrywa z wyraźnie słabszymi rywalami, przegrywa z topem; reszta według siły.",
  },
  {
    id: "pessimistic",
    name: "Pesymistyczny",
    description:
      "Tornado wygrywa tylko z najsłabszym rywalem; liderzy zbierają punkty.",
  },
  {
    id: "title_race",
    name: "Ścieżka do 1. miejsca",
    description:
      "Tornado wygrywa wszystko, a Krosno, Sokół i Stal gubią punkty poza meczami z Tornado.",
  },
];

function favoritesWin(snapshot: LeagueSnapshot): OutcomeMap {
  const outcomes = emptyOutcomes(snapshot);
  for (const f of snapshot.remaining) {
    const pHome = winProbability(snapshot, f.homeId, f.awayId);
    outcomes[f.id] = pHome >= 0.5 ? "home" : "away";
  }
  return outcomes;
}

function setTornadoResults(
  snapshot: LeagueSnapshot,
  outcomes: OutcomeMap,
  preferWinVs: Set<TeamId> | "all" | "weakest-only",
): OutcomeMap {
  const next = { ...outcomes };
  const tornadoFixtures = snapshot.remaining.filter(
    (f) => f.homeId === FOCUS_TEAM || f.awayId === FOCUS_TEAM,
  );

  let weakest: TeamId | null = null;
  if (preferWinVs === "weakest-only") {
    weakest = [...tornadoFixtures]
      .map((f) => (f.homeId === FOCUS_TEAM ? f.awayId : f.homeId))
      .sort(
        (a, b) =>
          strengthFromTeam(teamFromSnapshot(snapshot, a)) -
          strengthFromTeam(teamFromSnapshot(snapshot, b)),
      )[0];
  }

  for (const f of tornadoFixtures) {
    const opponent = f.homeId === FOCUS_TEAM ? f.awayId : f.homeId;
    let tornadoWins = false;
    if (preferWinVs === "all") tornadoWins = true;
    else if (preferWinVs === "weakest-only") tornadoWins = opponent === weakest;
    else tornadoWins = preferWinVs.has(opponent);

    const tornadoHome = f.homeId === FOCUS_TEAM;
    next[f.id] = tornadoWins === tornadoHome ? "home" : "away";
  }
  return next;
}

function realisticOpponents(snapshot: LeagueSnapshot): Set<TeamId> {
  // Win vs bottom half of remaining opponents by strength
  const opponents = snapshot.remaining
    .filter((f) => f.homeId === FOCUS_TEAM || f.awayId === FOCUS_TEAM)
    .map((f) => (f.homeId === FOCUS_TEAM ? f.awayId : f.homeId));
  const sorted = [...opponents].sort(
    (a, b) =>
      strengthFromTeam(teamFromSnapshot(snapshot, a)) -
      strengthFromTeam(teamFromSnapshot(snapshot, b)),
  );
  // Keep weaker half (at least 1 if any remain)
  const keep = Math.max(1, Math.floor(sorted.length / 2));
  return new Set(sorted.slice(0, keep));
}

export function buildPreset(
  id: Exclude<PresetId, "custom">,
  snapshot: LeagueSnapshot,
): OutcomeMap {
  if (id === "optimistic") {
    return setTornadoResults(snapshot, favoritesWin(snapshot), "all");
  }
  if (id === "realistic") {
    return setTornadoResults(
      snapshot,
      favoritesWin(snapshot),
      realisticOpponents(snapshot),
    );
  }
  if (id === "pessimistic") {
    return setTornadoResults(snapshot, favoritesWin(snapshot), "weakest-only");
  }

  // title_race
  const outcomes = emptyOutcomes(snapshot);
  for (const f of snapshot.remaining) {
    const involvesTornado = f.homeId === FOCUS_TEAM || f.awayId === FOCUS_TEAM;
    if (involvesTornado) {
      outcomes[f.id] = f.homeId === FOCUS_TEAM ? "home" : "away";
      continue;
    }

    const spoilers = new Set<TeamId>(["krosno", "sokol", "stal"]);
    if (f.homeId === "stal" && f.awayId === "siarka") {
      outcomes[f.id] = "away";
      continue;
    }
    if (f.homeId === "sokol" && f.awayId === "stal") {
      outcomes[f.id] = "away";
      continue;
    }
    if (f.homeId === "siarka" && f.awayId === "stal") {
      outcomes[f.id] = "home";
      continue;
    }
    if (f.homeId === "krosno" && f.awayId === "stal") {
      outcomes[f.id] = "away";
      continue;
    }
    if (spoilers.has(f.homeId) && !spoilers.has(f.awayId)) {
      if (f.homeId === "krosno" || f.homeId === "sokol") {
        outcomes[f.id] = "away";
        continue;
      }
    }
    if (spoilers.has(f.awayId) && !spoilers.has(f.homeId)) {
      if (f.awayId === "krosno" || f.awayId === "sokol") {
        outcomes[f.id] = "home";
        continue;
      }
    }
    if (f.homeId === "sokol" && f.awayId === "krosno") {
      outcomes[f.id] = "home";
      continue;
    }
    if (f.homeId === "krosno" && f.awayId === "sokol") {
      outcomes[f.id] = "away";
      continue;
    }

    const pHome = winProbability(snapshot, f.homeId, f.awayId);
    outcomes[f.id] = pHome >= 0.5 ? "home" : "away";
  }
  return outcomes;
}

export function outcomesComplete(
  outcomes: OutcomeMap,
  snapshot: LeagueSnapshot = bundledSnapshot(),
): boolean {
  return snapshot.remaining.every(
    (f) => outcomes[f.id] === "home" || outcomes[f.id] === "away",
  );
}

export function countTornadoWins(
  outcomes: OutcomeMap,
  snapshot: LeagueSnapshot = bundledSnapshot(),
): number {
  let wins = 0;
  for (const f of snapshot.remaining) {
    if (f.homeId !== FOCUS_TEAM && f.awayId !== FOCUS_TEAM) continue;
    const o = outcomes[f.id];
    if (o === "unset") continue;
    const tornadoWon =
      (f.homeId === FOCUS_TEAM && o === "home") ||
      (f.awayId === FOCUS_TEAM && o === "away");
    if (tornadoWon) wins += 1;
  }
  return wins;
}

/** @deprecated keep for scripts — use buildPreset */
export const PRESETS = PRESET_META.map((meta) => ({
  ...meta,
  build: () => buildPreset(meta.id, bundledSnapshot()),
}));

// silence unused Fixture import if tree-shaken differently
export type { Fixture };
