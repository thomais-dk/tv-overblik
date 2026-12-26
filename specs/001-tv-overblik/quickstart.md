# Quickstart: Tv-overblik for svagtseende

**Feature**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md) | **Dato**: 2026-12-26

Sådan beviser man, at løsningen virker fra ende til anden. Implementeringsdetaljer hører til i
`tasks.md`.

## Forudsætninger

- Node.js 22 og Git på udviklingsmaskinen.
- Repoet `thomais-dk/tv-overblik` med GitHub Pages sat til kilden "GitHub Actions"
  (Settings → Pages → Source).
- Morens iPad til de manuelle trin.

## 1. Hent programdata lokalt

```sh
npm ci
npm run fetch-epg      # kører iptv-org/epg med data/channels.xml
npm run build-guide    # laver site/data/guide.json
```

**Forventet**: `site/data/guide.json` validerer mod
[contracts/guide.schema.json](./contracts/guide.schema.json) og har 45 kanaler. Mindst 40 af dem
har programmer for i dag og i morgen. Kanal-id'erne i outputtet er vores egne (fx `dr1`), ikke
kildernes. Er de ikke det, skal koblingen via `xmltv_id` rettes.

## 2. Valider konfigurationen

```sh
npm run build-config   # config/tv-overblik.yaml → site/config.json
```

**Forventet**: Kører uden fejl. Ændr `mine_kanaler` til et ukendt id og kør igen: kommandoen
fejler med en dansk besked, der nævner id'et (se [contracts/config.md](./contracts/config.md)).

## 3. Automatiske test

```sh
npm test               # datascripts (node --test)
npm run test:ui        # Playwright, WebKit, iPad-profil, inkl. axe-tjek
```

**Forventet**: Alt grønt. UI-testene dækker accepttestene for User Story 1, 3 og 4 med faste
testdata og et fast klokkeslæt, plus kanttilfældene "Ingen oplysninger", forældede data og
skift ved midnat.

## 4. Udgivelse

Push til `main` eller kør workflowen "Opdater og udgiv" manuelt under Actions.

**Forventet**:

- Workflowen er grøn, og siden ligger på `https://thomais-dk.github.io/tv-overblik/`.
- Der er ikke oprettet et `datafejl`-issue. Hvis der er, står det i issuet hvilke kanaler, der
  mangler data.
- Fremprovokér en fejl (fx et ugyldigt `tema` i konfigurationen): der oprettes et `datafejl`-issue,
  og siden er uændret. Ret fejlen: issuet lukkes ved næste kørsel.

## 5. Manuelt på morens iPad

| # | Trin | Forventet | Krav |
| --- | --- | --- | --- |
| 5.1 | Åbn siden i Safari, Del → "Føj til hjemmeskærm" | Ikon "Tv" på hjemmeskærmen | FR-018 |
| 5.2 | Tryk på ikonet | Åbner i fuld skærm i "Mine kanaler", "Nu" | FR-007, FR-018 |
| 5.3 | Tryk 🔊 ved DR1 | Dansk stemme læser kanal, titel og sluttid | FR-009, R8 |
| 5.4 | Tryk ⏹ under oplæsning | Oplæsningen stopper med det samme | FR-010 |
| 5.5 | Slå VoiceOver til, og stryg gennem siden | Alle knapper har danske etiketter | FR-012 |
| 5.6 | Slå flytilstand til, og åbn siden | De seneste programmer og beskeden "Ingen forbindelse" | Kanttilfælde |
| 5.7 | Lad moren prøve uden hjælp | Hun finder "hvad er der nu" på under 10 sekunder | SC-001, SC-003 |
| 5.8 | Prøv tema og skriftstørrelse med hende | Bedste kombination skrives i konfigurationen | SC-002 |

Findes der ingen dansk stemme i trin 5.3: Indstillinger → Tilgængelighed → Oplæst indhold →
Stemmer → Dansk, og hent en stemme.

## 6. Drift over tid

Efter 30 dage: Under Actions er der to grønne kørsler om dagen, og der er ingen åbne
`datafejl`-issues, eller de er lukket igen (SC-004). Workflowen står stadig som aktiv (R4).
