import type { Fixture, PlayedMatch, TeamId } from "./league-data";
import {
  buildTeamsFromPlayed,
  formatTodayPl,
  type LeagueSnapshot,
} from "./league-state";

const LEAGUE_ID = 207;
const SEASON_ID = 29;
const SCHEDULE_URL = `https://podkarpackikosz.com.pl/centrum-meczow/liga?leagueId=${LEAGUE_ID}&tab=schedule&seasonId=${SEASON_ID}`;

/** Browser-readable proxy — official site blocks cross-origin fetches. */
const READER = "https://r.jina.ai/";

const NAME_TO_ID: Array<{ id: TeamId; patterns: RegExp[] }> = [
  {
    id: "tornado",
    patterns: [/^TORNADO\s+Rzesz[oó]w$/i, /^Tornado$/i],
  },
  {
    id: "sokol",
    patterns: [
      /^PGE\s+Akademia\s+Koszyk[oó]wki\s+Sok[oó][łl]\s+[ŁL]a[nń]cut$/i,
      /^Sok[oó][łl]\s+[ŁL]a[nń]cut$/i,
      /^Sok[oó][łl]$/i,
    ],
  },
  {
    id: "krosno",
    patterns: [
      /^Akademia\s+Koszyk[oó]wki\s+Junior\s+Basket\s+MOSiR\s+Krosno$/i,
      /^Junior\s+Basket\s+MOSiR\s+Krosno$/i,
      /^Krosno$/i,
    ],
  },
  {
    id: "siarka",
    patterns: [/^MKKS\s+Siarka\s+Tarnobrzeg$/i, /^Siarka$/i],
  },
  {
    id: "stal",
    patterns: [/^ZKS\s+Stal\s+Stalowa\s+Wola$/i, /^Stal\s+SW$/i, /^Stal$/i],
  },
  {
    id: "basket",
    patterns: [/^UKS\s+BASKET\s+15\s+Przemy[sś]l$/i, /^Basket\s+15$/i],
  },
  {
    id: "wilki",
    patterns: [/^Wilki\s+Rzesz[oó]w$/i, /^Wilki$/i],
  },
  {
    id: "dziki",
    patterns: [/^DZIKI\s+MIELEC$/i, /^Dziki$/i],
  },
];

function resolveTeam(name: string): TeamId | null {
  const cleaned = name.replace(/\s+/g, " ").trim();
  for (const entry of NAME_TO_ID) {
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
function parseScheduleMarkdown(md: string): ParsedGame[] {
  const games: ParsedGame[] = [];
  let round = 0;

  const roundRe = /^###\s+Kolejka\s+([IVXLC]+|\d+)/i;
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
    // Remove outer link wrapper and images before splitting scores
    const withoutImages = line.replace(/!\[[^\]]*\]\([^)]*\)/g, "");
    // [DATE**TIME**Home**score**Away**score**](url)  OR without scores as –
    const inner = withoutImages.replace(/^\[/, "").replace(/\]\([^)]*\)\s*$/, "");
    // Drop leading DATE**TIME**
    const body = inner.replace(/^\d{2}\.\d{2}\.\d{4}\*\*\d{1,2}\.\d{2}\*\*/, "");

    const parts = body
      .split(/\*\*/)
      .map((p) => p.trim())
      .filter(Boolean);
    // Expected: HomeName, homeScore, AwayName, awayScore
    if (parts.length < 4) continue;

    const homeName = parts[0];
    const homeScoreRaw = parts[1];
    const awayName = parts[2];
    const awayScoreRaw = parts[3];

    const homeId = resolveTeam(homeName);
    const awayId = resolveTeam(awayName);
    if (!homeId || !awayId) continue;

    const homeScore = parseScore(homeScoreRaw);
    const awayScore = parseScore(awayScoreRaw);

    games.push({
      round,
      date,
      homeId,
      awayId,
      homeScore,
      awayScore,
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

export async function fetchLiveLeagueSnapshot(): Promise<LeagueSnapshot> {
  const md = await fetchMarkdown(SCHEDULE_URL);
  const games = parseScheduleMarkdown(md);

  if (games.length < 20) {
    throw new Error(
      `Parser znalazł za mało meczów (${games.length}). Spróbuj ponownie za chwilę.`,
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

  // Keep chronological order for remaining
  remaining.sort((a, b) => {
    const [ad, am, ay] = a.date.split(".").map(Number);
    const [bd, bm, by] = b.date.split(".").map(Number);
    return (
      new Date(ay, am - 1, ad).getTime() - new Date(by, bm - 1, bd).getTime() ||
      a.round - b.round
    );
  });

  const teams = buildTeamsFromPlayed(played);

  return {
    asOf: formatTodayPl(),
    source: "live",
    teams,
    remaining,
    played,
  };
}
