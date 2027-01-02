# Feature Specification: Tv-overblik for svagtseende

**Feature Branch**: `001-tv-overblik`

**Created**: 2026-12-23

**Status**: Draft (opdateret 2027-01-02 med User Story 6)

**Input**: User description: "Et opdateret tv-overblik til en svagtseende bruger på Østerbro med alle
kanalerne i hendes pakke fra Østerbro Antenneforening. Stor skrift på hendes iPad med mulighed for
oplæsning. En hjemmeside, ikke en app. En lille visning med de mest brugte kanaler som udgangspunkt
og en udvidet visning med alle kanaler."

## Formål og baggrund

En svagtseende bruger skal på sin iPad kunne se, hvad der vises nu og senere på hendes egne
tv-kanaler, og få det læst højt.

Brugeren har fuldpakken fra Østerbro Antenneforening (ØAF), som ifølge foreningens egen
kanaloversigt har 52 kanaler. Almindelige tv-guides har for lille skrift, for mange kanaler
hun ikke har, og for meget på skærmen.

**Brugere**

- **Primær bruger**: Moren, der er svagtseende og bruger iPad'en selv.
- **Administrator**: Thomas, der sætter løsningen op og vedligeholder kanallisten.

**Platform**: En hjemmeside, der vises i browseren på morens eksisterende iPad. En native app er
ikke nødvendig.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Se hvad der vises nu (Priority: P1)

Moren åbner siden og ser straks, hvad der vises lige nu på hendes kanaler, med meget stor skrift.

**Why this priority**: Det er det spørgsmål, hun stiller oftest: "Er der noget i fjernsynet nu?"

**Independent Test**: Åbn siden på en iPad og kontrollér, at programmerne, der vises lige nu,
står med kanal, titel og sluttidspunkt, og at visningen skifter, når et program slutter.

**Acceptance Scenarios**:

1. **Given** at iPad'en er tændt, **When** moren åbner siden fra hjemmeskærmen, **Then** ser hun
   de programmer, der vises lige nu, med kanalnavn, titel og sluttidspunkt.
2. **Given** at et program slutter, **When** det næste begynder, **Then** opdateres visningen af
   sig selv, uden at hun gør noget.

---

### User Story 2 - Få det læst højt (Priority: P1)

Moren trykker på en stor knap og får programmet læst højt på dansk.

**Why this priority**: Selv stor skrift kan være svær at læse på dårlige dage.

**Independent Test**: Tryk på læs-højt-knappen ved et program og kontrollér, at kanal, titel og
tidspunkt læses op på dansk, og at et nyt tryk stopper oplæsningen.

**Acceptance Scenarios**:

1. **Given** et program på skærmen, **When** moren trykker på læs-højt-knappen ved programmet,
   **Then** læses kanal, titel og tidspunkt op på dansk.
2. **Given** at oplæsningen kører, **When** hun trykker igen, **Then** stopper den.

---

### User Story 3 - Lille og udvidet visning (Priority: P1)

Siden har to visninger. Den lille viser kun de kanaler, moren bruger mest, og det er den, hun ser
fra start. Den udvidede viser alle kanalerne. Administratoren vælger, hvilke kanaler der er med i
den lille visning, og i hvilken rækkefølge.

**Why this priority**: 52 kanaler er for mange at bladre igennem, men hun skal kunne finde de
andre, når hun vil.

**Independent Test**: Åbn siden og kontrollér, at kun de udvalgte kanaler vises. Skift til alle
kanaler og tilbage med én knap, luk siden, og kontrollér, at den åbner i den lille visning igen.

**Acceptance Scenarios**:

1. **Given** at moren åbner siden, **When** den starter, **Then** ser hun den lille visning med
   kun hendes mest brugte kanaler i den valgte rækkefølge.
2. **Given** den lille visning, **When** hun trykker på "Alle kanaler", **Then** ser hun den
   udvidede visning med alle kanalerne.
3. **Given** den udvidede visning, **When** hun trykker på "Mine kanaler", **Then** kommer hun
   tilbage til den lille visning.
4. **Given** at hun lukker siden i den udvidede visning, **When** hun åbner den igen, **Then**
   starter den i den lille visning.
5. **Given** at administratoren ændrer listen over mest brugte kanaler, **When** moren åbner
   siden næste gang, **Then** ser hun den nye liste.

---

### User Story 4 - Se hvad der kommer senere i dag (Priority: P2)

Moren bladrer frem og ser, hvad der vises senere i dag og i aften.

**Why this priority**: Hun planlægger gerne aftenen, men det er sekundært til "nu".

