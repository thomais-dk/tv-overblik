# Datamodel: Tv-overblik for svagtseende

**Feature**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md) | **Dato**: 2026-12-26

Begreberne fra specifikationens "Key Entities", som de ser ud i løsningen. De præcise formater
står i [contracts/](./contracts/).

## Dataflow

```text
iptv-org/epg ──grab──▶ epg-output.json ─┐
(4 kilder, channels.xml)                ├─▶ build-guide ──▶ data/guide.json ─┐
udgivet data/guide.json (forrige) ──────┘                                    ├─▶ siden
config/tv-overblik.yaml ──▶ build-config ──▶ config.json ───────────────────┘
```

## Kanal

| Felt | Type | Kilde | Regel |
| --- | --- | --- | --- |
| `id` | tekst | `xmltv_id` i `channels.xml` | Små bogstaver, tal og bindestreg. Ændres aldrig, når den først er i brug. |
| `name` | tekst | Indholdet af `<channel>` i `channels.xml` | Det navn, der vises og læses op. |
| `fetchedAt` | tidspunkt eller null | Sat af `build-guide` | Sidste kørsel, hvor kilden gav mindst ét program for kanalen. |
| `programs` | liste af Program | Flettet | Se fletteregler. |

Kanalen findes altid i `guide.json`, også uden programmer (kanttilfælde "Ingen programdata").

## Program

| Felt | Type | Regel |
| --- | --- | --- |
| `title` | tekst | Påkrævet. Mellemrum i start og slut fjernes. |
| `start` | tidspunkt | Påkrævet, ISO 8601 med tidszone. |
| `stop` | tidspunkt eller null | Skal være efter `start`. Mangler det, bruger siden næste programs `start`. |
| `description` | tekst eller null | Højst 500 tegn. Længere tekst afkortes ved et ordskifte med "…". |

Programmer uden titel eller start droppes og tælles i kørslens log.

## Programoversigt (`data/guide.json`)

| Felt | Regel |
| --- | --- |
| `version` | Altid 1. Øges, hvis formatet ændres. |
| `generatedAt` | Byggetidspunkt. Siden viser advarslen, når det er mere end 24 timer gammelt. |
| `channels` | Alle 45 kanaler fra `channels.xml`. |

### Fletteregler i `build-guide`

1. Start med den forrige `guide.json` (hentet fra den udgivne side). Findes den ikke, start tom.
2. For hver kanal med nye programmer fra denne kørsel: erstat kanalens programmer fra og med
   det første nye programs start. Sæt `fetchedAt` til nu.
3. For hver kanal uden nye programmer: behold de gamle, og behold den gamle `fetchedAt`.
4. Fjern programmer, der sluttede mere end 1 time før `generatedAt`.
5. Sortér efter `start`. Fjern dubletter med samme `start`.

### Sundhed (bruges til `datafejl`-issuet, R5)

| Tilstand | Betingelse |
| --- | --- |
| Sund | Alle kanaler har `fetchedAt` inden for 24 timer |
| Delvist forældet | En eller flere kanaler har `fetchedAt` ældre end 24 timer eller null |
| Forældet | Ingen kanal er hentet inden for 24 timer |

Alt andet end "Sund" opretter eller opdaterer issuet med en liste over de berørte kanaler.

## Kanalliste (konfiguration)

| Felt | Regel |
| --- | --- |
| `favorites` | De mest brugte kanaler i fast rækkefølge. 1-10. Delmængde af `channels`. |
| `channels` | Alle kanaler i den udvidede visning i fast rækkefølge. |
| `theme` | `light` eller `dark`. |
| `textScale` | 0,8-1,6. |

Se [contracts/config.md](./contracts/config.md).

## Visningens tilstand (kun i browserens hukommelse)

```text
            tryk "Alle kanaler"
   ┌───────┐ ───────────────────▶ ┌───────┐
   │ mine  │                      │ alle  │
   └───────┘ ◀─────────────────── └───────┘
       ▲      tryk "Mine kanaler"
       │
   siden åbnes (altid)
```

Tid (`nu` / `senere`) skifter på samme måde. Intet gemmes mellem besøg.
