# Research: Tv-overblik for svagtseende

**Feature**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md) | **Dato**: 2026-12-26

Hvert afsnit beskriver en beslutning, hvorfor den er truffet, og hvad der ellers blev overvejet.

## R1. Kilde til programdata

**Beslutning**: Brug open source-projektet [iptv-org/epg](https://github.com/iptv-org/epg)
(public domain, "Unlicense") i en planlagt GitHub Action med en egen kanalliste fordelt på fire
kilder:

| Kilde | Status i iptv-org (2026-12-26) | Kanaler |
| --- | --- | --- |
| `allente.dk` | virker | 37 (alle danske hovedkanaler, nordiske og de fleste internationale) |
| `tv24.se` | virker | 5: ProSieben, Sat.1, Disney Channel, TV2 Echo, TV2 Norge |
| `tv24.co.uk` | virker | 2: NDR Fernsehen, France 24 English |
| `tv.nu` | virker | 1: Disney Junior |

Det dækker **45 af de 52 kanaler** i ØAF's fuldpakke. Den fulde kobling står i
[contracts/channels.xml](./contracts/channels.xml).

Ikke dækket (7):

- Allerede uden for scope i specifikationen: TV 2 Kosmopol, Hovedstaden, Folketingskanalen,
  Uptown og Uptown Classic.
- **Nyt fund**: DR Synstolkning findes ikke i nogen kilde i iptv-org. DR's officielle API (kræver
  en gratis API-nøgle fra DR) er den mest sandsynlige vej til at tilføje den senere.
- **Nyt fund**: Prøvekanalen er en testkanal uden programoversigt.

**Begrundelse**: Gratis og uden server. Allente svarer med alle kanaler i ét kald pr. dag, og
hver kørsel henter 2 dages data, hvilket opfylder FR-014.

**Overvejede alternativer**:

- `tv.magenta.at` til de tyske kanaler: markeret som ude af drift i iptv-org. Erstattet af
  `tv24.co.uk`.
- `rikstv.no` til Disney Channel og France 24: virker, men France 24 er den franske udgave.
- `epgshare01.online`: en samletjeneste, der også har Folketinget, men som videregiver andres
  data med uklar oprindelse. Fravalgt.
- Simply.TV (kommerciel, alle nordiske kanaler): kun B2B uden vilkår for private. Plan B.
- DR's officielle API: kun DR's egne kanaler. Plan B for DR og DR Synstolkning.

**Risiko**: Kilderne er hjemmesider uden en aftale og kan ændre sig eller lukke uden varsel
(princip V). Det håndteres af R4 (seneste gode data) og R5 (alarmer).

## R2. Hosting og byg

**Beslutning**: Statisk side på **GitHub Pages**, udgivet af en egen GitHub Actions-workflow med
`actions/configure-pages@v5`, `actions/upload-pages-artifact@v4` og `actions/deploy-pages@v4`.
Kilden til Pages sættes til "GitHub Actions". Data committes **ikke** til repoet. De bygges ind i
Pages-pakken ved hver kørsel.

**Begrundelse**: Gratis i et offentligt repo, ingen server (princip III), og historikken i Git
fyldes ikke op med data.

**Overvejede alternativer**: At committe `guide.json` til en `gh-pages`-gren (enkelt, men to
commits om dagen for altid). Simply.com-webhotel (den natlige hentning skal stadig køre i GitHub
Actions).

## R3. Tidsplan

**Beslutning**: Datajobbet kører to gange i døgnet kl. **03:17 og 15:17 UTC**, ved hver push til
`main`, der ændrer siden eller konfigurationen, og manuelt (`workflow_dispatch`).

**Begrundelse**: GitHub advarer om, at planlagte kørsler kan blive forsinket eller droppet ved
hel time, så der bruges et andet minuttal. Med to kørsler i døgnet og 2 dages data pr. kørsel er
data stadig friske, selv om én kørsel fejler.

## R4. Hold jobbet i live og behold seneste gode data

**Fund**: I et offentligt repo slår GitHub automatisk planlagte workflows fra efter 60 dage uden
aktivitet i repoet. Når siden først kører, kan der gå måneder uden commits, og så stopper
opdateringerne uden varsel. Det ville bryde SC-004 og SC-005.

**Beslutning**:

1. Hver kørsel aktiverer sin egen workflow igen via GitHubs API
   (`PUT /repos/{owner}/{repo}/actions/workflows/{id}/enable`, tilladelsen `actions: write`).
   Så forbliver tidsplanen aktiv uden kunstige commits.
2. Hver kørsel henter først den udgivne `data/guide.json` fra siden. Nye programmer flettes ind
   pr. kanal. En kanal, hvis kilde fejlede, beholder sine tidligere programmer, til de er
   udløbet, så én dårlig kørsel aldrig tømmer siden.

**Overvejede alternativer**: Et kunstigt commit hver dag (forurener historikken, og det er
uklart, om commits fra en bot tæller som aktivitet). Færdige "keepalive"-actions fra
tredjepart (en ekstra afhængighed, der gør det samme API-kald).

## R5. Besked til administratoren

**Fund**: GitHub sender beskeder om planlagte workflows til den bruger, der sidst har rettet
tidsplanen i workflow-filen. Da commits kan blive pushet gennem Claudes GitHub-app, er det ikke
sikkert, at det er Thomas.

