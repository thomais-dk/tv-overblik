# Tv-overblik Constitution

## Core Principles

### I. Tilgængelighed først (UFRAVIGELIG)

Løsningen er lavet til en svagtseende bruger. Hver skærm og hver funktion skal kunne
bruges af hende uden hjælp.

- Brødtekst er mindst 32 punkt, og kontrasten opfylder mindst WCAG 2.2 AAA (7:1).
- Knapper og andre trykflader er mindst 2 × 2 cm.
- Al tekst, der vises, kan læses højt på dansk.
- Siden virker med iPad'ens skærmlæser VoiceOver: rigtig HTML-semantik og danske
  etiketter på alle knapper.
- Ingen funktion må kræve små bevægelser, swipe eller at holde fingeren nede.

Rationale: Hvis hun ikke kan læse eller ramme det, har løsningen ingen værdi.

### II. Enkelhed for brugeren

- Siden åbner direkte i visningen af "nu" med de mest brugte kanaler.
- Ingen login, ingen opdateringer og intet at installere for brugeren.
- Der er altid én tydelig vej tilbage til udgangspunktet.
- Nye funktioner må ikke gøre visningen fra start mere kompleks.

Rationale: Hver ekstra valgmulighed er en ny måde at fare vild på.

### III. Statisk og uden server

- Siden er statiske filer (HTML, CSS, JavaScript), som ligger på GitHub Pages.
- Programdata hentes og bygges af en planlagt GitHub Action. Der er ingen server
  eller database at drive.
- Repoet er offentligt, så hosting er gratis.
- Afhængigheder holdes på et minimum. Siden skal kunne vises uden et frontend-framework
  eller et byggeværktøj, medmindre planen begrunder behovet.

Rationale: Administratoren skal ikke drive drift. Færre dele betyder færre fejl.

### IV. Konfiguration uden kode

- Kanalliste, rækkefølge, de mest brugte kanaler, farvetema og skriftstørrelse styres
  i én konfigurationsfil, som administratoren kan rette direkte på GitHub.
- En ændring i konfigurationen må aldrig kræve, at koden ændres.

Rationale: Morens behov ændrer sig, og ØAF ændrer kanalpakken.

### V. Robust over for datakilden

- Programdata kommer fra kilder uden officiel aftale (iptv-org/epg). Det skal behandles
  som en usikker afhængighed.
- Hvis data mangler for en kanal, vises kanalen med "Ingen oplysninger".
- Hvis data er mere end et døgn gamle, får administratoren besked, og siden viser,
  at oplysningerne kan være forældede.
- Indhentningen er adskilt fra visningen, så en kilde kan skiftes uden at ændre siden.

Rationale: Kilden kan forsvinde eller ændre sig uden varsel.

## Data og privatliv

- Siden indsamler ingen personlige oplysninger og bruger ingen sporing, cookies til
  statistik eller annoncer.
- Repoet og siden må ikke indeholde navne, adresser eller andre oplysninger om brugeren.
- Programdata bruges kun til privat visning og videresælges eller deles ikke.

## Udviklingsforløb

- Ændringer følger Spec Kit: specifikation, afklaring, plan, opgaver, implementering.
- Accepttestene i specifikationen er definitionen af "færdig".
- Hver ændring af visningen testes i Safari på iPad-størrelse, før den lægges på main.
- Den indbyggede oplæsning testes på dansk, før den tages i brug.

## Governance

Denne constitution går forud for alle andre regler i projektet. Planer og opgaver
skal tjekkes mod principperne, og en afvigelse skal begrundes i planen.

Ændringer kræver administratorens godkendelse og en opdatering af versionsnummeret:
MAJOR når et princip fjernes eller defineres om, MINOR når et princip eller afsnit
tilføjes, og PATCH ved præciseringer.

**Version**: 1.0.0 | **Ratified**: 2026-12-25 | **Last Amended**: 2026-12-25
