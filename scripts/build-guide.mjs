// Fletter nye programdata fra iptv-org/epg med den forrige guide og skriver
// site/data/guide.json og health.json.
// Format: specs/001-tv-overblik/contracts/guide.schema.json
// Regler: data-model.md (Kanal.*, Program.*, Programoversigt.*, fletteregler, sundhed)

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { parseChannels } from './lib/channels.mjs';

const TIME = 60 * 60 * 1000;
const MAX_BESKRIVELSE = 500;

const schema = JSON.parse(
  readFileSync(new URL('../specs/001-tv-overblik/contracts/guide.schema.json', import.meta.url), 'utf8'),
);
const ajv = new Ajv({ allErrors: true });
addFormats(ajv);
const validate = ajv.compile(schema);

export function validateGuide(guide) {
  return validate(guide) ? [] : validate.errors.map((e) => `${e.instancePath || '/'} ${e.message}`);
}

function iso(ms) {
  return new Date(ms).toISOString();
}

// Program.description: højst 500 tegn, afkortet ved et ordskifte med "…"
export function afkort(tekst) {
  if (!tekst) return null;
  const ren = tekst.replace(/\s+/g, ' ').trim();
  if (!ren) return null;
  if (ren.length <= MAX_BESKRIVELSE) return ren;
  const del = ren.slice(0, MAX_BESKRIVELSE - 1);
  const sidsteMellemrum = del.lastIndexOf(' ');
  const kort = (sidsteMellemrum > MAX_BESKRIVELSE / 2 ? del.slice(0, sidsteMellemrum) : del).trimEnd();
  return kort + '…';
}

// Omsætter ét program fra iptv-org/epg's JSON (start/stop i ms, titles[].value) til vores format.
function fraEpg(p) {
  const title = (p.titles?.[0]?.value ?? '').trim();
  if (!title || !p.start) return null;
  const stop = p.stop && p.stop > p.start ? iso(p.stop) : null;
  return { title, start: iso(p.start), stop, description: afkort(p.descriptions?.[0]?.value) };
}

function ryd(programs, grænse) {
  const sorteret = [...programs].sort((a, b) => a.start.localeCompare(b.start));
  const set = new Set();
  return sorteret.filter((p, i) => {
    if (set.has(p.start)) return false;
    set.add(p.start);
    // Uden sluttid slutter programmet, når det næste starter.
    const slut = p.stop ?? sorteret[i + 1]?.start ?? null;
    return slut === null || Date.parse(slut) >= grænse;
  });
}

export function buildGuide({ epg, previous, channels, now = new Date() }) {
  const nu = now.getTime();
  const grænse = nu - TIME;
  const forrige = new Map((previous?.channels ?? []).map((c) => [c.id, c]));

  const nye = new Map();
  let droppet = 0;
  for (const p of epg?.programs ?? []) {
    const program = fraEpg(p);
    if (!program) {
      droppet++;
      continue;
    }
    if (!nye.has(p.channel)) nye.set(p.channel, []);
    nye.get(p.channel).push(program);
  }

  const result = channels.map(({ id, name }) => {
    const gammel = forrige.get(id);
    const friske = nye.get(id);
    let programs;
    let fetchedAt;
    if (friske?.length) {
      const førsteStart = friske.reduce((min, p) => (p.start < min ? p.start : min), friske[0].start);
      const beholdt = (gammel?.programs ?? []).filter((p) => p.start < førsteStart);
      programs = [...beholdt, ...friske];
      fetchedAt = iso(nu);
    } else {
      programs = gammel?.programs ?? [];
      fetchedAt = gammel?.fetchedAt ? iso(Date.parse(gammel.fetchedAt)) : null;
    }
    return { id, name, fetchedAt, programs: ryd(programs, grænse) };
  });

  const guide = { version: 1, generatedAt: iso(nu), channels: result };

  const staleChannels = result
    .filter((c) => !c.fetchedAt || nu - Date.parse(c.fetchedAt) > 24 * TIME)
    .map((c) => ({ id: c.id, name: c.name, fetchedAt: c.fetchedAt }));
  const state =
    staleChannels.length === 0 ? 'sund' : staleChannels.length === result.length ? 'forældet' : 'delvist-forældet';

  return {
    guide,
    health: {
      state,
      generatedAt: guide.generatedAt,
      channelCount: result.length,
      freshCount: result.length - staleChannels.length,
      staleChannels,
      droppedPrograms: droppet,
    },
  };
}

async function hentForrige(kilde) {
  if (!kilde) return null;
  try {
    if (/^https?:\/\//.test(kilde)) {
      const res = await fetch(kilde, { cache: 'no-store' });
      if (!res.ok) {
        console.warn(`Forrige guide ikke fundet (${res.status}). Starter tomt.`);
        return null;
      }
      return await res.json();
    }
    return JSON.parse(readFileSync(kilde, 'utf8'));
  } catch (err) {
    console.warn(`Forrige guide kunne ikke læses (${err.message}). Starter tomt.`);
    return null;
  }
}

// Kommandolinje: node scripts/build-guide.mjs [epg-output.json] [forrige guide: fil eller URL]
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [epgPath = 'epg-output.json', previousSource] = process.argv.slice(2);
  const outPath = 'site/data/guide.json';
  let epg = { channels: [], programs: [] };
  try {
    epg = JSON.parse(readFileSync(epgPath, 'utf8'));
  } catch (err) {
    console.warn(`Ingen nye programdata (${err.message}). Bruger kun forrige guide.`);
  }
  const previous = await hentForrige(previousSource);
  const channels = parseChannels(readFileSync('data/channels.xml', 'utf8'));
  const { guide, health } = buildGuide({ epg, previous, channels });
  const fejl = validateGuide(guide);
  if (fejl.length) {
    console.error('guide.json overholder ikke skemaet:\n' + fejl.join('\n'));
    process.exit(1);
  }
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, JSON.stringify(guide));
  writeFileSync('health.json', JSON.stringify(health, null, 2) + '\n');
  console.log(
    `guide.json: ${health.freshCount} af ${health.channelCount} kanaler friske, ` +
      `${guide.channels.reduce((n, c) => n + c.programs.length, 0)} programmer, tilstand "${health.state}".`,
  );
}
