import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lavRapport } from '../../scripts/report-health.mjs';

const sund = { state: 'sund', channelCount: 45, freshCount: 45, staleChannels: [] };

test('ingen rapport, når alt er i orden', () => {
  assert.equal(lavRapport({ konfigFejl: null, health: sund, byggetFejlede: false }), null);
});

test('konfigurationsfejl kommer med i rapporten', () => {
  const r = lavRapport({ konfigFejl: 'tema: "blå" er ikke gyldig.', health: null, byggetFejlede: true });
  assert.match(r, /Fejl i konfigurationen/);
  assert.match(r, /tema: "blå"/);
});

test('forældede kanaler listes med navn og tidspunkt', () => {
  const health = {
    state: 'delvist-forældet', channelCount: 45, freshCount: 44,
    staleChannels: [{ id: 'ndr', name: 'NDR', fetchedAt: '2026-12-24T03:17:00Z' }],
  };
  const r = lavRapport({ konfigFejl: null, health, byggetFejlede: false }, 'https://example.test/run');
  assert.match(r, /44 af 45 kanaler/);
  assert.match(r, /\| NDR \(`ndr`\) \| 24\. dec\. 2026/);
  assert.match(r, /\[Se kørslen\]\(https:\/\/example\.test\/run\)/);
});

test('kørsel, der fejler uden rapportfiler, giver en rapport', () => {
  assert.match(lavRapport({ konfigFejl: null, health: null, byggetFejlede: true }), /Kørslen fejlede/);
});
