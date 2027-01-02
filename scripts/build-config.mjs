// Validerer config/tv-overblik.yaml og skriver site/config.json.
// Regler og fejlbeskeder: specs/001-tv-overblik/contracts/config.md
// Felter: data-model.md Kanalliste.favorites, .channels, .theme, .textScale

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { parseChannels } from './lib/channels.mjs';

export class ConfigError extends Error {
  constructor(errors) {
    super(errors.join('\n'));
    this.name = 'ConfigError';
    this.errors = errors;
  }
}

const KENDTE_FELTER = ['mine_kanaler', 'alle_kanaler', 'tema', 'skriftstoerrelse', 'visning', 'laes_op_ved_skift'];
const VISNINGER = { stor: 'big', liste: 'list' };
const MAX_SKALA = 3.0;
const TEMAER = { lys: 'light', mørk: 'dark' };

function tjekListe(navn, værdi, { min, max }, fejl) {
  if (!Array.isArray(værdi)) {
    fejl.push(`${navn}: skal være en liste af kanal-id'er (en linje pr. kanal, der starter med "- ").`);
    return [];
  }
  const liste = værdi.map((v) => String(v).trim());
  if (liste.length < min) fejl.push(`${navn}: skal have mindst ${min} kanal.`);
  if (liste.length > max) fejl.push(`${navn}: må højst have ${max} kanaler, men har ${liste.length}.`);
  const set = new Set();
  for (const id of liste) {
    if (set.has(id)) fejl.push(`${navn}: "${id}" står flere gange. Hver kanal må kun stå én gang.`);
    set.add(id);
  }
  return liste;
}

export function buildConfig(yamlText, knownChannelIds) {
  let raw;
  try {
    raw = parse(yamlText);
  } catch (err) {
    throw new ConfigError([`Filen kan ikke læses som YAML: ${err.message.split('\n')[0]}`]);
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new ConfigError(['Filen kan ikke læses: den skal indeholde felterne mine_kanaler, tema, skriftstoerrelse og alle_kanaler.']);
  }

  const fejl = [];
  const warnings = [];
  const kendte = new Set(knownChannelIds);

  const channels = tjekListe('alle_kanaler', raw.alle_kanaler, { min: 1, max: 60 }, fejl);
  for (const id of new Set(channels)) {
    if (!kendte.has(id)) fejl.push(`alle_kanaler: "${id}" findes ikke i data/channels.xml.`);
  }

  const favorites = tjekListe('mine_kanaler', raw.mine_kanaler, { min: 1, max: 10 }, fejl);
  const iAlle = new Set(channels);
  for (const id of new Set(favorites)) {
    if (!iAlle.has(id)) fejl.push(`mine_kanaler: "${id}" findes ikke i alle_kanaler.`);
  }

  const tema = raw.tema === undefined ? undefined : String(raw.tema).trim();
  if (!(tema in TEMAER)) {
    fejl.push(`tema: "${tema ?? ''}" er ikke gyldig. Brug "lys" eller "mørk".`);
  }

  const skala = raw.skriftstoerrelse;
  if (typeof skala !== 'number' || Number.isNaN(skala) || skala < 0.8 || skala > MAX_SKALA) {
    fejl.push(`skriftstoerrelse: "${skala ?? ''}" er ikke gyldig. Brug et tal mellem 0.8 og 3.0, fx 2.0.`);
  }

  // User Story 6: stor visning (FR-019, FR-022)
  const visning = raw.visning === undefined ? 'liste' : String(raw.visning).trim();
  if (!(visning in VISNINGER)) {
    fejl.push(`visning: "${visning}" er ikke gyldig. Brug "stor" eller "liste".`);
  }
  const JA_NEJ = { ja: true, nej: false, true: true, false: false };
  const raaLaesOp = raw.laes_op_ved_skift === undefined ? 'nej' : String(raw.laes_op_ved_skift).trim().toLowerCase();
  const laesOp = JA_NEJ[raaLaesOp];
  if (laesOp === undefined) {
    fejl.push(`laes_op_ved_skift: "${raw.laes_op_ved_skift}" er ikke gyldig. Skriv ja eller nej.`);
  }

  for (const felt of Object.keys(raw)) {
    if (!KENDTE_FELTER.includes(felt)) warnings.push(`Ukendt felt "${felt}" ignoreres.`);
  }

  if (fejl.length) throw new ConfigError(fejl);

  return {
    config: {
      version: 1, favorites, channels, theme: TEMAER[tema], textScale: skala,
      layout: VISNINGER[visning], readOnChange: laesOp,
    },
    warnings,
  };
}

// Kommandolinje: node scripts/build-config.mjs [yaml] [channels.xml] [output]
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [yamlPath = 'config/tv-overblik.yaml', xmlPath = 'data/channels.xml', outPath = 'site/config.json'] =
    process.argv.slice(2);
  try {
    const ids = parseChannels(readFileSync(xmlPath, 'utf8')).map((c) => c.id);
    const { config, warnings } = buildConfig(readFileSync(yamlPath, 'utf8'), ids);
    warnings.forEach((w) => console.warn(`Advarsel: ${w}`));
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, JSON.stringify(config, null, 2) + '\n');
    console.log(`Konfiguration OK: ${config.favorites.length} af ${config.channels.length} kanaler i "Mine kanaler".`);
  } catch (err) {
    console.error(err instanceof ConfigError ? `Fejl i ${yamlPath}:\n${err.message}` : err);
    writeFileSync('config-error.txt', err.message + '\n');
    process.exit(1);
  }
}
