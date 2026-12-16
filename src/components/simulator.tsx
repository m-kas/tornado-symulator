"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  FOCUS_TEAM,
  GAMES_PER_TEAM,
  LEAGUE_NAME,
  SEASON_NAME,
  type MatchOutcome,
  type TeamStanding,
} from "@/lib/league-data";
import { fetchLiveLeagueSnapshot } from "@/lib/fetch-league";
import {
  bundledSnapshot,
  gamesLeftLabel,
  teamFromSnapshot,
  tornadoRemaining,
  type LeagueSnapshot,
} from "@/lib/league-state";
import {
  PRESET_META,
  applyScenario,
  buildPreset,
  countTornadoWins,
  emptyOutcomes,
  outcomesComplete,
  type OutcomeMap,
  type PresetId,
} from "@/lib/simulation";

function placeLabel(place: number): string {
  return `${place}. miejsce`;
}

function placeTone(place: number): string {
  if (place === 1) return "bg-amber-400 text-stone-900";
  if (place === 2) return "bg-slate-300 text-stone-900";
  if (place === 3) return "bg-orange-300 text-stone-900";
  if (place <= 4) return "bg-emerald-700 text-white";
  return "bg-stone-600 text-white";
}

function OutcomeToggle({
  value,
  homeName,
  awayName,
  onChange,
  highlight,
}: {
  value: MatchOutcome;
  homeName: string;
  awayName: string;
  onChange: (v: MatchOutcome) => void;
  highlight?: boolean;
}) {
  const active =
    "bg-emerald-800 text-white hover:bg-emerald-700 min-w-0 flex-1 truncate sm:flex-none";
  const idle = "min-w-0 flex-1 truncate sm:flex-none";

  return (
    <div
      className={`grid w-full grid-cols-[1fr_auto_1fr] items-center gap-1.5 sm:flex sm:w-auto sm:flex-wrap sm:gap-2 ${
        highlight ? "rounded-md bg-emerald-50/80 p-2 ring-1 ring-emerald-700/20" : ""
      }`}
    >
      <Button
        type="button"
        size="sm"
        variant={value === "home" ? "default" : "outline"}
        className={value === "home" ? active : idle}
        onClick={() => onChange(value === "home" ? "unset" : "home")}
      >
        {homeName}
      </Button>
      <span className="shrink-0 text-center text-[10px] font-medium uppercase tracking-wide text-stone-500 sm:text-xs sm:normal-case sm:tracking-normal">
        wygrywa
      </span>
      <Button
        type="button"
        size="sm"
        variant={value === "away" ? "default" : "outline"}
        className={value === "away" ? active : idle}
        onClick={() => onChange(value === "away" ? "unset" : "away")}
      >
        {awayName}
      </Button>
    </div>
  );
}