**Beslutning**: Workflowen tjekker selv resultatet og **opretter et GitHub-issue** (eller
kommenterer på det åbne) med mærket `datafejl`, når:

- en kilde fejler eller ikke giver programmer for en konfigureret kanal, eller
- den nyeste hentning i de flettede data er mere end 24 timer gammel (FR-016).

Issuet lukkes automatisk, når en senere kørsel er i orden. Ejeren af repoet får som standard
besked om nye issues på mail og i GitHub-appen.

**Overvejede alternativer**: Fejlmails fra GitHub Actions (usikker modtager, se ovenfor). En
ekstern overvågningstjeneste (endnu en konto at vedligeholde).

## R6. Selve siden

**Beslutning**: Ren HTML, CSS og JavaScript (ES-moduler) uden framework og uden byggetrin for
siden. Safari på iPadOS er den eneste platform, der skal virke.

- Tider gemmes i ISO 8601 med tidszone og vises med
  `Intl.DateTimeFormat('da-DK', { timeZone: 'Europe/Copenhagen' })`.
- Siden tegnes igen, når det næste program slutter (FR-005), og ved midnat. Det sker med én
  timer, der regnes ud igen efter hver gentegning, og ved `visibilitychange`, når iPad'en vågner.
- Valget mellem "Mine kanaler" og "Alle kanaler" gemmes kun i hukommelsen, så siden altid åbner i
  den lille visning (FR-007, accepttest 4).

**Begrundelse**: Princip III. Siden er så lille, at et framework koster mere, end det giver.

## R7. Størrelser på iPad'en

**Fund**: Specifikationens størrelser er fysiske (32 punkts tekst, knapper på 2 × 2 cm), men det
er CSS-enheder ikke. CSS regner med 96 px pr. tomme, mens en almindelig iPad har ca. 132 CSS-px
pr. fysisk tomme (264 ppi ved en pixeltæthed på 2).

**Beslutning**: Størrelserne regnes ud fra 132 CSS-px pr. tomme:

| Krav | Fysisk | CSS på iPad |
| --- | --- | --- |
| Brødtekst (FR-002) | 32 pt = 0,44 tomme | 59 px |
| Knap (FR-004) | 2 cm = 0,79 tomme | mindst 104 × 104 px |

Skriftstørrelsen i konfigurationen ganges på grundstørrelsen (1,0 = 59 px). På en iPad mini
(ca. 163 CSS-px pr. tomme) bliver de samme størrelser ca. 20 % mindre. Det accepteres, indtil
modellen kendes.

## R8. Oplæsning

**Beslutning**: Brug Web Speech API (`speechSynthesis`) med `lang = 'da-DK'` og foretræk en
stemme, hvis sprog starter med `da`. Oplæsningen startes altid direkte fra et tryk, fordi iOS kun
tillader tale efter en brugerhandling. Et nyt tryk kalder `speechSynthesis.cancel()` (FR-010).

Hvis der ikke findes en dansk stemme, viser læs-højt-knapperne "Dansk stemme mangler" og et tip
til administratoren om, hvordan den installeres i iPad'ens indstillinger.

**Skal tjekkes på den rigtige iPad** (quickstart trin 5): at der er en dansk stemme, og at
brugeren synes, kvaliteten er god nok.

**Overvejede alternativer**: Lydfiler lavet på forhånd (kræver en taletjeneste med server eller
API-nøgle; fravalgt under princip III). Kun at bruge VoiceOver (brugeren bruger det måske ikke).

## R9. Åbning fra hjemmeskærmen og uden net

**Beslutning**: Et web app-manifest (`display: standalone`, dansk navn, ikoner) og et
`apple-touch-icon`, så administratoren kan lægge siden på iPad'ens hjemmeskærm én gang (FR-018).
En lille service worker gemmer siden og den seneste `guide.json` (netværk først for data, cache
først for siden). Så vises de senest hentede programmer uden internet, sammen med advarslen om
forældede oplysninger.

## R10. Konfigurationsformat

**Beslutning**: Én YAML-fil, `config/tv-overblik.yaml`, som rettes direkte på GitHub. YAML tillader
danske kommentarer, der forklarer hver indstilling. Workflowen validerer filen og laver den om til
`config.json` til siden. En ugyldig fil får kørslen til at fejle og opretter et
`datafejl`-issue med fejlen, mens siden beholder den forrige version.

**Overvejede alternativer**: JSON (ingen kommentarer, går let i stykker ved et manglende komma).
Indstillinger inde på siden (kræver lagring og et administrator-login, i strid med princip II).

## R11. Test

**Beslutning**:

- **Datascripts**: Nodes indbyggede testværktøj (`node --test`) med testfiler.
- **Siden**: Playwright med WebKit og en iPad-profil, der dækker de accepttests, der kan køre
  uden skærm, plus `@axe-core/playwright` til tjek af tilgængelighed.
- **Manuelt på den rigtige iPad**: oplæsning, VoiceOver og læsbarhed sammen med brugeren
  (SC-001 til SC-003).

Testværktøjerne er kun udviklingsafhængigheder. Intet af det kommer med på siden.
