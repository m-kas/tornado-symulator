/**
 * Fetches live schedules for all leagues and writes snapshot JSON files.
 * Used by GitHub Actions (daily cron) and locally via `npm run refresh:snapshot`.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LEAGUE_LIST, type LeagueKey } from "../src/lib/league-data";
import { fetchLiveLeagueSnapshot } from "../src/lib/fetch-league";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = join(root, "src/data");

function stableStringify(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}

async function refreshOne(leagueKey: LeagueKey): Promise<boolean> {
  const league = LEAGUE_LIST.find((l) => l.key === leagueKey)!;
  const live = await fetchLiveLeagueSnapshot(leagueKey);
  const outPath = join(dataDir, league.snapshotFile);
  const payload = {
    asOf: live.asOf,
    updatedAt: new Date().toISOString(),
    leagueId: league.leagueId,
    seasonId: league.seasonId,
    teams: live.teams,
    remaining: live.remaining,
    played: live.played,
  };

  mkdirSync(dirname(outPath), { recursive: true });
  const next = stableStringify(payload);
  const prev = existsSync(outPath) ? readFileSync(outPath, "utf8") : "";

  if (prev === next) {
    console.log(
      `[${league.key}] unchanged — played=${live.played.length}, remaining=${live.remaining.length}, asOf=${live.asOf}`,
    );
    return false;
  }

  writeFileSync(outPath, next, "utf8");
  console.log(
    `[${league.key}] wrote ${league.snapshotFile} — played=${live.played.length}, remaining=${live.remaining.length}, asOf=${live.asOf}`,
  );
  return true;
}

async function main() {
  let anyChanged = false;
  for (const league of LEAGUE_LIST) {
    const changed = await refreshOne(league.key);
    anyChanged = anyChanged || changed;
  }

  // Keep legacy filename in sync with U-13 for older workflows/docs.
  const u13Path = join(dataDir, "u13m-snapshot.json");
  const legacyPath = join(dataDir, "league-snapshot.json");
  if (existsSync(u13Path)) {
    writeFileSync(legacyPath, readFileSync(u13Path));
  }

  if (!anyChanged) {
    console.log("All snapshots unchanged.");
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