function StandingsTable({
  standings,
  title,
}: {
  standings: Array<TeamStanding & { place?: number; diff?: number }>;
  title: string;
}) {
  const rows = standings.map((t, i) => {
    const place = t.place ?? i + 1;
    const diff = t.diff ?? t.scored - t.conceded;
    return { ...t, place, diff };
  });

  return (
    <div>
      <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between sm:gap-3">
        <h3 className="font-display text-xl tracking-tight text-stone-900">
          {title}
        </h3>
        <p className="text-xs text-stone-500">zwycięstwo = 2 pkt, porażka = 1 pkt</p>
      </div>

      {/* Mobile: stacked rows without horizontal scroll */}
      <ul className="space-y-2 sm:hidden">
        {rows.map((t) => {
          const isTornado = t.id === FOCUS_TEAM;
          return (
            <li
              key={t.id}
              className={`rounded-lg px-3 py-2.5 ${
                isTornado
                  ? "bg-emerald-100/80 font-semibold text-emerald-950 ring-1 ring-emerald-700/20"
                  : "bg-stone-50/90 text-stone-800"
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/80 text-sm tabular-nums ring-1 ring-stone-200/80">
                  {t.place}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm leading-tight">{t.shortName}</p>
                  <p className="mt-0.5 text-[11px] font-normal tabular-nums text-stone-500">
                    {t.wins}–{t.losses} · {t.played} mecz. ·{" "}
                    {t.diff > 0 ? `+${t.diff}` : t.diff}
                  </p>
                </div>
                <span className="shrink-0 text-base tabular-nums">{t.points}</span>
              </div>
            </li>
          );
        })}
      </ul>

      {/* Desktop / tablet: classic table */}
      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-stone-300 text-left text-xs uppercase tracking-wide text-stone-500">
              <th className="py-2 pr-2">M</th>
              <th className="py-2 pr-2">Drużyna</th>
              <th className="py-2 px-1 text-right">Pkt</th>
              <th className="py-2 px-1 text-right">Mecze</th>
              <th className="py-2 px-1 text-right">Z–P</th>
              <th className="py-2 px-1 text-right">+/−</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((t) => {
              const isTornado = t.id === FOCUS_TEAM;
              return (
                <tr
                  key={t.id}
                  className={`border-b border-stone-200/80 ${
                    isTornado
                      ? "bg-emerald-100/70 font-semibold text-emerald-950"
                      : "text-stone-800"
                  }`}
                >
                  <td className="py-2.5 pr-2 tabular-nums">{t.place}</td>
                  <td className="max-w-[14rem] truncate py-2.5 pr-2 lg:max-w-none">
                    <span className="lg:hidden">{t.shortName}</span>
                    <span className="hidden lg:inline">{t.name}</span>
                  </td>
                  <td className="py-2.5 px-1 text-right tabular-nums">{t.points}</td>
                  <td className="py-2.5 px-1 text-right tabular-nums">{t.played}</td>
                  <td className="py-2.5 px-1 text-right tabular-nums">
                    {t.wins}–{t.losses}
                  </td>
                  <td className="py-2.5 px-1 text-right tabular-nums">
                    {t.diff > 0 ? `+${t.diff}` : t.diff}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function Simulator() {
  const [snapshot, setSnapshot] = useState<LeagueSnapshot>(() => bundledSnapshot());
  const [presetId, setPresetId] = useState<PresetId>("realistic");
  const [outcomes, setOutcomes] = useState<OutcomeMap>(() =>
    buildPreset("realistic", bundledSnapshot()),
  );
  const [showAllFixtures, setShowAllFixtures] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [refreshNote, setRefreshNote] = useState<string | null>(null);

  const tornado = snapshot.teams.find((t) => t.id === FOCUS_TEAM)!;
  const tornadoLeft = tornadoRemaining(snapshot);
  const leftCount = gamesLeftLabel(snapshot);

  function applySnapshot(next: LeagueSnapshot, preset: Exclude<PresetId, "custom"> = "realistic") {
    setSnapshot(next);
    setPresetId(preset);
    setOutcomes(buildPreset(preset, next));
  }

  const scenario = useMemo(() => {
    if (!outcomesComplete(outcomes, snapshot)) return null;
    try {
      return applyScenario(outcomes, snapshot);
    } catch {
      return null;
    }
  }, [outcomes, snapshot]);

  const tornadoWinsLeft = countTornadoWins(outcomes, snapshot);

  function loadPreset(id: Exclude<PresetId, "custom">) {
    setPresetId(id);
    setOutcomes(buildPreset(id, snapshot));
  }

  function setOutcome(fixtureId: string, value: MatchOutcome) {
    setPresetId("custom");
    setOutcomes((prev) => ({ ...prev, [fixtureId]: value }));
  }

  async function handleRefresh() {
    setRefreshing(true);
    setRefreshError(null);
    setRefreshNote(null);
    try {
      const live = await fetchLiveLeagueSnapshot();
      const playedDelta = live.played.length - snapshot.played.length;
      applySnapshot(live, "realistic");
      setRefreshNote(
        playedDelta > 0
          ? `Pobrano aktualne wyniki (+${playedDelta} nowych meczów). Rozegrane: ${live.played.length}, pozostałe: ${live.remaining.length}.`
          : playedDelta < 0
            ? `Zaktualizowano dane (parser znalazł ${live.played.length} rozegranych / ${live.remaining.length} pozostałych).`
            : `Odświeżono — bez nowych wyników. Rozegrane: ${live.played.length}, pozostałe: ${live.remaining.length}.`,
      );
    } catch (err) {
      setRefreshError(
        err instanceof Error
          ? err.message
          : "Nie udało się pobrać wyników. Spróbuj ponownie.",
      );
    } finally {
      setRefreshing(false);
    }
  }

  const fixturesToShow = showAllFixtures ? snapshot.remaining : tornadoLeft;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-3 pb-16 pt-4 sm:gap-10 sm:px-6 sm:pt-6 lg:px-8">
      <header className="relative overflow-hidden rounded-2xl border border-emerald-900/15 bg-[linear-gradient(145deg,#0b3d2e_0%,#145c43_42%,#1f7a52_70%,#c45c26_140%)] px-4 py-8 text-emerald-50 shadow-lg sm:px-10 sm:py-12">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.18]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, #fff 0.8px, transparent 1px), radial-gradient(circle at 80% 60%, #fff 0.8px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />
        <p className="relative text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-100/80 sm:text-xs sm:tracking-[0.22em]">
          {LEAGUE_NAME} · {SEASON_NAME}
          <span className="hidden sm:inline"> · Podkarpacki Związek Koszykówki</span>
        </p>
        <h1 className="font-display relative mt-3 max-w-3xl text-[2.35rem] leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">
          TORNADO Rzeszów
        </h1>
        <p className="relative mt-3 max-w-2xl text-sm text-emerald-50/90 sm:mt-4 sm:text-lg">
          Symulacja końcowego miejsca w tabeli na podstawie aktualnej klasyfikacji
          i pozostałych meczów rundy zasadniczej.
        </p>
        <div className="relative mt-5 flex flex-wrap items-center gap-2 sm:mt-6">
          <Badge className="max-w-full truncate bg-white/15 text-white hover:bg-white/20">
            Stan na {snapshot.asOf}
            {snapshot.source === "live" ? " · na żywo" : " · snapshot"}
          </Badge>
          <Badge className="bg-white/15 text-white hover:bg-white/20">
            {tornado.points} pkt · {tornado.wins}–{tornado.losses}
          </Badge>
          <Badge className="bg-orange-400 text-stone-900 hover:bg-orange-400">
            {leftCount} mecze do końca
          </Badge>
          <Button
            type="button"
            size="sm"
            disabled={refreshing}
            className="w-full bg-white text-emerald-900 hover:bg-emerald-50 sm:w-auto"
            onClick={() => void handleRefresh()}
          >
            {refreshing ? "Pobieranie…" : "Odśwież wyniki"}
          </Button>
        </div>
        {refreshNote && (
          <p className="relative mt-3 text-sm break-words text-emerald-50/95">
            {refreshNote}
          </p>
        )}
        {refreshError && (
          <p className="relative mt-3 text-sm break-words text-orange-100">
            {refreshError}
          </p>
        )}
      </header>

      <section className="grid gap-4 sm:gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-xl border border-stone-200 bg-white/80 p-4 shadow-sm backdrop-blur sm:p-6">
          <StandingsTable standings={snapshot.teams} title="Aktualna tabela" />
        </div>

        <div className="rounded-xl border border-stone-200 bg-white/80 p-4 shadow-sm backdrop-blur sm:p-6">
          <h3 className="font-display text-xl tracking-tight text-stone-900">
            Co zostało Tornado
          </h3>
          <p className="mt-1 text-sm text-stone-600">
            Do limitu {GAMES_PER_TEAM} meczów brakuje {leftCount} spotkań.
            Obecnie {tornado.points} pkt.
          </p>
          <ul className="mt-5 space-y-3">
            {tornadoLeft.map((f) => {
              const home = teamFromSnapshot(snapshot, f.homeId);
              const away = teamFromSnapshot(snapshot, f.awayId);
              const isHome = f.homeId === FOCUS_TEAM;
              const opponent = isHome ? away : home;
              return (
                <li
                  key={f.id}
                  className="border-b border-stone-100 pb-3 last:border-0"
                >
                  <p className="font-medium text-stone-900">
                    {isHome ? "Dom" : "Wyjazd"} vs {opponent.shortName}
                  </p>
                  <p className="text-xs text-stone-500">
                    {f.date} · kolejka {f.round}
                  </p>
                </li>
              );
            })}
            {tornadoLeft.length === 0 && (
              <li className="text-sm text-stone-600">Brak pozostałych meczów.</li>
            )}
          </ul>
        </div>
      </section>

      <section className="rounded-xl border border-stone-200 bg-white/90 p-4 shadow-sm sm:p-6">
        <h2 className="font-display text-2xl tracking-tight text-stone-900">
          Scenariusze „co jeśli”
        </h2>
        <p className="mt-1 max-w-3xl text-sm text-stone-600">
          Wybierz gotowy scenariusz albo ustaw wynik każdego meczu. Tabela
          końcowa przelicza się od razu.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          {PRESET_META.map((p) => (
            <Button
              key={p.id}
              type="button"
              size="sm"
              variant={presetId === p.id ? "default" : "outline"}
              className={
                presetId === p.id
                  ? "bg-emerald-800 text-white hover:bg-emerald-700"
                  : undefined
              }
              onClick={() => loadPreset(p.id)}
            >
              {p.name}
            </Button>
          ))}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="col-span-2 sm:col-span-1"
            onClick={() => {
              setPresetId("custom");
              setOutcomes(emptyOutcomes(snapshot));
            }}
          >
            Wyczyść
          </Button>
        </div>

        <p className="mt-3 text-sm text-stone-600">
          {PRESET_META.find((p) => p.id === presetId)?.description ??
            "Własne ustawienie wyników."}{" "}
          Wygrane Tornado w pozostałych meczach:{" "}
          <strong>
            {tornadoWinsLeft}/{tornadoLeft.length}
          </strong>
          .
        </p>

        <div className="mt-6 space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-stone-500">
              {showAllFixtures
                ? "Wszystkie pozostałe mecze"
                : "Mecze Tornado"}
            </h3>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="w-full sm:w-auto"
              onClick={() => setShowAllFixtures((v) => !v)}
            >
              {showAllFixtures
                ? "Pokaż tylko Tornado"
                : `Pokaż wszystkie ${snapshot.remaining.length}`}
            </Button>
          </div>

          {fixturesToShow.map((f) => {
            const home = teamFromSnapshot(snapshot, f.homeId);
            const away = teamFromSnapshot(snapshot, f.awayId);
            return (
              <div
                key={f.id}
                className="flex flex-col gap-2.5 border-b border-stone-100 pb-4 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-stone-900">
                    {home.shortName} – {away.shortName}
                  </p>
                  <p className="text-xs text-stone-500">
                    {f.date} · kolejka {f.round}
                  </p>
                </div>
                <div className="w-full sm:w-auto sm:max-w-md sm:shrink-0">
                  <OutcomeToggle
                    value={outcomes[f.id] ?? "unset"}
                    homeName={home.shortName}
                    awayName={away.shortName}
                    highlight={
                      f.homeId === FOCUS_TEAM || f.awayId === FOCUS_TEAM
                    }
                    onChange={(v) => setOutcome(f.id, v)}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-xl border border-emerald-900/15 bg-[linear-gradient(180deg,#f7faf8_0%,#ffffff_40%)] p-4 shadow-sm sm:p-6">
        {!scenario ? (
          <p className="text-sm text-stone-600">
            Uzupełnij wyniki wszystkich pozostałych meczów, żeby zobaczyć tabelę
            końcową.
          </p>
        ) : (
          <>
            <div className="mb-6 flex items-start justify-between gap-3 sm:items-center">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-800">
                  Wynik scenariusza
                </p>
                <p className="font-display mt-1 text-2xl tracking-tight text-stone-900 sm:text-3xl">
                  Tornado kończy na{" "}
                  <span className="text-emerald-800">
                    {placeLabel(scenario.tornadoPlace)}
                  </span>
                </p>
                <p className="mt-1 text-sm text-stone-600">
                  Bilans sezonu: {scenario.tornadoPoints} pkt ·{" "}
                  {scenario.tornadoWins}–{scenario.tornadoLosses}
                </p>
              </div>
              <span
                className={`inline-flex h-12 min-w-12 shrink-0 items-center justify-center rounded-full px-3 text-xl font-bold sm:h-14 sm:min-w-14 sm:px-4 sm:text-2xl ${placeTone(scenario.tornadoPlace)}`}
              >
                {scenario.tornadoPlace}
              </span>
            </div>
            <StandingsTable
              standings={scenario.standings}
              title="Tabela na koniec sezonu"
            />
          </>
        )}
      </section>

      <section className="rounded-xl border border-stone-200 bg-stone-50/80 p-4 sm:p-6">
        <h2 className="font-display text-xl tracking-tight text-stone-900">
          Odświeżanie wyników
        </h2>
        <ul className="mt-4 space-y-3 text-sm leading-relaxed text-stone-700">
          <li>
            Przycisk <strong>Odśwież wyniki</strong> pobiera aktualny terminarz
            na żywo (przez publiczny reader — strona związku nie udostępnia
            CORS).
          </li>
          <li>
            Dodatkowo GitHub Actions raz dziennie zapisuje snapshot do repo
            (`src/data/league-snapshot.json`) i odświeża stronę Pages.
          </li>
          <li>
            Źródło:{" "}
            <a
              className="font-medium text-emerald-800 underline-offset-2 hover:underline"
              href="https://podkarpackikosz.com.pl/centrum-meczow/liga?leagueId=207&tab=schedule&seasonId=29&section=meskie"
              target="_blank"
              rel="noreferrer"
            >
              podkarpackikosz.com.pl
            </a>
            .
          </li>
        </ul>
      </section>
    </div>
  );
}
