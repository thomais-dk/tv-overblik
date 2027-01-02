---

description: "Opgaveliste for 001-tv-overblik"
---

# Tasks: Tv-overblik for svagtseende

**Input**: [Design documents](./)

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: Med. Planen og quickstart kræver `node --test` til datascripts og Playwright (WebKit,
iPad-profil) til siden, og constitution siger, at accepttestene er definitionen af "færdig".
Testene skrives før implementeringen og skal fejle først.

**Organization**: Opgaverne er grupperet efter user story, så hver story kan bygges og testes for
sig.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Kan laves parallelt (andre filer, ingen afhængighed af ufærdige opgaver)
- **[Story]**: Hvilken user story opgaven hører til (US1-US5)
- Stierne følger strukturen i [plan.md](./plan.md#source-code-repository-root)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Projektets grundstruktur og værktøjer

- [X] T001 Opret `package.json` i roden med `"type": "module"`, Node 22 i `engines`, afhængighederne `yaml` og `ajv` (+ `ajv-formats`), udviklingsafhængighederne `@playwright/test` og `@axe-core/playwright`, og scripts `fetch-epg`, `build-guide`, `build-config`, `test` (`node --test tests/data`) og `test:ui` (`playwright test`), jf. [quickstart.md](./quickstart.md) trin 1-3
- [X] T002 [P] Opret `.gitignore` i roden med `node_modules/`, `.epg/` (klonet iptv-org/epg), `epg-output.json`, `site/data/`, `site/config.json`, `health.json`, `test-results/` og `playwright-report/`
- [X] T003 [P] Kopiér [contracts/channels.xml](./contracts/channels.xml) uændret til `data/channels.xml`
- [X] T004 [P] Opret `config/tv-overblik.yaml` præcis efter [contracts/config.md](./contracts/config.md): danske kommentarer, `mine_kanaler` = dr1, dr2, tv2, tv2-news, tv3, `tema: lys`, `skriftstoerrelse: 1.0`, og `alle_kanaler` med alle 45 id'er fra `data/channels.xml` i samme rækkefølge
- [X] T005 [P] Opret `playwright.config.js` med kun WebKit-projektet, enhedsprofilen `devices['iPad (gen 7)']`, `testDir: 'tests/ui'`, og en `webServer`, der serverer `site/` statisk (fx `npx http-server site -p 4173`, tilføj `http-server` som udviklingsafhængighed i `package.json`)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Datahentning, konfiguration, udgivelse og sidens skelet. Alle user stories bygger på
dette.

**⚠️ CRITICAL**: Intet arbejde på user stories, før denne fase er færdig

### Tests for Foundational ⚠️

- [X] T006 [P] Opret testdata i `tests/data/fixtures/`: `epg-output.json` i iptv-org/epg's JSON-format (`{ channels, programs }`, programmer med `channel`, `title`, `description`, `start`, `stop`) for 3 kanaler inkl. ét program uden titel og ét uden `stop`; `previous-guide.json` i formatet fra [contracts/guide.schema.json](./contracts/guide.schema.json) med 4 kanaler, hvoraf én ikke er i det nye output; samt `config-valid.yaml` og fire ugyldige YAML-filer (ukendt id i `mine_kanaler`, dublet, `tema: blå`, `skriftstoerrelse: 2`)
- [X] T007 [P] Skriv `tests/data/build-config.test.mjs`: den gyldige fil giver `config.json` som i [contracts/config.md](./contracts/config.md#output-til-siden-configjson); hver ugyldig fil afvises med en dansk fejlbesked, der nævner felt og værdi; reglerne for data-model.md Kanalliste.favorites, Kanalliste.channels, Kanalliste.theme og Kanalliste.textScale testes hver for sig
- [X] T008 [P] Skriv `tests/data/build-guide.test.mjs`, der dækker alle 5 fletteregler i [data-model.md](./data-model.md#fletteregler-i-build-guide), sundhedstilstandene "Sund", "Delvist forældet" og "Forældet", og at outputtet validerer mod [contracts/guide.schema.json](./contracts/guide.schema.json); brug et fast tidspunkt for "nu"

### Implementation for Foundational

- [X] T009 Implementér `scripts/build-config.mjs`: læs `config/tv-overblik.yaml` og `data/channels.xml`, validér data-model.md Kanalliste.favorites, Kanalliste.channels, Kanalliste.theme og Kanalliste.textScale med reglerne og de danske fejlbeskeder i [contracts/config.md](./contracts/config.md#regler-valideres-af-scriptsbuild-configmjs), oversæt `lys`/`mørk` til `light`/`dark`, og skriv `site/config.json`; afslut med kode 1 og fejlen på stderr ved ugyldig fil (gør T007 grøn)
- [X] T010 [P] Implementér `scripts/fetch-epg.mjs`: kør `npm run grab` i `.epg/` med `--channels=../data/channels.xml --json=../epg-output.json --output=../guide.xml --days=2 --maxConnections=2 --delay=1000`; en fejl i én kilde må ikke stoppe scriptet, men skal logges; scriptet fejler kun, hvis `epg-output.json` ikke bliver skrevet (R1, R4)
- [X] T011 Implementér `scripts/build-guide.mjs`: læs `epg-output.json`, `data/channels.xml` og den forrige guide (filsti eller URL fra argument; 404 = start tom), og byg `site/data/guide.json` efter flettereglerne i data-model.md, med felterne data-model.md Programoversigt.version, Programoversigt.generatedAt, Programoversigt.channels, Kanal.id, Kanal.name, Kanal.fetchedAt, Kanal.programs, Program.title, Program.start, Program.stop og Program.description; for Program.description gælder den kanoniske afkortning ved et ordskifte med "…"; skriv også `health.json` med tilstand og berørte kanaler efter data-model.md's sundhedstabel; validér mod skemaet med `ajv` før skrivning (gør T008 grøn)
- [X] T012 [P] Implementér `scripts/report-health.mjs`: læs `health.json` (og en evt. fejlbesked fra build-config), og brug GitHubs REST API med `GITHUB_TOKEN` til at oprette et issue med mærket `datafejl` (opret mærket, hvis det mangler), kommentere på det åbne, eller lukke det, når tilstanden er "Sund" (R5); issueteksten er på dansk og lister kanaler uden friske data
- [X] T013 Opret `.github/workflows/opdater-og-udgiv.yml` præcis efter workflow-diagrammet i [plan.md](./plan.md#workflow-opdater-og-udgivyml): triggere `schedule` (`17 3,15 * * *`), `push` til `main` på stierne `site/**`, `config/**`, `data/**`, `scripts/**`, og `workflow_dispatch`; jobbet `build` kloner iptv-org/epg fastlåst til et commit-SHA i `.epg/`, henter den forrige guide fra `https://thomais-dk.github.io/tv-overblik/data/guide.json` og uploader `site/` med `actions/upload-pages-artifact@v4`; `deploy` bruger `actions/configure-pages@v5` og `actions/deploy-pages@v4` med `pages: write` og `id-token: write`; `maintain` kører altid (`if: always()`) med `issues: write` og `actions: write`, kalder `report-health.mjs` og genaktiverer workflowen med `gh api -X PUT repos/${{ github.repository }}/actions/workflows/opdater-og-udgiv.yml/enable` (R4); `concurrency` sikrer, at kun én kørsel ad gangen
- [X] T014 [P] Opret `site/index.html` med `lang="da"`, viewport uden zoom-spærring, `<header>` med de tre knapper fra [contracts/ui.md](./contracts/ui.md#knapper) (synlig tekst + `aria-label` præcis som i tabellen), `<main id="kanaler" aria-live="polite">`, et beskedområde `role="status"` og knappen "Læs alle op" nederst; ES-modulet `js/app.js` indlæses med `type="module"`
- [X] T015 [P] Opret `site/css/app.css` med CSS-variabler for de to temaer i [contracts/ui.md](./contracts/ui.md#tema), `--tekst: calc(59px * var(--skala, 1))`, knapper på mindst 104 × 104 px (R7), tydelig fokusmarkering, rækkehøjde så højst 5 kanaler fylder iPad-skærmen i stående og liggende format (FR-003), og ingen vandret rulning
- [X] T016 [P] Implementér `site/js/data.js`: hent `config.json` og `data/guide.json` (`cache: 'no-store'`), anvend data-model.md Kanalliste.theme som `data-tema` på `<html>` og data-model.md Kanalliste.textScale som `--skala`, og returnér kanalerne i rækkefølgen fra data-model.md Kanalliste.channels; kanaler i konfigurationen, der mangler i guiden, får en tom programliste
- [X] T017 [P] Implementér `site/js/time.js`: `formatTid(iso)` → `"20.00"` i Europe/Copenhagen, `tidSomOrd(iso)` → `"20 nul nul"` til oplæsning ([contracts/ui.md](./contracts/ui.md#oplæsning)), `nu()` der kan overstyres i test via `window.__NU__`, `effektivStop(program, næste)` der bruger næste programs start, når data-model.md Program.stop er null, og `næsteSkift(kanaler, nu)` = det tidligste af næste programslut og næste midnat (R6)
- [X] T018 [P] Opret testdata til siden i `tests/ui/fixtures/`: `guide.json` med 7 kanaler (én helt uden programmer, ét program uden `stop`, én meget lang titel), `config.json` med 3 favoritter, og en hjælpefunktion `tests/ui/helpers.js`, der ruter `config.json`/`data/guide.json` til testdata, sætter et fast tidspunkt via `window.__NU__` og kan skrue tiden frem

**Checkpoint**: Data kan hentes, flettes, valideres og udgives, og siden har sit skelet. User
stories kan nu begynde.

---

## Phase 3: User Story 1 - Se hvad der vises nu (Priority: P1) 🎯 MVP

**Goal**: Moren åbner siden og ser straks, hvad der vises lige nu på kanalerne, med meget stor
skrift.

**Independent Test**: Åbn siden med testdata og et fast tidspunkt: hver kanal viser navn, titel og
"slutter hh.mm"; skru tiden frem forbi et programslut, og rækken skifter uden genindlæsning.

### Tests for User Story 1 ⚠️

- [X] T019 [P] [US1] Skriv `tests/ui/us1-nu.spec.js`: accepttest 1 og 2 fra spec.md User Story 1, "Ingen oplysninger" for kanalen uden programmer, at en lang titel ombrydes uden vandret rulning, skift ved midnat, beskederne for forældede data (> 24 timer), ingen forbindelse og ingen data fra [contracts/ui.md](./contracts/ui.md#beskeder), og at tryk på en række viser og skjuler beskrivelsen

### Implementation for User Story 1

- [X] T020 [US1] Implementér `site/js/render.js` → `tegnNu(kanaler, nu)`: én `<article>` pr. kanal med de tre linjer fra [contracts/ui.md](./contracts/ui.md#rækkens-indhold) for visningen "Nu"; nuværende program findes ud fra data-model.md Program.start og `effektivStop()`; tom data-model.md Kanal.programs giver "Ingen oplysninger"; titlen er en `<button>` med `aria-expanded`, der viser data-model.md Program.description under titlen ved tryk (antagelsen i spec.md)
- [X] T021 [US1] Implementér `tegnBesked()` i `site/js/render.js`: vis advarslen om forældede data, når data-model.md Programoversigt.generatedAt er mere end 24 timer gammel, "Ingen forbindelse" når hentningen fejler men cachede data findes, og "Programoversigten kunne ikke hentes" uden data, med teksterne fra [contracts/ui.md](./contracts/ui.md#beskeder)
- [X] T022 [US1] Implementér `site/js/app.js`: hent data via `data.js`, tegn visningen "Nu", sæt én timer til `næsteSkift()` og tegn igen ved udløb, ved `visibilitychange` og ved midnat (FR-005, R6); hentningsfejl sendes til `tegnBesked()` (gør T019 grøn)

**Checkpoint**: User Story 1 virker for sig og kan udgives som MVP.

---

## Phase 4: User Story 2 - Få det læst højt (Priority: P1)

**Goal**: Et tryk på en stor knap læser programmet op på dansk; et nyt tryk stopper.

**Independent Test**: Med en falsk `speechSynthesis` i testen: tryk 🔊 ved en kanal, og den
forventede danske tekst sendes til talesyntesen med `lang = 'da-DK'`; tryk igen, og `cancel()`
kaldes.

**Afhængighed**: Bygger på rækkerne fra US1 (T020).

### Tests for User Story 2 ⚠️

- [X] T023 [P] [US2] Skriv `tests/ui/us2-oplaesning.spec.js` med en falsk `window.speechSynthesis` (`getVoices`, `speak`, `cancel`, `onvoiceschanged`): accepttest 1 og 2 fra spec.md User Story 2, oplæsningsteksten præcis som i [contracts/ui.md](./contracts/ui.md#oplæsning), knappen skifter mellem 🔊 og ⏹ med de rigtige `aria-label`, "Læs alle op" læser rækkerne i rækkefølge (FR-011), og uden dansk stemme er knapperne deaktiverede med "Dansk stemme mangler" (R8)

### Implementation for User Story 2

- [X] T024 [US2] Implementér `site/js/speech.js`: `findDanskStemme()` (vent på `voiceschanged`, foretræk en stemme med `lang` der starter med `da`), `læsOp(tekster, onSlut)` der lægger en `SpeechSynthesisUtterance` pr. tekst i kø med `lang = 'da-DK'`, `stop()` der kalder `cancel()`, og `tekstForRække(kanal, program)` efter [contracts/ui.md](./contracts/ui.md#oplæsning) med `tidSomOrd()` fra `time.js`
- [X] T025 [US2] Tilføj læs-op-knappen pr. række i `site/js/render.js` og kobl den og "Læs alle op" til `speech.js` i `site/js/app.js`; oplæsning startes kun direkte i tryk-handleren (krav i iOS, R8), og kun én oplæsning kører ad gangen (gør T023 grøn)

**Checkpoint**: User Story 1 og 2 virker begge.

---

## Phase 5: User Story 3 - Lille og udvidet visning (Priority: P1)

**Goal**: Siden åbner altid i "Mine kanaler"; én knap skifter til "Alle kanaler" og tilbage.

**Independent Test**: Åbn siden: kun de 3 favoritter fra testdata vises i rækkefølge; tryk "Alle
kanaler", og alle 7 vises; genindlæs, og siden er tilbage i den lille visning.

**Afhængighed**: Bygger på rækkerne fra US1 (T020).

### Tests for User Story 3 ⚠️

- [X] T026 [P] [US3] Skriv `tests/ui/us3-visninger.spec.js`: accepttest 1-5 fra spec.md User Story 3; accepttest 5 køres ved at skifte `config.json` i testdata og genindlæse; tjek at knappens synlige tekst og `aria-label` skifter som i [contracts/ui.md](./contracts/ui.md#knapper)

### Implementation for User Story 3

- [X] T027 [US3] Tilføj tilstanden `udvalg` (`mine`/`alle`, start `mine`, kun i hukommelsen) i `site/js/app.js` efter [data-model.md](./data-model.md#visningens-tilstand-kun-i-browserens-hukommelse); i `mine` vises kanalerne fra data-model.md Kanalliste.favorites i deres rækkefølge, i `alle` kanalerne fra data-model.md Kanalliste.channels; kobl udvalgsknappen og opdatér dens tekst og `aria-label` (FR-007, gør T026 grøn)

**Checkpoint**: Alle P1-stories virker. Det er første version, der kan gives til moren.

---

## Phase 6: User Story 4 - Se hvad der kommer senere i dag (Priority: P2)

**Goal**: "Senere" viser de næste programmer i tidsorden; "Nu" fører tilbage.

**Independent Test**: Tryk "Senere": hver kanal viser de næste 3 programmer med starttid; tryk
"Nu", og visningen af nu er tilbage.

### Tests for User Story 4 ⚠️

- [X] T028 [P] [US4] Skriv `tests/ui/us4-senere.spec.js`: accepttest 1 og 2 fra spec.md User Story 4, rækkens indhold for "Senere" efter [contracts/ui.md](./contracts/ui.md#rækkens-indhold), og at oplæsningen i "Senere" læser de næste programmer

### Implementation for User Story 4

- [X] T029 [US4] Implementér `tegnSenere(kanaler, nu)` i `site/js/render.js` (de næste 3 programmer efter det nuværende, ud fra data-model.md Program.start, med starttid og titel) og tilstanden `tid` (`nu`/`senere`, start `nu`) med knapperne "Nu" og "Senere" i `site/js/app.js`; udvid `tekstForRække()` i `site/js/speech.js` til "Senere" (FR-006, gør T028 grøn)

**Checkpoint**: User Story 1-4 virker.

---

## Phase 7: User Story 5 - Se hvad der kommer de næste dage (Priority: P3)

**Goal**: Moren kan se programmerne for i morgen.

**Independent Test**: Gå til "Senere" og tryk "I morgen": programmerne for i morgen vises i
tidsorden.

### Tests for User Story 5 ⚠️

- [X] T030 [P] [US5] Skriv `tests/ui/us5-i-morgen.spec.js`: accepttest 1 fra spec.md User Story 5, at "I morgen" kun vises i "Senere", og at "Nu" fører tilbage til i dag

### Implementation for User Story 5

- [X] T031 [US5] Tilføj tilstanden `dag` (`i dag`/`i morgen`) og knappen "I morgen" (synlig tekst "I morgen", `aria-label` "Vis programmerne for i morgen", mindst 104 × 104 px) i `site/js/app.js` og `site/js/render.js`; i morgen = programmer med data-model.md Program.start mellem næste midnat og midnatten efter, i Europe/Copenhagen (gør T030 grøn)

**Checkpoint**: Alle user stories virker.

---

## Phase 8: User Story 6 - Stor visning med én kanal ad gangen (Priority: P1)

**Goal**: Én kanal ad gangen med meget stor tekst, oplæsning ved tryk hvor som helst og store
knapper til at skifte kanal.

**Independent Test**: Med `layout: "big"` i testdata: kun én kanal vises, tryk på fladen læser op,
og "Næste"/"Forrige" skifter kanal og går rundt.

### Tests for User Story 6 ⚠️

- [X] T038 [P] [US6] Udvid `tests/data/build-config.test.mjs` med `skriftstoerrelse` op til 3.0, felterne `visning` og `laes_op_ved_skift`, standardværdier når de mangler, og danske fejl ved ugyldige værdier (data-model.md Kanalliste.textScale)
- [X] T039 [P] [US6] Skriv `tests/ui/us6-stor-visning.spec.js`: accepttest 1-5 fra spec.md User Story 6, placeringen "2 / 5", knapstørrelser efter [contracts/ui.md](./contracts/ui.md#stor-visning-layout-big-user-story-6), at topbjælken ikke skaleres, at skift af udvalg nulstiller til første kanal, og axe uden fejl ved `textScale` 3.0

### Implementation for User Story 6

- [X] T040 [US6] Udvid `scripts/build-config.mjs` og `config/tv-overblik.yaml` med `visning`, `laes_op_ved_skift` og grænsen 3.0 for `skriftstoerrelse`, og giv dem videre i `site/js/data.js` som `layout` og `readOnChange` (gør T038 grøn)
- [X] T041 [US6] Implementér `tegnStor()` i `site/js/render.js`, tilstanden `indeks` og knapperne "Forrige"/"Næste" i `site/js/app.js` og `site/index.html`, og stilarterne i `site/css/app.css` (gør T039 grøn)
- [X] T042 [US6] Sæt `visning: stor`, `skriftstoerrelse: 2.0` og `laes_op_ved_skift: ja` i `config/tv-overblik.yaml` som udgangspunkt for brugeren

**Checkpoint**: Brugeren kan bruge siden uden at kunne læse listevisningen.

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Hjemmeskærm, brug uden net, tilgængelighedstjek, dokumentation og validering

- [X] T032 [P] Opret `site/manifest.webmanifest` (`name` "Tv-overblik", `short_name` "Tv", `lang` "da", `display` "standalone", `start_url` "./", farver fra lyst tema) og ikonerne `site/icons/icon-192.png`, `icon-512.png` og `apple-touch-icon.png` (180 px, stort "TV" med høj kontrast); tilføj `<link rel="manifest">`, `<link rel="apple-touch-icon">` og `apple-mobile-web-app-title` i `site/index.html` (FR-018, R9)
- [X] T033 [P] Implementér `site/sw.js` (cache først for siden, netværk først med cache som reserve for `data/guide.json` og `config.json`) og registrér den i `site/js/app.js`; brug af cachede data skal udløse beskeden "Ingen forbindelse" via `tegnBesked()` (R9)
- [X] T034 [P] Skriv `tests/ui/tilgaengelighed.spec.js`: kør `@axe-core/playwright` med WCAG 2.2 AAA-reglerne på alle tilstande i begge temaer (inkl. kontrast ≥ 7:1), tjek at alle knapper måler mindst 104 × 104 px og at brødtekst er mindst 59 px ved `textScale` 1,0 (R7), og at der aldrig er vandret rulning
- [X] T035 [P] Udvid `README.md` med en dansk vejledning til administratoren: rette `config/tv-overblik.yaml` på GitHub, læse og lukke et `datafejl`-issue, lægge siden på iPad'ens hjemmeskærm og installere en dansk stemme ([quickstart.md](./quickstart.md) trin 5), samt hvor siden ligger
- [ ] T036 Sæt GitHub Pages-kilden til "GitHub Actions" (Settings → Pages), kør workflowen manuelt, og gennemfør [quickstart.md](./quickstart.md) trin 1-4, herunder den fremprovokerede konfigurationsfejl, der skal oprette og senere lukke et `datafejl`-issue; ret fejl i kanalkoblingen, hvis færre end 40 af 45 kanaler får programmer
- [ ] T037 Gennemfør [quickstart.md](./quickstart.md) trin 5 på morens iPad sammen med hende (administratoren), og skriv den bedste kombination af `tema` og `skriftstoerrelse` samt hendes faktiske `mine_kanaler` ind i `config/tv-overblik.yaml`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Ingen afhængigheder
- **Foundational (Phase 2)**: Kræver Setup. Blokerer alle user stories
- **User Stories (Phase 3-7)**: Kræver Foundational
- **Polish (Phase 8)**: T032-T035 kan laves, når US1 er færdig. T036 kræver alle ønskede stories. T037 kræver T036

### User Story Dependencies

```text
Foundational ──▶ US1 (P1) ──┬──▶ US2 (P1)
                            ├──▶ US3 (P1)
                            └──▶ US4 (P2) ──▶ US5 (P3)
```

- **US1**: Kun Foundational
- **US2** og **US3**: Bygger på rækkerne fra US1 (T020), men er uafhængige af hinanden
- **US4**: Bygger på US1. Oplæsningen i "Senere" forudsætter US2, hvis US2 er lavet
- **US5**: Bygger på visningen "Senere" fra US4

### Within Each Phase

- Testopgaver skrives først og skal fejle
- Scripts: `build-config` (T009) og `build-guide` (T011) før workflowen (T013)
- Siden: `data.js` og `time.js` før `render.js` og `app.js`
- Samme fil (`render.js`, `app.js`) må ikke ændres af to opgaver samtidig

### Parallel Opportunities

- Setup: T002-T005 parallelt efter T001
- Foundational: testene T006-T008 og sidens skelet T014-T018 parallelt; T010 og T012 parallelt med T009/T011
- Efter US1: US2 og US3 kan laves samtidig, men deres ændringer i `site/js/app.js` skal laves én ad gangen
- Polish: T032-T035 parallelt

---

## Parallel Example: Foundational

```bash
Task: "Opret testdata i tests/data/fixtures/"                    # T006
Task: "Skriv tests/data/build-config.test.mjs"                   # T007
Task: "Skriv tests/data/build-guide.test.mjs"                    # T008
Task: "Opret site/index.html"                                    # T014
Task: "Opret site/css/app.css"                                   # T015
Task: "Implementér site/js/time.js"                              # T017
```

## Parallel Example: User Story 2 og 3

```bash
Task: "Skriv tests/ui/us2-oplaesning.spec.js"                    # T023
Task: "Skriv tests/ui/us3-visninger.spec.js"                     # T026
Task: "Implementér site/js/speech.js"                            # T024
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1: Setup
2. Phase 2: Foundational (data kører hver nat, og siden har sit skelet)
3. Phase 3: User Story 1
4. **STOP og VALIDÉR**: quickstart trin 3 og 4 for US1, udgiv på GitHub Pages

### Incremental Delivery

1. Setup + Foundational → data og udgivelse kører
2. + US1 → udgiv (MVP: "hvad er der nu")
3. + US2 og US3 → udgiv. **Første version til moren** (alle P1-stories)
4. + US4 → udgiv
5. + US5 → udgiv
6. Polish → quickstart trin 1-5 og afprøvning med moren

---

## Notes

- Constrained fields fra data-model.md er citeret i de opgaver, der implementerer dem: Kanal.id,
  Kanal.name, Kanal.fetchedAt, Kanal.programs (T011, T020), Program.title, Program.start,
  Program.stop, Program.description (T011, T017, T020, T029, T031), Programoversigt.version,
  Programoversigt.generatedAt, Programoversigt.channels (T011, T021), Kanalliste.favorites,
  Kanalliste.channels, Kanalliste.theme, Kanalliste.textScale (T007, T009, T016, T027)
- [P] = andre filer, ingen afhængigheder
- Commit efter hver opgave eller logisk gruppe
- Stop ved hvert checkpoint og validér storyen for sig
