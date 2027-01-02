# Implementation Plan: Tv-overblik for svagtseende

**Branch**: `001-tv-overblik` | **Date**: 2026-12-26 | **Spec**: [spec.md](./spec.md)

## Summary

En statisk hjemmeside med meget stor skrift og dansk oplæsning, der viser tv-programmerne på
kanalerne i ØAF's fuldpakke på morens iPad. En planlagt GitHub Action henter programdata to gange
i døgnet med open source-værktøjet iptv-org/epg fra fire kilder (45 af 52 kanaler), fletter dem
med de forrige data og udgiver siden på GitHub Pages. Der er ingen server. Administratoren styrer
kanaler, tema og skriftstørrelse i én YAML-fil på GitHub, og fejl i datahentningen giver et
GitHub-issue. Detaljer og begrundelser står i [research.md](./research.md).

## Technical Context

**Language/Version**: JavaScript (ES2022-moduler). Node.js 22 LTS til scripts og i GitHub Actions.
HTML og CSS til siden.

**Primary Dependencies**:

- Hentning: [iptv-org/epg](https://github.com/iptv-org/epg), klonet i workflowen og fastlåst til
  et bestemt commit (ikke en npm-pakke).
- Scripts: `yaml` (læsning af konfigurationen). Validering af JSON mod skemaerne med `ajv`.
- Siden: ingen afhængigheder.
- Kun til udvikling: `@playwright/test`, `@axe-core/playwright`.

**Storage**: Ingen database. Filer: `data/guide.json` og `config.json` i Pages-pakken. Den forrige
`guide.json` hentes fra den udgivne side ved hver kørsel (R4).

**Testing**: `node --test` til datascripts. Playwright (WebKit, iPad-profil) med axe-tjek til
siden. Manuel test på den rigtige iPad (quickstart trin 5).

**Target Platform**: Safari på iPadOS 17 eller nyere, åbnet fra hjemmeskærmen. Bygget i GitHub
Actions på `ubuntu-latest`.

**Project Type**: Statisk webside plus et planlagt datajob.

**Performance Goals**: Siden vises på under 2 sekunder på wifi. `guide.json` er under 500 KB
(45 kanaler × ca. 2 døgn).

**Constraints**: Ingen server, ingen login, gratis hosting. Brødtekst 59 CSS-px og knapper
mindst 104 × 104 CSS-px (R7). Kontrast ≥ 7:1. Virker uden net med de senest hentede data.

**Scale/Scope**: Én bruger, én iPad, 45 kanaler, 3 skærmtilstande.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Princip | Hvordan planen opfylder det | Status |
| --- | --- | --- |
| I. Tilgængelighed først | 59 px tekst og 104 px knapper beregnet til iPad (R7), AAA-kontrast i begge temaer, dansk oplæsning (R8), rigtige knapper med danske VoiceOver-etiketter, ingen swipe ([contracts/ui.md](./contracts/ui.md)), axe-tjek i testene | ✅ |
| II. Enkelhed for brugeren | Åbner altid i "Mine kanaler" + "Nu", tre knapper i topbjælken, ingen login, intet gemt mellem besøg | ✅ |
| III. Statisk og uden server | GitHub Pages og Actions, offentligt repo, ingen framework eller byggetrin for siden. Afhængighederne er kun i scripts og test | ✅ |
| IV. Konfiguration uden kode | Én YAML-fil med danske kommentarer, valideret med danske fejlbeskeder ([contracts/config.md](./contracts/config.md)) | ✅ |
| V. Robust over for datakilden | Fletning med forrige data (R4), "Ingen oplysninger" pr. kanal, advarsel ved > 24 timer, `datafejl`-issue (R5), siden læser kun vores eget format ([contracts/guide.schema.json](./contracts/guide.schema.json)) | ✅ |
| Data og privatliv | Ingen sporing, cookies eller personoplysninger. Repoet nævner ikke brugeren ved navn | ✅ |
| Udviklingsforløb | Spec Kit-forløbet følges. Accepttestene er automatiseret, hvor det kan lade sig gøre, og resten står i quickstart trin 5 | ✅ |

**Genvurdering efter fase 1**: Ingen nye brud. Designet tilføjer to beskyttelser, der ikke stod i
specifikationen: genaktivering af den planlagte workflow (R4) og alarmering via issues (R5).
Begge styrker princip V.

## Project Structure

### Documentation (this feature)

```text
specs/001-tv-overblik/
├── spec.md              # Specifikationen
├── plan.md              # Denne fil
├── research.md          # Fase 0: beslutninger og begrundelser
├── data-model.md        # Fase 1: begreber, fletteregler, tilstande
├── quickstart.md        # Fase 1: validering fra ende til anden
├── contracts/
│   ├── channels.xml     # Kanalliste til iptv-org/epg (45 kanaler)
│   ├── guide.schema.json# Dataformatet, siden læser
│   ├── config.md        # Konfigurationsfilen og dens regler
│   └── ui.md            # Skærme, knapper, tekster og oplæsning
├── checklists/
│   └── requirements.md  # Kvalitetstjek af specifikationen
└── tasks.md             # Fase 2: laves af /speckit-tasks
```

### Source Code (repository root)

```text
config/
└── tv-overblik.yaml          # Administratorens eneste fil

data/
└── channels.xml              # Kopi af contracts/channels.xml, bruges af hentningen

scripts/
├── fetch-epg.mjs             # Kører iptv-org/epg med data/channels.xml → epg-output.json
├── build-guide.mjs           # Fletter nyt og forrigt → site/data/guide.json + sundhedsrapport
├── build-config.mjs          # Validerer YAML → site/config.json
└── report-health.mjs         # Opretter/opdaterer/lukker datafejl-issuet

site/                         # Det, der udgives på GitHub Pages
├── index.html
├── manifest.webmanifest
├── sw.js                     # Service worker til brug uden net
├── icons/
├── css/
│   └── app.css
└── js/
    ├── app.js                # Opstart, tilstand, gentegning
    ├── data.js               # Indlæsning af guide.json og config.json
    ├── time.js               # Dansk tidsformat, "nu", næste skift
    ├── render.js             # Rækker og beskeder
    └── speech.js             # Oplæsning med dansk stemme

tests/
├── data/                     # node --test for build-guide og build-config
│   └── fixtures/
└── ui/                       # Playwright-test pr. user story
    └── fixtures/

.github/workflows/
└── opdater-og-udgiv.yml      # Tidsplan 03:17 og 15:17 UTC, push, manuel
```

**Structure Decision**: Én enkelt kodebase. `site/` er den statiske side og udgives som den er.
`scripts/` kører kun i GitHub Actions og lokalt. Hentning, fletning og visning er adskilt, så en
kilde kan skiftes ved kun at ændre `data/channels.xml` og `fetch-epg.mjs` (princip V).

### Workflow: `opdater-og-udgiv.yml`

```text
trigger: schedule (17 3,15 * * *) | push til main (site/**, config/**, data/**, scripts/**) | manuelt
 │
 ├─ build (contents: read)
 │   1. checkout, setup-node 22, npm ci
 │   2. build-config            ──fejl──▶ health = config-fejl
 │   3. klon iptv-org/epg @ fastlåst commit, npm ci
 │   4. fetch-epg (4 kilder)     ──delvis fejl er ok
 │   5. hent forrige guide.json fra den udgivne side (404 er ok første gang)
 │   6. build-guide → site/data/guide.json + health.json
 │   7. validér mod guide.schema.json
 │   8. upload-pages-artifact (kun hvis trin 2 og 7 lykkedes)
 │
 ├─ deploy (pages: write, id-token: write) ── needs: build
 │
 └─ maintain (issues: write, actions: write) ── altid, efter build
     1. report-health: opret/opdatér/luk datafejl-issue
     2. genaktivér workflowen via API (R4)
```

## Tilføjelse 2027-01-02: Stor visning (User Story 6)

Brugeren kan ikke læse listevisningen. Den store visning bygges oven på de eksisterende moduler:

- `render.js` får `tegnStor()`, der genbruger indholdet fra "Nu" og "Senere" for én kanal.
- `app.js` får tilstanden `indeks` (vist kanal) og knapperne "Forrige" og "Næste".
- `build-config.mjs` udvider `skriftstoerrelse` til 3,0 og får felterne `visning` og
  `laes_op_ved_skift`. `data.js` giver dem videre som `layout` og `readOnChange`.
- Constitution princip I er opfyldt: knapperne er større end kravet, og oplæsning kræver ikke, at
  man rammer en bestemt knap.

## Complexity Tracking

Ingen brud på principperne, der skal begrundes.

## Åbne punkter til administratoren

- **DR Synstolkning** findes ikke i nogen af kilderne (R1). Den kan måske tilføjes senere via DR's
  officielle API, som kræver en gratis API-nøgle. Specifikationens "Out of Scope" er opdateret.
- **De mest brugte kanaler**: Udgangspunktet er DR1, DR2, TV 2, TV 2 News og TV3, indtil
  administratoren retter `mine_kanaler`.
- **iPad-model**: Størrelserne er beregnet til en almindelig iPad. På en iPad mini bliver alt ca.
  20 % mindre og kan skrues op med `skriftstoerrelse`.
