import {
  type Fixture,
  type MatchOutcome,
  type PlayedMatch,
  type TeamId,
  type TeamStanding,
} from "./league-data";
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
  focusPlace: number;
  focusPoints: number;
  focusWins: number;
  focusLosses: number;
  /** @deprecated alias for focusPlace */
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

export function emptyOutcomes(snapshot: LeagueSnapshot): OutcomeMap {
  return Object.fromEntries(
    snapshot.remaining.map((f) => [f.id, "unset"]),
  ) as OutcomeMap;
}

export function applyScenario(
  outcomes: OutcomeMap,
  snapshot: LeagueSnapshot,
  focusTeamId: TeamId,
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
  const focus = standings.find((t) => t.id === focusTeamId)!;

  return {
    standings,
    focusPlace: focus.place,
    focusPoints: focus.points,
    focusWins: focus.wins,
    focusLosses: focus.losses,
    tornadoPlace: focus.place,
    tornadoPoints: focus.points,
    tornadoWins: focus.wins,
    tornadoLosses: focus.losses,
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
      "Wybrana drużyna wygrywa wszystkie pozostałe mecze; w innych wygrywają faworyci formy.",
  },
  {
    id: "realistic",
    name: "Realistyczny",
    description:
      "Wybrana drużyna wygrywa z wyraźnie słabszymi rywalami, przegrywa z topem; reszta według siły.",
  },
  {
    id: "pessimistic",
    name: "Pesymistyczny",
    description:
      "Wybrana drużyna wygrywa tylko z najsłabszym rywalem; liderzy zbierają punkty.",
  },
  {
    id: "title_race",
    name: "Ścieżka do 1. miejsca",
    description:
      "Wybrana drużyna wygrywa wszystko, a najbliżsi rywale gubią punkty poza meczami z nią.",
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

function setFocusResults(
  snapshot: LeagueSnapshot,
  focusTeamId: TeamId,
  outcomes: OutcomeMap,
  preferWinVs: Set<TeamId> | "all" | "weakest-only",
): OutcomeMap {
  const next = { ...outcomes };
  const focusFixtures = snapshot.remaining.filter(
    (f) => f.homeId === focusTeamId || f.awayId === focusTeamId,
  );

  let weakest: TeamId | null = null;
  if (preferWinVs === "weakest-only") {
    weakest = [...focusFixtures]
      .map((f) => (f.homeId === focusTeamId ? f.awayId : f.homeId))
      .sort(
        (a, b) =>
          strengthFromTeam(teamFromSnapshot(snapshot, a)) -
          strengthFromTeam(teamFromSnapshot(snapshot, b)),
      )[0];
  }

  for (const f of focusFixtures) {
    const opponent = f.homeId === focusTeamId ? f.awayId : f.homeId;
    let focusWins = false;
    if (preferWinVs === "all") focusWins = true;
    else if (preferWinVs === "weakest-only") focusWins = opponent === weakest;
    else focusWins = preferWinVs.has(opponent);

    const focusHome = f.homeId === focusTeamId;
    next[f.id] = focusWins === focusHome ? "home" : "away";
  }
  return next;
}

function realisticOpponents(
  snapshot: LeagueSnapshot,
  focusTeamId: TeamId,
): Set<TeamId> {
  const opponents = snapshot.remaining
    .filter((f) => f.homeId === focusTeamId || f.awayId === focusTeamId)
    .map((f) => (f.homeId === focusTeamId ? f.awayId : f.homeId));
  const sorted = [...opponents].sort(
    (a, b) =>
      strengthFromTeam(teamFromSnapshot(snapshot, a)) -
      strengthFromTeam(teamFromSnapshot(snapshot, b)),
  );
  const keep = Math.max(1, Math.floor(sorted.length / 2));
  return new Set(sorted.slice(0, keep));
}

function titleRaceSpoilers(
  snapshot: LeagueSnapshot,
  focusTeamId: TeamId,
): Set<TeamId> {
  return new Set(
    [...snapshot.teams]
      .filter((t) => t.id !== focusTeamId)
      .sort(
        (a, b) =>
          strengthFromTeam(b) - strengthFromTeam(a) || b.points - a.points,
      )
      .slice(0, 3)
      .map((t) => t.id),
  );
}

export function buildPreset(
  id: Exclude<PresetId, "custom">,
  snapshot: LeagueSnapshot,
  focusTeamId: TeamId,
): OutcomeMap {
  if (id === "optimistic") {
    return setFocusResults(snapshot, focusTeamId, favoritesWin(snapshot), "all");
  }
  if (id === "realistic") {
    return setFocusResults(
      snapshot,
      focusTeamId,
      favoritesWin(snapshot),
      realisticOpponents(snapshot, focusTeamId),
    );
  }
  if (id === "pessimistic") {
    return setFocusResults(
      snapshot,
      focusTeamId,
      favoritesWin(snapshot),
      "weakest-only",
    );
  }

  const spoilers = titleRaceSpoilers(snapshot, focusTeamId);
  const outcomes = emptyOutcomes(snapshot);
  for (const f of snapshot.remaining) {
    const involvesFocus =
      f.homeId === focusTeamId || f.awayId === focusTeamId;
    if (involvesFocus) {
      outcomes[f.id] = f.homeId === focusTeamId ? "home" : "away";
      continue;
    }

    // Top rivals drop points against non-spoilers.
    if (spoilers.has(f.homeId) && !spoilers.has(f.awayId)) {
      outcomes[f.id] = "away";
      continue;
    }
    if (spoilers.has(f.awayId) && !spoilers.has(f.homeId)) {
      outcomes[f.id] = "home";
      continue;
    }

    const pHome = winProbability(snapshot, f.homeId, f.awayId);
    outcomes[f.id] = pHome >= 0.5 ? "home" : "away";
  }
  return outcomes;
}

export function outcomesComplete(
  outcomes: OutcomeMap,
  snapshot: LeagueSnapshot,
): boolean {
  return snapshot.remaining.every(
    (f) => outcomes[f.id] === "home" || outcomes[f.id] === "away",
  );
}

export function countFocusWins(
  outcomes: OutcomeMap,
  snapshot: LeagueSnapshot,
  focusTeamId: TeamId,
): number {
  let wins = 0;
  for (const f of snapshot.remaining) {
    if (f.homeId !== focusTeamId && f.awayId !== focusTeamId) continue;
    const o = outcomes[f.id];
    if (o === "unset") continue;
    const focusWon =
      (f.homeId === focusTeamId && o === "home") ||
      (f.awayId === focusTeamId && o === "away");
    if (focusWon) wins += 1;
  }
  return wins;
}

/** @deprecated use countFocusWins */
export function countTornadoWins(
  outcomes: OutcomeMap,
  snapshot: LeagueSnapshot = bundledSnapshot("u13m"),
): number {
  return countFocusWins(outcomes, snapshot, "tornado");
}

export type { Fixture };
