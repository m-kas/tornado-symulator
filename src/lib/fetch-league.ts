import {
  getLeague,
  type Fixture,
  type LeagueDef,
  type LeagueKey,
  type PlayedMatch,
  type TeamId,
} from "./league-data";
import {
  buildTeamsFromPlayed,
  formatTodayPl,
  type LeagueSnapshot,
} from "./league-state";

/** Browser-readable proxy — official site blocks cross-origin fetches. */
const READER = "https://r.jina.ai/";

function scheduleUrl(league: LeagueDef): string {
  return `https://podkarpackikosz.com.pl/centrum-meczow/liga?leagueId=${league.leagueId}&tab=schedule&seasonId=${league.seasonId}`;
}

function resolveTeam(league: LeagueDef, name: string): TeamId | null {
  const cleaned = name.replace(/\s+/g, " ").trim();
  for (const entry of league.teams) {
    if (entry.patterns.some((p) => p.test(cleaned))) return entry.id;
  }
  return null;
}

interface ParsedGame {
  round: number;
  date: string;
  homeId: TeamId;
  awayId: TeamId;
  homeScore: number | null;
  awayScore: number | null;
}

/**
 * Markdown lines look like:
 * [26.09.2026**10.00**![...](...)ZKS Stal...**100**![...](...)TORNADO...**72**](url)
 * or unfinished: **–** / **—**
 */
function parseScheduleMarkdown(md: string, league: LeagueDef): ParsedGame[] {
  const games: ParsedGame[] = [];
  let round = 0;

  // U-13 uses "Kolejka", U-12 also uses early "Turniej" blocks.
  const roundRe = /^###\s+(?:Kolejka|Turniej)\s+([IVXLC]+|\d+)/i;
  const dateRe = /^\[(\d{2}\.\d{2}\.\d{4})\*\*\d{1,2}\.\d{2}\*\*/;

  for (const rawLine of md.split("\n")) {
    const line = rawLine.trim();
    const roundMatch = line.match(roundRe);
    if (roundMatch) {
      round = romanOrNumber(roundMatch[1]);
      continue;
    }

    if (round === 0 || !line.startsWith("[")) continue;
    const dateMatch = line.match(dateRe);
    if (!dateMatch) continue;

    const date = dateMatch[1];
    const withoutImages = line.replace(/!\[[^\]]*\]\([^)]*\)/g, "");
    const inner = withoutImages.replace(/^\[/, "").replace(/\]\([^)]*\)\s*$/, "");
    const body = inner.replace(/^\d{2}\.\d{2}\.\d{4}\*\*\d{1,2}\.\d{2}\*\*/, "");

    const parts = body
      .split(/\*\*/)
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length < 4) continue;

    const homeName = parts[0];
    const homeScoreRaw = parts[1];
    const awayName = parts[2];
    const awayScoreRaw = parts[3];

    const homeId = resolveTeam(league, homeName);
    const awayId = resolveTeam(league, awayName);
    if (!homeId || !awayId) continue;

    games.push({
      round,
      date,
      homeId,
      awayId,
      homeScore: parseScore(homeScoreRaw),
      awayScore: parseScore(awayScoreRaw),
    });
  }

  return games;
}

function parseScore(raw: string): number | null {
  const t = raw.replace(/[–—−-]/g, "-").trim();
  if (t === "-" || t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

function romanOrNumber(value: string): number {
  if (/^\d+$/.test(value)) return Number(value);
  const map: Record<string, number> = {
    I: 1,
    II: 2,
    III: 3,
    IV: 4,
    V: 5,
    VI: 6,
    VII: 7,
    VIII: 8,
    IX: 9,
    X: 10,
    XI: 11,
    XII: 12,
    XIII: 13,
    XIV: 14,
    XV: 15,
    XVI: 16,
    XVII: 17,
    XVIII: 18,
    XIX: 19,
    XX: 20,
  };
  return map[value.toUpperCase()] ?? 0;
}

function fixtureId(round: number, homeId: TeamId, awayId: TeamId): string {
  return `r${round}-${homeId}-${awayId}`;
}

async function fetchMarkdown(url: string): Promise<string> {
  const res = await fetch(`${READER}${url}`, {
    headers: { Accept: "text/plain" },
  });
  if (!res.ok) {
    throw new Error(`Nie udało się pobrać terminarza (HTTP ${res.status}).`);
  }
  return res.text();
}

export async function fetchLiveLeagueSnapshot(
  leagueKey: LeagueKey,
): Promise<LeagueSnapshot> {
  const league = getLeague(leagueKey);
  const md = await fetchMarkdown(scheduleUrl(league));
  const games = parseScheduleMarkdown(md, league);

  const minGames = Math.max(10, Math.floor(league.teams.length * 1.5));
  if (games.length < minGames) {
    throw new Error(
      `Parser znalazł za mało meczów w ${league.leagueName} (${games.length}). Spróbuj ponownie za chwilę.`,
    );
  }

  const played: PlayedMatch[] = [];
  const remaining: Fixture[] = [];

  for (const g of games) {
    if (g.homeScore != null && g.awayScore != null) {
      played.push({
        homeId: g.homeId,
        awayId: g.awayId,
        homeScore: g.homeScore,
        awayScore: g.awayScore,
      });
    } else {
      remaining.push({
        id: fixtureId(g.round, g.homeId, g.awayId),
        round: g.round,
        date: g.date,
        homeId: g.homeId,
        awayId: g.awayId,
      });
    }
  }

  remaining.sort((a, b) => {
    const [ad, am, ay] = a.date.split(".").map(Number);
    const [bd, bm, by] = b.date.split(".").map(Number);
    return (
      new Date(ay, am - 1, ad).getTime() - new Date(by, bm - 1, bd).getTime() ||
      a.round - b.round
    );
  });

  return {
    asOf: formatTodayPl(),
    updatedAt: new Date().toISOString(),
    source: "live",
    leagueKey,
    teams: buildTeamsFromPlayed(played, league),
    remaining,
    played,
  };
}

export async function fetchAllLeagueSnapshots(): Promise<
  Record<LeagueKey, LeagueSnapshot>
> {
  const [u13m, u12m] = await Promise.all([
    fetchLiveLeagueSnapshot("u13m"),
    fetchLiveLeagueSnapshot("u12m"),
  ]);
  return { u13m, u12m };
}
