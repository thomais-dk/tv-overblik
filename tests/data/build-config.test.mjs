import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildConfig, ConfigError } from '../../scripts/build-config.mjs';
import { parseChannels } from '../../scripts/lib/channels.mjs';

const fixture = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');
const channelIds = parseChannels(fixture('channels.xml')).map((c) => c.id);

function fejlFor(name) {
  try {
    buildConfig(fixture(name), channelIds);
  } catch (err) {
    assert.ok(err instanceof ConfigError, `forventede ConfigError, fik ${err}`);
    return err.message;
  }
  assert.fail(`${name} burde være afvist`);
}

test('gyldig fil giver config.json som i contracts/config.md', () => {
  const { config, warnings } = buildConfig(fixture('config-valid.yaml'), channelIds);
  assert.deepEqual(config, {
    version: 1,
    favorites: ['tv2', 'dr1'],
    channels: ['dr1', 'dr2', 'tv2', 'tv3'],
    theme: 'dark',
    textScale: 1.2,
    layout: 'list',
    readOnChange: false,
  });
  assert.deepEqual(warnings, []);
});

test('Kanalliste.favorites: ukendt id afvises med dansk besked', () => {
  const msg = fejlFor('config-ukendt-id.yaml');
  assert.match(msg, /mine_kanaler/);
  assert.match(msg, /"tv2-kosmopol" findes ikke i alle_kanaler/);
});

test('Kanalliste.channels: dublet afvises', () => {
  const msg = fejlFor('config-dublet.yaml');
  assert.match(msg, /alle_kanaler/);
  assert.match(msg, /"dr1" står flere gange/);
});

test('Kanalliste.channels: id skal findes i data/channels.xml', () => {
  const msg = fejlFor('config-ikke-i-kanalliste.yaml');
  assert.match(msg, /alle_kanaler: "tv2-kosmopol" findes ikke i data\/channels\.xml/);
});

test('Kanalliste.theme: kun lys eller mørk', () => {
  const msg = fejlFor('config-tema.yaml');
  assert.match(msg, /tema/);
  assert.match(msg, /"blå"/);
  assert.match(msg, /"lys" eller "mørk"/);
});

test('Kanalliste.textScale: 0,8-1,6', () => {
  const msg = fejlFor('config-skrift.yaml');
  assert.match(msg, /skriftstoerrelse/);
  assert.match(msg, /0\.8 og 3\.0/);
});

test('ugyldig YAML giver en læsbar fejl', () => {
  const msg = fejlFor('config-syntaks.yaml');
  assert.match(msg, /kan ikke læses/i);
});

test('ukendt felt giver kun en advarsel', () => {
  const { config, warnings } = buildConfig(fixture('config-ukendt-felt.yaml'), channelIds);
  assert.equal(config.theme, 'light');
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /farve/);
});

test('Kanalliste.favorites: højst 10', () => {
  const yaml = `mine_kanaler: [${Array(11).fill('dr1').map((x, i) => (i ? `k${i}` : x)).join(', ')}]\ntema: lys\nskriftstoerrelse: 1\nalle_kanaler: [dr1]\n`;
  assert.throws(() => buildConfig(yaml, channelIds), /højst have 10 kanaler/);
});

test('channels.xml læses med navne og entiteter', () => {
  const channels = parseChannels(fixture('channels.xml'));
  assert.equal(channels.length, 6);
  assert.deepEqual(channels.at(-1), { id: '6eren', name: "6'eren" });
});

// User Story 6: stor visning
const basis = 'mine_kanaler: [dr1]\ntema: lys\nalle_kanaler: [dr1, dr2]\n';

test('Kanalliste.textScale: op til 3.0 er tilladt, 3.1 afvises', () => {
  assert.equal(buildConfig(basis + 'skriftstoerrelse: 3.0\n', channelIds).config.textScale, 3);
  assert.throws(() => buildConfig(basis + 'skriftstoerrelse: 3.1\n', channelIds), /mellem 0\.8 og 3\.0/);
});

test('visning og laes_op_ved_skift giver layout og readOnChange', () => {
  const { config } = buildConfig(basis + 'skriftstoerrelse: 2\nvisning: stor\nlaes_op_ved_skift: ja\n', channelIds);
  assert.equal(config.layout, 'big');
  assert.equal(config.readOnChange, true);
});

test('uden visning og laes_op_ved_skift bruges liste og nej', () => {
  const { config, warnings } = buildConfig(basis + 'skriftstoerrelse: 1\n', channelIds);
  assert.equal(config.layout, 'list');
  assert.equal(config.readOnChange, false);
  assert.deepEqual(warnings, []);
});

test('ugyldig visning og laes_op_ved_skift afvises på dansk', () => {
  assert.throws(() => buildConfig(basis + 'skriftstoerrelse: 1\nvisning: kæmpe\n', channelIds), /visning: "kæmpe".*"stor" eller "liste"/);
  assert.throws(() => buildConfig(basis + 'skriftstoerrelse: 1\nlaes_op_ved_skift: måske\n', channelIds), /laes_op_ved_skift: "måske".*ja eller nej/);
});
