# Kontrakt: Brugerflade

Beskriver, hvad brugeren ser og kan trykke på. Teksterne er en del af kontrakten, fordi de læses
op og bruges af VoiceOver. Størrelser følger [research.md R7](../research.md#r7-størrelser-på-ipaden).

## Skærmopbygning

```text
┌──────────────────────────────────────────────────────┐
│  [ Nu ]  [ Senere ]                [ Alle kanaler ]  │  ← topbjælke, altid synlig
├──────────────────────────────────────────────────────┤
│  DR1                                         [ 🔊 ]  │
│  Aftenshowet                                         │
│  slutter 20.00                                       │
├──────────────────────────────────────────────────────┤
│  TV 2                                        [ 🔊 ]  │
│  ...                                                 │
├──────────────────────────────────────────────────────┤
│              [ Læs alle op ]                         │  ← nederst
└──────────────────────────────────────────────────────┘
```

Højst 5 kanaler pr. skærm (FR-003). Flere kanaler ses ved at rulle lodret. Der er ingen
vandret swipe (princip I).

## Tilstande

| Tilstand | Udgangspunkt | Skiftes med | Gemmes |
| --- | --- | --- | --- |
| Udvalg: `mine` / `alle` | `mine` | "Alle kanaler" / "Mine kanaler" (samme knap, skifter tekst) | Nej, kun i hukommelsen |
| Tid: `nu` / `senere` | `nu` | "Nu" og "Senere" | Nej |
| Dag (P3): `i dag` / `i morgen` | `i dag` | "I morgen" vises i visningen "Senere" | Nej |

Åbnes siden, er tilstanden altid `mine` + `nu` (FR-007, FR-018).

## Knapper

Alle knapper er rigtige `<button>`-elementer, mindst 104 × 104 CSS-px, med synlig dansk tekst og
fokusmarkering.

| Knap | Synlig tekst | Tekst til VoiceOver | Handling |
| --- | --- | --- | --- |
| Nu | "Nu" | "Vis hvad der er i fjernsynet nu" | Tid = `nu` |
| Senere | "Senere" | "Vis hvad der kommer senere i dag" | Tid = `senere` |
| Udvalg | "Alle kanaler" / "Mine kanaler" | "Vis alle kanaler" / "Vis kun mine kanaler" | Skifter udvalg |
| Læs op (pr. kanal) | 🔊 | "Læs op: {kanal}" | Læser kanalens række op, se nedenfor |
| Stop | ⏹ (erstatter 🔊 under oplæsning) | "Stop oplæsning" | `speechSynthesis.cancel()` |
| Læs alle op | "Læs alle op" | "Læs alle op, alle programmer på skærmen" | Læser rækkerne efter hinanden (FR-011) |
| Program (tryk på rækken) | – | "{titel}, vis beskrivelse" | Viser/skjuler beskrivelsen under titlen |

## Rækkens indhold

| Visning | Linje 1 | Linje 2 | Linje 3 |
| --- | --- | --- | --- |
| Nu | Kanalnavn | Titel | "slutter {hh.mm}" |
| Senere | Kanalnavn | "{hh.mm}" + titel for de næste 3 programmer | – |
| Ingen data | Kanalnavn | "Ingen oplysninger" | – |

Tider vises i dansk format med punktum (`20.00`) og tidszonen Europe/Copenhagen.

## Oplæsning

Teksten, der læses op for en række i visningen "Nu":

> "{kanal}. Nu: {titel}. Slutter klokken {h} {mm}."

Eksempel: "DR1. Nu: Aftenshowet. Slutter klokken 20 nul nul." Tider skrives ud som ord til
talesyntesen, så "20.00" ikke læses som et decimaltal.

Uden dansk stemme: Læs op-knapperne er deaktiverede og har teksten "Dansk stemme mangler" (R8).

## Beskeder

| Situation | Besked (øverst, stor skrift, kan læses op) |
| --- | --- |
| Data er mere end 24 timer gamle | "Oplysningerne kan være forældede. Senest opdateret {dag} kl. {hh.mm}." |
| Ingen internetforbindelse | "Ingen forbindelse. Viser de senest hentede programmer." |
| Ingen data overhovedet | "Programoversigten kunne ikke hentes. Prøv igen senere." |

## Tema

| Tema | Tekst | Baggrund | Kontrast |
| --- | --- | --- | --- |
| `light` | #000000 | #FFFFF5 | ≥ 7:1 (WCAG AAA) |
| `dark` | #FFFFF5 | #000000 | ≥ 7:1 (WCAG AAA) |

Grundstørrelse for brødtekst: `59px × textScale` (R7).

## Stor visning (`layout: "big"`, User Story 6)

```text
┌──────────────────────────────────────┐
│ [ Nu ] [ Senere ]     [ Alle kanaler ]│  ← topbjælke, fast størrelse (skaleres ikke)
├──────────────────────────────────────┤
│                                       │
│   DR1                                 │  ← hele fladen er én knap: læs op
│   Aftenshowet                         │
│   slutter 20.00                       │
│                              🔊 2 / 5 │
├──────────────────────────────────────┤
│ [  ◀ Forrige  ]   [   Næste ▶   ]     │  ← hver ≥ 50 % bredde, ≥ 160 px høj
└──────────────────────────────────────┘
```

| Element | Regel |
| --- | --- |
| Kanalflade | `<button>` med `aria-label` "Læs op: {kanal}" / "Stop oplæsning". Tekst: `--tekst × 1.25` for titlen, `--tekst` for kanalen og `--tekst × 0.9` for tiden. Lange ord deles med bindestreg (`hyphens: auto`, `lang="da"`), aldrig midt i ordet uden bindestreg |
| Placering | "{nr} / {antal}" nederst i fladen, fx "2 / 5" |
| Forrige / Næste | Synlig tekst "◀ Forrige" / "Næste ▶", `aria-label` "Forrige kanal" / "Næste kanal". Går rundt. Skjules, når der kun er én kanal |
| Topbjælke | Skaleres ikke med `textScale`: 44 px i stor visning, så den står på én linje også i stående format |
| Senere | Fladen viser de næste 3 programmer under hinanden og kan rulles lodret |
| Læs alle op | Skjules i stor visning. Kanalfladen gør det samme for den viste kanal |
| Skift af udvalg eller tid | Nulstiller til første kanal |
