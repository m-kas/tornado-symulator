# Tornado Rzeszów — symulator ligowy

Interaktywny **statyczny** symulator końcowego miejsca drużyn **Tornado** w ligach
**U-13 M** i **U-12 M** (Podkarpacki Związek Koszykówki, sezon 2026/2027).

W nagłówku wybierasz drużynę:

- Tornado Rzeszów (U-13 M)
- Tornado Rzeszów (U-12 M)
- Tornado Rzeszów II (U-12 M)

Cała logika (tabela i scenariusze) działa w przeglądarce — po zbudowaniu nie potrzeba serwera Node.

## Co robi aplikacja

- pokazuje aktualną tabelę wybranej ligi (snapshot ze strony związku)
- listuje pozostałe mecze wybranej drużyny i reszty ligi
- pozwala ustawić scenariusze „co jeśli” i zobaczyć tabelę końcową

Punktacja: zwycięstwo = 2 pkt, porażka = 1 pkt. Remisy punktowe: bezpośrednie starcia, potem bilans koszy.

Źródła:

- [U-13 M](https://podkarpackikosz.com.pl/centrum-meczow/liga?leagueId=207&tab=tables&seasonId=29&section=meskie)
- [U-12 M](https://podkarpackikosz.com.pl/centrum-meczow/liga?leagueId=87&tab=tables&seasonId=29&section=meskie)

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
Przycisk **Odśwież wyniki** pobiera aktualne terminarze lig U-13 M i U-12 M.

### Automatycznie w GitHub Actions
Workflow `.github/workflows/refresh-snapshot.yml` uruchamia się **3× dziennie** (oraz ręcznie: Actions → Refresh league snapshot → Run workflow):

| UTC | Europa/Warsaw (zima) | Europa/Warsaw (lato) |
| --- | --- | --- |
| 09:00 | ~10:00 | ~11:00 |
| 14:00 | ~15:00 | ~16:00 |
| 20:00 | ~21:00 | ~22:00 |

1. pobiera terminarze obu lig,
2. zapisuje `src/data/u13m-snapshot.json` i `src/data/u12m-snapshot.json`,
3. commit + push na `main` (tylko gdy coś się zmieniło),
4. deploy Pages odpala się automatycznie po pushu.

W nagłówku widać datę i godzinę ostatniego snapshotu (`Stan na …`).

Lokalnie:
```bash
npm run refresh:snapshot
```
