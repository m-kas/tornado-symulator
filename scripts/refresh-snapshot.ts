/**
 * Fetches the live U-13 M schedule and writes src/data/league-snapshot.json.
 * Used by GitHub Actions (daily cron) and locally via `npm run refresh:snapshot`.
 */
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { fetchLiveLeagueSnapshot } from "../src/lib/fetch-league";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outPath = join(root, "src/data/league-snapshot.json");

function stableStringify(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}

async function main() {
  const live = await fetchLiveLeagueSnapshot();
  const payload = {
    asOf: live.asOf,
    updatedAt: new Date().toISOString(),
    leagueId: 207,
    seasonId: 29,
    teams: live.teams,
    remaining: live.remaining,
    played: live.played,
  };

  mkdirSync(dirname(outPath), { recursive: true });
  const next = stableStringify(payload);
  const prev = existsSync(outPath) ? readFileSync(outPath, "utf8") : "";

  if (prev === next) {
    console.log(`Snapshot unchanged (${live.played.length} played, ${live.remaining.length} remaining, asOf ${live.asOf}).`);
    return;
  }

  writeFileSync(outPath, next, "utf8");
  console.log(
    `Wrote ${outPath} — played=${live.played.length}, remaining=${live.remaining.length}, asOf=${live.asOf}`,
  );
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
