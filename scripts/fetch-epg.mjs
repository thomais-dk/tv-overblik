// Henter programdata med iptv-org/epg (klonet i .epg/) for kanalerne i data/channels.xml.
// En fejl i én kilde stopper ikke hentningen. Scriptet fejler kun, hvis der slet ikke
// kommer en epg-output.json (research.md R1 og R4).

import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const epgDir = resolve(process.env.EPG_DIR ?? '.epg');
const channels = resolve('data/channels.xml');
const jsonOut = resolve('epg-output.json');
const xmlOut = resolve('guide.xml');

if (!existsSync(resolve(epgDir, 'package.json'))) {
  console.error(`iptv-org/epg findes ikke i ${epgDir}. Klon den først (se .github/workflows/opdater-og-udgiv.yml).`);
  process.exit(1);
}

rmSync(jsonOut, { force: true });

const args = [
  '-r', '@swc-node/register',
  'scripts/commands/epg/grab.ts',
  `--channels=${channels}`,
  `--output=${xmlOut}`,
  `--json=${jsonOut}`,
  '--days=2',
  '--maxConnections=2',
  '--delay=1000',
  '--timeout=30000',
];

console.log(`Henter programdata: node ${args.join(' ')}`);
const result = spawnSync('node', args, { cwd: epgDir, stdio: 'inherit', env: process.env });

if (result.status !== 0) {
  console.warn(`Hentningen sluttede med kode ${result.status}. Fortsætter med det, der blev hentet.`);
}

if (!existsSync(jsonOut)) {
  console.error('Ingen epg-output.json blev skrevet. Hentningen fejlede helt.');
  process.exit(1);
}

const epg = JSON.parse(readFileSync(jsonOut, 'utf8'));
const perKanal = new Map();
for (const p of epg.programs ?? []) perKanal.set(p.channel, (perKanal.get(p.channel) ?? 0) + 1);
console.log(`Hentet ${epg.programs?.length ?? 0} programmer for ${perKanal.size} kanaler.`);
