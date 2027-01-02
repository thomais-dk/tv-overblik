# Kontrakt: Konfiguration (`config/tv-overblik.yaml`)

Den eneste fil, administratoren retter (princip IV, FR-008, FR-015). Den rettes direkte på
GitHub. En gemt ændring udløser workflowen, som validerer filen og udgiver siden igen inden for
få minutter.

## Eksempel (udgangspunktet ved første udgivelse)

```yaml
# Tv-overblik: indstillinger
# Ret filen direkte på GitHub. Siden opdateres et par minutter efter, at du har gemt.

# Kanalerne i den lille visning ("Mine kanaler"), i den rækkefølge de skal stå.
# Brug id'erne fra listen nederst i filen.
mine_kanaler:
  - dr1
  - dr2
  - tv2
  - tv2-news
  - tv3

# Visning
# tema: "lys" (sort tekst på lys baggrund) eller "mørk" (lys tekst på mørk baggrund)
tema: lys
# skriftstoerrelse: 1.0 = 32 punkt. Tilladt fra 0.8 til 3.0.
skriftstoerrelse: 2.0

# visning: "stor" (én kanal ad gangen) eller "liste" (flere kanaler under hinanden).
visning: stor

# laes_op_ved_skift: læs den nye kanal op, når der trykkes "Forrige" eller "Næste" (ja/nej).
laes_op_ved_skift: ja

# Alle kanaler i den udvidede visning ("Alle kanaler"), i den rækkefølge de skal stå.
# Fjern en linje for at skjule en kanal. Kun id'er fra data/channels.xml er gyldige.
alle_kanaler:
  - dr1
  - dr2
  - tv2
  # ... resten af de 45 kanaler
```

## Regler (valideres af `scripts/build-config.mjs`)

| Felt | Type | Regel | Fejl ved brud |
| --- | --- | --- | --- |
| `mine_kanaler` | liste af id'er | 1-10 id'er, alle findes i `alle_kanaler`, ingen dubletter | Kørslen fejler, `datafejl`-issue |
| `alle_kanaler` | liste af id'er | 1-60 id'er, alle findes i `data/channels.xml`, ingen dubletter | Kørslen fejler, `datafejl`-issue |
| `tema` | tekst | `lys` eller `mørk` | Kørslen fejler, `datafejl`-issue |
| `skriftstoerrelse` | tal | 0,8-3,0 | Kørslen fejler, `datafejl`-issue |
| `visning` | tekst | `stor` eller `liste`. Mangler feltet, bruges `liste` | Kørslen fejler, `datafejl`-issue |
| `laes_op_ved_skift` | ja/nej | Mangler feltet, bruges `nej` | Kørslen fejler, `datafejl`-issue |

Ukendte felter giver en advarsel i issuet, men stopper ikke kørslen. Fejlbeskeden nævner felt,
værdi og den gyldige værdi på dansk, fx: `mine_kanaler: "tv2-kosmopol" findes ikke i
alle_kanaler.`

Ved fejl udgives siden ikke. Den forrige udgave bliver liggende (R10).

## Output til siden (`config.json`)

```json
{
  "version": 1,
  "favorites": ["dr1", "dr2", "tv2", "tv2-news", "tv3"],
  "channels": ["dr1", "dr2", "tv2", "..."],
  "theme": "light",
  "textScale": 2.0,
  "layout": "big",
  "readOnChange": true
}
```

Siden læser kun `config.json`, aldrig YAML-filen.
