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
  return (
    <div
      className={`flex flex-wrap items-center gap-2 ${highlight ? "rounded-md bg-emerald-50/80 p-2 ring-1 ring-emerald-700/20" : ""}`}
    >
      <Button
        type="button"
        size="sm"
        variant={value === "home" ? "default" : "outline"}
        className={
          value === "home"
            ? "bg-emerald-800 text-white hover:bg-emerald-700"
            : undefined
        }
        onClick={() => onChange(value === "home" ? "unset" : "home")}
      >
        {homeName}
      </Button>
      <span className="text-xs font-medium text-stone-500">wygrywa</span>
      <Button
        type="button"
        size="sm"
        variant={value === "away" ? "default" : "outline"}
        className={
          value === "away"
            ? "bg-emerald-800 text-white hover:bg-emerald-700"
            : undefined
        }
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
    <div className="overflow-x-auto">
      <div className="mb-3 flex items-end justify-between gap-3">
        <h3 className="font-display text-xl tracking-tight text-stone-900">
          {title}
        </h3>
        <p className="text-xs text-stone-500">zwycięstwo = 2 pkt, porażka = 1 pkt</p>
      </div>
      <table className="w-full min-w-[640px] border-collapse text-sm">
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
                <td className="py-2.5 pr-2">
                  <span className="md:hidden">{t.shortName}</span>
                  <span className="hidden md:inline">{t.name}</span>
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
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <header className="relative overflow-hidden rounded-2xl border border-emerald-900/15 bg-[linear-gradient(145deg,#0b3d2e_0%,#145c43_42%,#1f7a52_70%,#c45c26_140%)] px-6 py-10 text-emerald-50 shadow-lg sm:px-10 sm:py-12">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.18]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, #fff 0.8px, transparent 1px), radial-gradient(circle at 80% 60%, #fff 0.8px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />
        <p className="relative text-xs font-semibold uppercase tracking-[0.22em] text-emerald-100/80">
          {LEAGUE_NAME} · {SEASON_NAME} · Podkarpacki Związek Koszykówki
        </p>
        <h1 className="font-display relative mt-3 max-w-3xl text-4xl leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">
          TORNADO Rzeszów
        </h1>
        <p className="relative mt-4 max-w-2xl text-base text-emerald-50/90 sm:text-lg">
          Symulacja końcowego miejsca w tabeli na podstawie aktualnej klasyfikacji
          i pozostałych meczów rundy zasadniczej.
        </p>
        <div className="relative mt-6 flex flex-wrap items-center gap-2">
          <Badge className="bg-white/15 text-white hover:bg-white/20">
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
            className="bg-white text-emerald-900 hover:bg-emerald-50"
            onClick={() => void handleRefresh()}
          >
            {refreshing ? "Pobieranie…" : "Odśwież wyniki"}
          </Button>
        </div>
        {refreshNote && (
          <p className="relative mt-3 text-sm text-emerald-50/95">{refreshNote}</p>
        )}
        {refreshError && (
          <p className="relative mt-3 text-sm text-orange-100">{refreshError}</p>
        )}
      </header>

      <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-xl border border-stone-200 bg-white/80 p-5 shadow-sm backdrop-blur sm:p-6">
          <StandingsTable standings={snapshot.teams} title="Aktualna tabela" />
        </div>

        <div className="rounded-xl border border-stone-200 bg-white/80 p-5 shadow-sm backdrop-blur sm:p-6">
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
                  className="flex items-start justify-between gap-3 border-b border-stone-100 pb-3 last:border-0"
                >
                  <div>
                    <p className="font-medium text-stone-900">
                      {isHome ? "Dom" : "Wyjazd"} vs {opponent.shortName}
                    </p>
                    <p className="text-xs text-stone-500">
                      {f.date} · kolejka {f.round} · {home.shortName} –{" "}
                      {away.shortName}
                    </p>
                  </div>
                </li>
              );
            })}
            {tornadoLeft.length === 0 && (
              <li className="text-sm text-stone-600">Brak pozostałych meczów.</li>
            )}
          </ul>
        </div>
      </section>

      <section className="rounded-xl border border-stone-200 bg-white/90 p-5 shadow-sm sm:p-6">
        <h2 className="font-display text-2xl tracking-tight text-stone-900">
          Scenariusze „co jeśli”
        </h2>
        <p className="mt-1 max-w-3xl text-sm text-stone-600">
          Wybierz gotowy scenariusz albo ustaw wynik każdego meczu. Tabela
          końcowa przelicza się od razu.
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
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
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-stone-500">
              {showAllFixtures
                ? "Wszystkie pozostałe mecze"
                : "Mecze Tornado"}
            </h3>
            <Button
              type="button"
              size="sm"
              variant="outline"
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
                className="flex flex-col gap-3 border-b border-stone-100 pb-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-sm font-medium text-stone-900">
                    {home.shortName} – {away.shortName}
                  </p>
                  <p className="text-xs text-stone-500">
                    {f.date} · kolejka {f.round}
                  </p>
                </div>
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
            );
          })}
        </div>
      </section>

      <section className="rounded-xl border border-emerald-900/15 bg-[linear-gradient(180deg,#f7faf8_0%,#ffffff_40%)] p-5 shadow-sm sm:p-6">
        {!scenario ? (
          <p className="text-sm text-stone-600">
            Uzupełnij wyniki wszystkich pozostałych meczów, żeby zobaczyć tabelę
            końcową.
          </p>
        ) : (
          <>
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-800">
                  Wynik scenariusza
                </p>
                <p className="font-display mt-1 text-3xl tracking-tight text-stone-900">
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
                className={`inline-flex h-14 min-w-14 items-center justify-center rounded-full px-4 text-2xl font-bold ${placeTone(scenario.tornadoPlace)}`}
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

      <section className="rounded-xl border border-stone-200 bg-stone-50/80 p-5 sm:p-6">
        <h2 className="font-display text-xl tracking-tight text-stone-900">
          Odświeżanie wyników
        </h2>
        <ul className="mt-4 space-y-3 text-sm leading-relaxed text-stone-700">
          <li>
            Przycisk <strong>Odśwież wyniki</strong> pobiera aktualny terminarz
            U-13 M ze strony związku (przez publiczny reader, bo strona nie
            udostępnia CORS).
          </li>
          <li>
            Po odświeżeniu przeliczana jest tabela, lista pozostałych meczów i
            scenariusze.
          </li>
          <li>
            Jeśli reader chwilowo nie działa, zostaje ostatni załadowany stan
            (lub wbudowany snapshot). Źródło:{" "}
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