**Independent Test**: Tryk på "Senere" og kontrollér, at de næste programmer vises i tidsorden,
og at "Nu" fører tilbage.

**Acceptance Scenarios**:

1. **Given** visningen af nu, **When** moren trykker på "Senere", **Then** ser hun de næste
   programmer i tidsorden.
2. **Given** visningen af senere, **When** hun trykker på "Nu", **Then** kommer hun tilbage til
   visningen af nu.

---

### User Story 5 - Se hvad der kommer de næste dage (Priority: P3)

Moren kan se programmerne for de næste par dage.

**Why this priority**: Rart at have, men ikke nødvendigt for, at løsningen er nyttig.

**Independent Test**: Vælg en af de næste dage og kontrollér, at programmerne for den dag vises.

**Acceptance Scenarios**:

1. **Given** visningen af i dag, **When** moren vælger i morgen, **Then** ser hun programmerne
   for i morgen i tidsorden.

---

### User Story 6 - Stor visning med én kanal ad gangen (Priority: P1)

*Tilføjet 2027-01-02 efter afprøvning: brugeren kan ikke læse listevisningen, heller ikke med stor
skrift og høj kontrast.*

Siden viser én kanal ad gangen med så stor tekst, at den fylder skærmen. Moren trykker hvor som
helst på kanalen for at få den læst op, og skifter kanal med to meget store knapper.

**Why this priority**: Uden den kan brugeren slet ikke bruge løsningen.

**Independent Test**: Sæt `visning: stor` i konfigurationen, åbn siden, og kontrollér, at der kun
vises én kanal, at et tryk på kanalen læser den op, og at "Næste" og "Forrige" skifter kanal.

**Acceptance Scenarios**:

1. **Given** at konfigurationen har `visning: stor`, **When** moren åbner siden, **Then** ser hun
   den første af sine kanaler alene på skærmen med kanalnavn, titel og sluttidspunkt.
2. **Given** den store visning, **When** hun trykker hvor som helst på kanalen, **Then** læses den
   op på dansk, og et nyt tryk stopper oplæsningen.
3. **Given** den store visning, **When** hun trykker på "Næste", **Then** vises den næste kanal, og
   efter den sidste kommer den første igen. "Forrige" går den anden vej.
4. **Given** at `laes_op_ved_skift` er slået til, **When** hun skifter kanal, **Then** læses den nye
   kanal op med det samme.
5. **Given** den store visning, **When** teksten er for lang til skærmen, **Then** ombrydes den og
   kan rulles lodret, uden at knapperne forsvinder.

---

### Edge Cases

- **Ingen programdata for en kanal**: Kanalen vises med teksten "Ingen oplysninger" i stedet for
  at forsvinde, så moren ikke tror, at kanalen er væk.
- **Ingen internetforbindelse**: Siden viser det senest hentede program og siger tydeligt, at
  oplysningerne kan være forældede.
- **Programdata er ikke opdateret**: Administratoren får besked, hvis data er mere end et døgn
  gamle.
- **Program uden sluttidspunkt eller med en meget lang titel**: Visningen må ikke gå i stykker
  eller blive ulæselig.
- **iPad'en står tændt hele dagen**: Visningen opdateres stadig og skifter dato ved midnat.
- **ØAF ændrer kanalpakken**: Administratoren kan tilføje og fjerne kanaler uden at ændre koden.
- **Moren trykker forkert**: Der er altid én tydelig vej tilbage til visningen af nu.

## Requirements *(mandatory)*

### Functional Requirements

**Visning**

- **FR-001**: Siden MUST vise de programmer, der vises nu på brugerens kanaler, med kanalnavn,
  titel, starttidspunkt og sluttidspunkt.
- **FR-002**: Brødtekst MUST være mindst 32 punkt med høj kontrast.
- **FR-003**: Der MUST højst vises ca. 4-5 kanaler ad gangen, så skriften kan være stor.
- **FR-004**: Alle knapper MUST være mindst 2 × 2 cm, så de kan rammes uden præcision.
- **FR-005**: Visningen MUST opdatere sig selv, når et program slutter.
- **FR-006**: Brugeren MUST kunne skifte mellem "Nu" og "Senere i dag" med én knap.
- **FR-007**: Siden MUST have en lille visning med de mest brugte kanaler og en udvidet visning
  med alle kanaler. Den lille visning MUST være udgangspunktet, hver gang siden åbnes, og
  brugeren MUST kunne skifte mellem dem med én knap.
