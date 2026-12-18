# Screenshot harness (local Firebase emulators)

Headless before/after screenshots of the **signed-in** app, with no production
access: the app is built against the local Firebase emulators, filled by
`seed.cjs`, and swept by `shots.cjs` (Playwright + Chromium).

| File | What it does |
| --- | --- |
| `accounts.json` | The seeded test accounts (login names + passwords, below). |
| `seed.cjs` | **Wipes** the emulators' Auth + Firestore, then seeds users, 3 compagnies, 25 dossiers (every status), planifications, chiffrages (with a structured devis), rappels, observations, history, option lists. |
| `shots.cjs` | Logs in through the real `/login` form for each role and captures every page at 1366×768, 1920×1080 and phone 390×844. |
| `compress.py` | Optional: shrinks a shot folder ~2× with a 256-colour palette (needs Pillow). |
| `gallery.py` + `gallery.html` | Optional: builds a browsable gallery (filters, full-size viewer, side by side when given two sets) into `harness/gallery/` (git-ignored). |
| `shots/baseline/` | Baseline captures of `main` @ b7763fa (2026-12-17), compressed. |

Nothing here touches the real Firebase project: the emulators run under the
offline project id `demo-sl-auto`, and `seed.cjs` refuses to run unless
`FIRESTORE_EMULATOR_HOST` points at localhost.

## Test accounts

Type the **nom** in « Nom complet » and the password; emails are never typed.

| Role key (file names) | Role | Nom | Mot de passe |
| --- | --- | --- | --- |
| `directeur` | Directeur (Admin rights) | Youssef El Amrani | `Harness-Dir-2026` |
| `gestionnaire` | Gestionnaire | Salma Bennani | `Harness-Ges-2026` |
| `chiffreur` | Chiffreur | Hamza Alaoui | `Harness-Chi-2026` |
| `terrain` | Agent de Terrain (Casablanca) | Omar Idrissi | `Harness-Ter-2026` |
| — | Gestionnaire | Karim Tazi | `Harness-Ges2-2026` |
| — | Chiffreur | Nadia Chraibi | `Harness-Chi2-2026` |
| — | Agent de Terrain (Rabat) | Mehdi Berrada | `Harness-Ter2-2026` |
| — | Agent de Terrain (Fès) | Rachid Fassi Fihri | `Harness-Ter3-2026` |

The Agent de Terrain can only sign in from a phone (app rule,
`lib/phone-device.ts`), so `terrain` is captured at 390 px only. To sign in
as an agent by hand, use Chrome DevTools' device mode (an Android phone).

## Prerequisites (once per machine)

- Node 20+ and Java 17+ (`java -version`; the Firestore emulator needs it).
- `npm install -g firebase-tools`
- From the repo root: `npm ci`, then the harness's own Playwright:

```bash
npm --prefix harness install
```

```bash
npx --prefix harness playwright install chromium
```

(On a bare Linux box add `--with-deps` to the last command.)

## Run it (4 terminals, or background jobs)

Use a free port (here **3200**); the emulators use 9099, 8080, 9199, 4000 and 4400.
Every command runs from the **repo root**.

### Linux / macOS (bash)

1. Emulators (keep running):

```bash
firebase emulators:start --only auth,firestore,storage --project demo-sl-auto
```

2. Seed (re-run before every sweep: it wipes and recreates everything):

```bash
node harness/seed.cjs
```

3. Build against the emulators, then start on port 3200 (keep running):

```bash
NEXT_PUBLIC_USE_FIREBASE_EMULATOR=true NEXT_PUBLIC_FIREBASE_PROJECT_ID=demo-sl-auto npx next build
```

```bash
NEXT_PUBLIC_USE_FIREBASE_EMULATOR=true FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 FIREBASE_STORAGE_EMULATOR_HOST=127.0.0.1:9199 GCLOUD_PROJECT=demo-sl-auto npx next start -p 3200
```

4. Shots:

```bash
node harness/shots.cjs http://localhost:3200 harness/shots/baseline
```

### Windows (PowerShell)

1. Emulators (keep this window open):

```powershell
firebase emulators:start --only auth,firestore,storage --project demo-sl-auto
```

2. Seed:

```powershell
node harness/seed.cjs
```

3. Build, then start on port 3200 (keep this window open):

