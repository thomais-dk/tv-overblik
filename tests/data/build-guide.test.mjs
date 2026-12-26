import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildGuide, validateGuide } from '../../scripts/build-guide.mjs';
import { parseChannels } from '../../scripts/lib/channels.mjs';

const fixture = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');
const json = (name) => JSON.parse(fixture(name));

const NOW = new Date('2026-12-26T17:00:00Z');
const channels = parseChannels(fixture('channels.xml'));

function byg(overrides = {}) {
  return buildGuide({
    epg: json('epg-output.json'),
    previous: json('previous-guide.json'),
    channels,
    now: NOW,
    ...overrides,
  });
}
const kanal = (guide, id) => guide.channels.find((c) => c.id === id);

test('Programoversigt: version, generatedAt og alle kanaler fra channels.xml', () => {
  const { guide } = byg();
  assert.equal(guide.version, 1);
  assert.equal(guide.generatedAt, NOW.toISOString());
  assert.deepEqual(guide.channels.map((c) => c.id), ['dr1', 'dr2', 'tv2', 'tv3', 'kanal4', '6eren']);
  assert.equal(kanal(guide, '6eren').name, "6'eren");
});

test('outputtet validerer mod contracts/guide.schema.json', () => {
  const { guide } = byg();
  assert.deepEqual(validateGuide(guide), []);
});

test('regel 1: uden forrige guide startes tomt', () => {
  const { guide } = byg({ previous: null });
  assert.equal(kanal(guide, 'tv3').programs.length, 0);
  assert.equal(kanal(guide, 'tv3').fetchedAt, null);
});

test('regel 2: nye programmer erstatter fra første nye start, fetchedAt = nu', () => {
  const dr1 = kanal(byg().guide, 'dr1');
  const titler = dr1.programs.map((p) => p.title);
  // "Eftermiddag" (15:30-16:30Z) sluttede 30 min før nu og står før første nye start (16:30Z): beholdes.
  assert.deepEqual(titler, ['Eftermiddag', 'TV-Avisen', 'Aftenshowet', 'Film uden sluttid']);
  assert.ok(!titler.includes('Erstattes'));
  assert.equal(dr1.fetchedAt, NOW.toISOString());
});

test('regel 3: kanal uden nye programmer beholder gamle programmer og fetchedAt', () => {
  const tv3 = kanal(byg().guide, 'tv3');
  assert.deepEqual(tv3.programs.map((p) => p.title), ['Paradise Hotel']);
  assert.equal(tv3.fetchedAt, '2026-12-26T05:00:00.000Z');
});

test('regel 4: programmer der sluttede mere end 1 time før generatedAt fjernes', () => {
  const { guide } = byg();
  assert.ok(!kanal(guide, 'dr1').programs.some((p) => p.title === 'Gammel morgen'));
  assert.equal(kanal(guide, 'kanal4').programs.length, 0);
});

test('regel 5: sorteret efter start, dubletter med samme start fjernes', () => {
  const dr2 = kanal(byg().guide, 'dr2');
  assert.deepEqual(dr2.programs.map((p) => p.title), ['Dokumentar']);
  const starts = kanal(byg().guide, 'dr1').programs.map((p) => p.start);
  assert.deepEqual([...starts].sort(), starts);
});

test('Program.title: trimmes, og programmer uden titel droppes', () => {
  const dr1 = kanal(byg().guide, 'dr1');
  assert.ok(dr1.programs.some((p) => p.title === 'Aftenshowet'));
  assert.equal(dr1.programs.filter((p) => p.start === '2026-12-26T18:30:00.000Z').length, 0);
});

test('Program.stop: manglende sluttid bliver null', () => {
  const film = kanal(byg().guide, 'dr1').programs.find((p) => p.title === 'Film uden sluttid');
  assert.equal(film.stop, null);
});

test('Program.description: højst 500 tegn, afkortet ved ordskifte med …', () => {
  const film = kanal(byg().guide, 'dr1').programs.find((p) => p.title === 'Film uden sluttid');
  assert.ok(film.description.length <= 500);
  assert.ok(film.description.endsWith('…'));
  assert.ok(!film.description.endsWith(' …'));
  const show = kanal(byg().guide, 'dr1').programs.find((p) => p.title === 'Aftenshowet');
  assert.equal(show.description, 'Live fra København.');
});

test('programmer for kanaler, der ikke er i channels.xml, ignoreres', () => {
  const { guide } = byg();
  assert.ok(!guide.channels.some((c) => c.id === 'ukendt'));
});

test('sundhed: delvist forældet, når nogle kanaler ikke er hentet inden for 24 timer', () => {
  const { health } = byg();
  assert.equal(health.state, 'delvist-forældet');
  assert.deepEqual(health.staleChannels.map((c) => c.id).sort(), ['6eren', 'kanal4']);
});

test('sundhed: sund, når alle kanaler er hentet inden for 24 timer', () => {
  const few = channels.filter((c) => ['dr1', 'dr2', 'tv2'].includes(c.id));
  const { health } = byg({ channels: few });
  assert.equal(health.state, 'sund');
  assert.deepEqual(health.staleChannels, []);
});

test('sundhed: forældet, når ingen kanal er hentet inden for 24 timer', () => {
  const { health } = byg({ epg: { channels: [], programs: [] }, now: new Date('2026-12-28T12:00:00Z') });
  assert.equal(health.state, 'forældet');
});
