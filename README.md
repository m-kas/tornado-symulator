# Tornado Rzeszów — symulacja U-13 M

Interaktywny **statyczny** symulator końcowego miejsca **TORNADO Rzeszów** w lidze **U-13 M** (Podkarpacki Związek Koszykówki, sezon 2026/2027).

Cała logika (tabela i scenariusze) działa w przeglądarce — po zbudowaniu nie potrzeba serwera Node.

## Co robi aplikacja

- pokazuje aktualną tabelę (snapshot ze strony związku)
- listuje pozostałe mecze Tornado i reszty ligi
- pozwala ustawić scenariusze „co jeśli” i zobaczyć tabelę końcową

Punktacja: zwycięstwo = 2 pkt, porażka = 1 pkt. Remisy punktowe: bezpośrednie starcia, potem bilans koszy.

Źródło danych: [podkarpackikosz.com.pl — U-13 M](https://podkarpackikosz.com.pl/centrum-meczow/liga?leagueId=207&tab=tables&seasonId=29&section=meskie)

## Uruchomienie lokalne (dev)

```bash
npm install
npm run dev -- -H 127.0.0.1 -p 4317
```

## Build statyczny

```bash
npm run build          # katalog out/ (bez basePath — podgląd lokalny)
npm run preview        # serwuje out/ na porcie 4317
```

Pod GitHub Pages (ścieżka `/nazwa-repo`):

```bash
BASE_PATH=/nazwa-repo npm run build:pages
```

## Deploy na GitHub Pages

Repo: [m-kas/tornado-symulator](https://github.com/m-kas/tornado-symulator)

1. Wypchnij kod na `main` (już skonfigurowane pod `/tornado-symulator`).
2. W repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Workflow `.github/workflows/deploy-github-pages.yml` buduje stronę przy każdym pushu na `main`.
4. Adres po deployu:
   `https://m-kas.github.io/tornado-symulator/`

## Odświeżanie wyników w przeglądarce

W aplikacji jest przycisk **Odśwież wyniki** — pobiera aktualny terminarz U-13 M ze strony związku
(przez publiczny reader `r.jina.ai`, bo `podkarpackikosz.com.pl` nie udostępnia CORS).
Tabela, pozostałe mecze i scenariusze przeliczają się od razu.

Awaryjnie (gdy reader nie działa) zostaje wbudowany snapshot z `src/lib/league-data.ts`.