- **FR-008**: Standardvisningen MUST være sort tekst på lys baggrund. Administratoren MUST kunne
  skifte til lys tekst på mørk baggrund og justere skriftstørrelsen fra 0,8 til 3,0 gange
  grundstørrelsen uden at ændre koden.
- **FR-019**: Siden MUST have en stor visning med én kanal ad gangen. Administratoren MUST kunne
  vælge mellem stor visning og listevisning i konfigurationen.
- **FR-020**: I den store visning MUST hele kanalens flade være én knap, der læser kanalen op.
- **FR-021**: I den store visning MUST der være knapperne "Forrige" og "Næste", hver mindst
  halvdelen af skærmens bredde og mindst 3 cm høje. Skiftet går rundt fra sidste til første kanal.
- **FR-022**: Administratoren MUST kunne slå automatisk oplæsning ved kanalskift til og fra.

**Oplæsning**

- **FR-009**: Brugeren MUST kunne få et program læst højt på dansk med ét tryk.
- **FR-010**: Oplæsningen MUST kunne stoppes med ét tryk.
- **FR-011**: Siden SHOULD kunne læse alle programmer i visningen op efter hinanden.
- **FR-012**: Siden MUST kunne bruges med iPad'ens skærmlæser VoiceOver.

**Data og administration**

- **FR-013**: Siden MUST dække kanalerne i ØAF's fuldpakke, bortset fra de kanaler, der er nævnt
  under Out of Scope.
- **FR-014**: Programdata MUST opdateres automatisk mindst én gang i døgnet og dække mindst de
  næste 2 døgn.
- **FR-015**: Administratoren MUST kunne vælge kanaler, rækkefølge og de mest brugte kanaler
  uden at ændre koden.
- **FR-016**: Administratoren MUST have besked, når programdata ikke er blevet opdateret.

**Drift**

- **FR-017**: Brugeren MUST ikke skulle logge ind, opdatere eller installere noget.
- **FR-018**: Siden MUST kunne åbnes med ét tryk fra iPad'ens hjemmeskærm og starte direkte i
  visningen af nu.

### Key Entities

- **Kanal**: En tv-kanal i ØAF's pakke. Navn, placering i listen, om den er blandt de mest
  brugte.
- **Program**: En udsendelse på en kanal. Titel, starttid, sluttid, kanal, evt. kort beskrivelse.
- **Kanalliste**: Brugerens udvalgte kanaler i fast rækkefølge. Vedligeholdes af
  administratoren.
- **Programoversigt**: Alle programmer for de kommende dage. Hentet tidspunkt, gyldig fra og til.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Moren kan selv finde ud af, hvad der vises nu, inden for 10 sekunder efter at hun
  har taget iPad'en.
- **SC-002**: Moren kan læse titlerne fra sin normale læseafstand uden lup eller andre briller
  end dem, hun plejer at bruge.
- **SC-003**: Moren bruger siden uden hjælp efter én gennemgang.
- **SC-004**: Programdata er opdateret mindst 95 % af dagene i en måned.
- **SC-005**: Administratoren skal ikke røre løsningen mere end én gang om måneden, når den først
  kører.

## Out of Scope

- At styre fjernsynet, fx skifte kanal fra iPad'en.
- Optagelse, påmindelser og streamingtjenester.
- Flere brugere eller andre kanalpakker end morens.
- En native app til iPad eller andre platforme.
- Programdata for TV 2 Kosmopol, Hovedstaden, Uptown, Uptown Classic og Folketingskanalen. Der
  findes ingen brugbar kilde, og brugeren ser næppe kanalerne. De kan tilføjes senere.
- Programdata for DR Synstolkning, som ingen af kilderne har (fundet under planlægningen, se
  research.md R1). Kan måske tilføjes senere via DR's officielle API.
- Prøvekanalen, som er en testkanal uden programoversigt.

## Assumptions

- Brugeren har allerede en iPad med internetforbindelse.
- Listen over de mest brugte kanaler er ikke kendt endnu. Administratoren udfylder den.
  Indtil da vises DR1, DR2, TV 2, TV 2 News og TV3 som udgangspunkt.
- Sort tekst på lys baggrund er et gæt. Den bedste kombination af farver og skriftstørrelse
  findes ved at teste med brugeren.
- Programmerne vises med titel og tid. En kort beskrivelse vises kun, hvis brugeren trykker på
  programmet, så skærmen ikke bliver fyldt op.
- Det vides ikke, om brugeren bruger VoiceOver. Siden laves derfor, så den virker både med og
  uden.
- Programdata kommer fra kilder uden en officiel aftale. Hvis de forsvinder, er en officiel
  kilde for DR's kanaler og en kommerciel leverandør plan B.