```powershell
$env:NEXT_PUBLIC_USE_FIREBASE_EMULATOR='true'; $env:NEXT_PUBLIC_FIREBASE_PROJECT_ID='demo-sl-auto'; npx next build
```

```powershell
$env:NEXT_PUBLIC_USE_FIREBASE_EMULATOR='true'; $env:FIREBASE_AUTH_EMULATOR_HOST='127.0.0.1:9099'; $env:FIRESTORE_EMULATOR_HOST='127.0.0.1:8080'; $env:FIREBASE_STORAGE_EMULATOR_HOST='127.0.0.1:9199'; $env:GCLOUD_PROJECT='demo-sl-auto'; npx next start -p 3200
```

4. Shots:

```powershell
node harness/shots.cjs http://localhost:3200 harness/shots/baseline
```

(cmd.exe: replace `$env:X='v';` with `set X=v&&`.)

### Stop everything

Press Ctrl+C in the `next start` and emulator windows. The emulators keep no
data between runs (no `--import`/`--export-on-exit`). If a port stays busy:

```bash
npx kill-port 3200 9099 8080 9199 4000 4400 4500 9150
```

## Comparing a branch with the baseline

```bash
git checkout <your-branch>
```

```bash
git checkout harness/screenshots -- harness
```

Then steps 2–4 of « Run it » again (seed, **rebuild**, start), writing to another folder:

```bash
node harness/shots.cjs http://localhost:3200 harness/shots/after
```

`git checkout harness/screenshots -- harness` only brings the harness folder
onto your branch (unstage it with `git restore --staged harness` if you don't
want to commit it there). Always re-seed before a sweep: dates are relative to
today, and the sweep itself changes data (opening a record marks its rappels
read, logins stamp sessions).

## Browsing the shots

```bash
python harness/gallery.py harness/gallery "baseline=harness/shots/baseline:Before" "after=harness/shots/after:After"
```

```bash
python -m http.server -d harness/gallery 8000
```

Then open http://localhost:8000. With two sets, « Side by side » shows each page before and after.

## shots.cjs options

```
node harness/shots.cjs <baseUrl> <outDir> [filter]
```

- `filter`: case-insensitive regular expression on the output file name, e.g.
  `dashboard`, `__1366`, `__gestionnaire__`, `__dark`, `^dossier-`.
- `HARNESS_ROLES=directeur,chiffreur` and `HARNESS_WIDTHS=1366,390`: subsets.
- `HARNESS_PROJECT` / `FIRESTORE_EMULATOR_HOST`: only if you changed the emulator setup.

Before committing a large set, optionally shrink it (visually identical, mean
pixel error < 0.5/255; the baseline went from 79 MB to 35 MB):

```bash
python harness/compress.py harness/shots/after
```

Output: `<page>__<role>__<width>[__dark].png`, `_report.json` (captured,
skipped and failed pages with the error), and a `_failed__*.png` of the screen
for each failure.

### How it captures

- Tour off before any script runs: `sl-auto.tour.disabled=1`, plus
  `sl-auto.tour.welcomed`, `.helpBtns`, `sl-auto.tour.<page>` and
  `.<page>.pointed` for every tour page; `sl-auto.tour.pending` removed;
  `sl-auto.tour.justLoggedIn` (sessionStorage) cleared after login. The floating
  « ? » button still shows: the app keeps it even with the tour disabled.
- Theme via the next-themes `theme` key (`light`, or `dark` for the dark pass)
  and `prefers-color-scheme`.
- `screen` = viewport, so the app's `html{zoom:var(--app-zoom)}` (from the
  physical screen height) is 1 at 1366×768 and **0.9 at 1920×1080**, as on a
  real 1080p monitor. The phone gets 1 (coarse pointer).
- Phone: 390×844, `isMobile`, `hasTouch`, deviceScaleFactor 2, an Android
  Chrome user agent with `userAgentData.mobile=true` (what the app's phone
  check reads).
- Single-session roles (Gestionnaire, Chiffreur, Agent): before each login the
  script clears `users/<uid>.currentSessionId` in the emulator, otherwise the
  second browser context would get « Ce compte est déjà connecté… ».
- Never waits for `networkidle` (Firestore long-polls): waits for the page's own
  selector, then until no spinner / `aria-busy` / « Chargement… » is visible.
