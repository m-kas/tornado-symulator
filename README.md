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

## Odświeżanie wyników

### W przeglądarce
Przycisk **Odśwież wyniki** pobiera aktualny terminarz U-13 M ze strony związku
(przez publiczny reader `r.jina.ai`, bo `podkarpackikosz.com.pl` nie udostępnia CORS).

### Codziennie w GitHub Actions
Workflow `.github/workflows/refresh-snapshot.yml` raz dziennie (oraz ręcznie: Actions → Refresh league snapshot → Run workflow):
1. pobiera terminarz,
2. zapisuje `src/data/league-snapshot.json`,
3. commit + push na `main` (tylko gdy coś się zmieniło),
4. deploy Pages odpala się automatycznie po pushu.

Lokalnie:
```bash
npm run refresh:snapshot
```
