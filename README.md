# Tv-overblik

En tv-guide med meget stor skrift og oplæsning, lavet til en svagtseende bruger.
Siden viser programmerne på kanalerne i Østerbro Antenneforenings fuldpakke og vises i browseren på en iPad.

**Siden:** https://thomais-dk.github.io/tv-overblik/

Projektet er bygget med [GitHub Spec Kit](https://github.com/github/spec-kit) (spec-drevet udvikling).

## Vejledning til administratoren

### Ret kanaler, farver og skriftstørrelse

1. Åbn [`config/tv-overblik.yaml`](config/tv-overblik.yaml) på GitHub, og tryk på blyanten øverst til højre.
2. Ret filen. Kommentarerne i filen forklarer hver indstilling:
   - `mine_kanaler`: kanalerne i den lille visning, i rækkefølge (højst 10)
   - `tema`: `lys` eller `mørk`
   - `skriftstoerrelse`: fra `0.8` til `3.0` (1.0 svarer til 32 punkt)
   - `visning`: `stor` (én kanal ad gangen, tryk hvor som helst for oplæsning) eller `liste`
   - `laes_op_ved_skift`: `ja` eller `nej` (læs den nye kanal op ved "Forrige"/"Næste")
   - `alle_kanaler`: kanalerne i den udvidede visning, i rækkefølge
3. Tryk **Commit changes**. Siden er opdateret efter et par minutter.

Laver du en fejl i filen, bliver siden ikke ændret. I stedet får du et issue med mærket `datafejl`, der forklarer, hvad der er galt.

### Når du får et `datafejl`-issue

Siden henter programmer to gange i døgnet (kl. 4.17 og 16.17 dansk vintertid). Issuet fortæller, hvilke kanaler der mangler friske data, eller hvad der er galt i konfigurationen. Det lukkes automatisk, når en kørsel er i orden igen.

Sker det flere dage i træk for de samme kanaler, har kilden sandsynligvis ændret sig. Se [research.md R1](specs/001-tv-overblik/research.md#r1-kilde-til-programdata).

Du kan også starte en kørsel selv: **Actions → Opdater og udgiv → Run workflow**.

### Læg siden på iPad'ens hjemmeskærm

1. Åbn siden i **Safari** på iPad'en.
2. Tryk på **Del** (firkanten med pilen), og vælg **Føj til hjemmeskærm**.
3. Nu ligger der et ikon, der hedder **Tv**. Siden åbner i fuld skærm i "Mine kanaler".

### Dansk stemme til oplæsningen

Står der "Dansk stemme mangler" på knapperne: **Indstillinger → Tilgængelighed → Oplæst indhold → Stemmer → Dansk**, og hent en stemme. Genåbn derefter siden.

## Sådan virker det

```text
GitHub Actions (kl. 03.17 og 15.17 UTC + ved ændringer)
  ├─ henter programmer med iptv-org/epg fra 4 kilder (45 af 52 kanaler)
  ├─ fletter med de forrige data, så en fejl i én kilde ikke tømmer siden
  ├─ udgiver siden på GitHub Pages
  └─ opretter/lukker et datafejl-issue
```

Ingen server, ingen login og ingen sporing. Se [plan.md](specs/001-tv-overblik/plan.md).

## For udviklere

```sh
npm ci
npm test                 # datascripts
npm run build-config     # config/tv-overblik.yaml → site/config.json
npm run test:ui          # siden i WebKit med iPad-profil
npm run serve            # site/ på http://localhost:4173
```

Uden WebKit installeret kan UI-testene køres med Chromium: `PW_CHROMIUM=/sti/til/chrome npm run test:ui`.

| Sti | Indhold |
| --- | --- |
| `config/tv-overblik.yaml` | Administratorens indstillinger |
| `data/channels.xml` | Kanalliste til iptv-org/epg |
| `scripts/` | Hentning, fletning, validering og alarmer |
| `site/` | Selve siden (HTML, CSS, JavaScript) |
| `tests/` | Test af datascripts og siden |
| `specs/001-tv-overblik/` | Specifikation, plan, research, kontrakter og opgaveliste |
| `.specify/memory/constitution.md` | Projektets principper |
| `.claude/skills/` | Spec Kits kommandoer til Claude |

## Status

- [x] Principper, specifikation, teknisk plan og opgaveliste
- [x] Første version: nu, oplæsning, mine/alle kanaler, senere, i morgen
- [x] Stor visning med én kanal ad gangen og oplæsning ved tryk hvor som helst (2027-01-02)
- [ ] Afprøvning på iPad'en sammen med brugeren