- Lists, rappels, consultation, chiffrage queue, missions terrain and
  utilisateurs are **tall** captures (whole list; inner scrollers are
  grown to fit, capped at 6000 px, 4000 px on phone). The record page is three
  viewport captures: `dossier-top`, `dossier-scroll1`, `dossier-scroll2`. Everything else is
  viewport-only.

### Pages

| File prefix | URL | Roles |
| --- | --- | --- |
| `login` | `/login` (signed out) | `anon` |
| `dashboard` (+ dark) | `/dashboard` | all |
| `suivi-equipe` | `/monitoring` | directeur |
| `rappels` | `/mes-rappels` | directeur, gestionnaire |
| `dossiers` (+ dark) | `/dossiers` | directeur, gestionnaire |
| `nouveau-dossier` | `/dossiers` + « Nouveau dossier » dialog | directeur, gestionnaire |
| `dossier-top/-scroll1/-scroll2` | `/dossiers/dossier-15` | directeur, gestionnaire |
| `consultation` | `/consultation` | directeur, gestionnaire |
| `chiffrage-queue` | `/assignations-chiffrage` | directeur, chiffreur |
| `chiffrage-detail` | `/assignations-chiffrage/chiffrage-01` | directeur, chiffreur |
| `chiffrage-editor` | `/devis-editor?chiffrageId=chiffrage-01&docType=Devis Garage` | directeur, chiffreur |
| `assignations-atg` | `/assignations-atg` | directeur, terrain |
| `assignation-atg-detail` | `/assignations-atg/dossier-04` | terrain |
| `utilisateurs` | `/utilisateurs` | directeur |
| `profil` | `/utilisateurs/u-directeur` (there is no `/profil` route on `main`) | directeur |
| `compagnies` | `/compagnies` | directeur |
| `tampons`, `jours-feries` | `/tampons`, `/jours-feries` | directeur |
| `menu-utilisateur` | avatar menu open (Radix dropdown; an action sheet on phone) | all |

## Known limits

- No photos or PDFs are seeded (Storage stays empty): photo grids and
  document previews show their empty states.
- No `/api/*` AI route works (no Google AI key); nothing in the sweep calls one.
- In a sandbox without internet, a few third-party requests fail
  (`api.fontshare.com`, `www.gstatic.com`); on a normal connection they load.
- Data are deterministic except dates, which are relative to the day of the
  seed (so « aujourd'hui », « en retard » and agendas stay meaningful).

## Redesign mockups (restyled screenshots)

`HARNESS_CSS` layers one or more stylesheets over the real app while it is
captured: they are appended to the app's own CSS as it is served, so nothing in
`src/` changes. `harness/redesign/` holds three directions (A Calme, B Blanc
net, C Dense) plus `common.css`, which every direction uses.
`HARNESS_NO_DARK=1` skips the dark captures.

```bash
HARNESS_CSS=harness/redesign/common.css,harness/redesign/a-calme.css HARNESS_NO_DARK=1 HARNESS_ROLES=directeur,terrain HARNESS_WIDTHS=1366,390 node harness/shots.cjs http://localhost:3200 harness/shots/a-calme
```

PowerShell: set each variable with `$env:NAME = "value"` first, then run the `node` line.
Reseed before each direction: a sweep changes some data (for example, Missions terrain then comes back empty).


## Allo SL (SL-assistance)

The same harness works on Allo SL: seed, build and start Allo SL exactly as above
(from its own checkout), then run the shots with its localStorage prefix so the
guided tour stays closed:

```bash
HARNESS_STORAGE_PREFIX=sl-assistance node harness/shots.cjs http://localhost:3200 harness/shots/allo
```

On Windows (PowerShell): `$env:HARNESS_STORAGE_PREFIX="sl-assistance"` before the command.
Chiffrage pages don't exist in Allo SL; those shots are reported as failed.

## Before/after comparison site

`harness/compare/build.py` turns two shot folders into a small site with an
« Avant / Après » switch (Space toggles, ← → change screen, A / P pick a side).
Take the "after" shots with `HARNESS_NO_DARK=1 HARNESS_WIDTHS=1366,390`, then:

```bash
python3 harness/compare/build.py harness/shots/baseline /path/to/after-shots /path/to/site [--app "Allo SL"]
```

Add `--inline` to get one self-contained `index.html` (images embedded, ~15 MB)
that opens on a phone without a server. Needs Python 3 with Pillow.
