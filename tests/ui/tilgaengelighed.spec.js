// Tilgængelighed (constitution princip I, research.md R7): axe med AAA-kontrast,
// knapstørrelser, tekststørrelse og ingen vandret rulning, i begge temaer og alle visninger.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { aabn } from './helpers.js';

const config = JSON.parse(readFileSync(new URL('./fixtures/config.json', import.meta.url), 'utf8'));

const VISNINGER = [
  { navn: 'nu', klik: [] },
  { navn: 'alle kanaler', klik: ['Vis alle kanaler'] },
  { navn: 'senere', klik: ['Vis hvad der kommer senere i dag'] },
  { navn: 'i morgen', klik: ['Vis hvad der kommer senere i dag', 'Vis programmerne for i morgen'] },
];

for (const theme of ['light', 'dark']) {
  for (const v of VISNINGER) {
    test(`${theme} tema, ${v.navn}: axe WCAG 2.2 AAA uden fejl`, async ({ page }) => {
      await aabn(page, { config: { ...config, theme } });
      for (const navn of v.klik) await page.getByRole('button', { name: navn }).click();
      const resultat = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag2aaa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(resultat.violations.map((x) => `${x.id}: ${x.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
    });
  }
}

test('alle synlige knapper er mindst 104 × 104 px (2 × 2 cm på iPad)', async ({ page }) => {
  await aabn(page);
  await page.getByRole('button', { name: 'Vis hvad der kommer senere i dag' }).click();
  await page.getByRole('button', { name: 'Vis hvad der er i fjernsynet nu' }).click();
  const for_smaa = await page.$$eval('button:not(.titel)', (knapper) =>
    knapper
      .filter((k) => k.offsetParent !== null)
      .map((k) => ({ tekst: k.textContent.trim(), w: k.getBoundingClientRect().width, h: k.getBoundingClientRect().height }))
      .filter((k) => k.w < 104 || k.h < 104));
  expect(for_smaa).toEqual([]);
});

test('brødtekst er mindst 59 px ved skriftstørrelse 1.0, og skalaen virker', async ({ page }) => {
  await aabn(page);
  const stoerrelse = () => page.$eval('.kanal .tid', (e) => parseFloat(getComputedStyle(e).fontSize));
  expect(await stoerrelse()).toBeGreaterThanOrEqual(59);
  await aabn(page, { config: { ...config, textScale: 1.4 } });
  expect(await stoerrelse()).toBeGreaterThanOrEqual(82);
});

test('ingen vandret rulning i alle kanaler, stående og liggende', async ({ page }) => {
  for (const viewport of [{ width: 810, height: 1080 }, { width: 1080, height: 810 }]) {
    await page.setViewportSize(viewport);
    await aabn(page);
    await page.getByRole('button', { name: 'Vis alle kanaler' }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
});

test('højst 5 kanaler pr. skærm (FR-003)', async ({ page }) => {
  await aabn(page);
  await page.getByRole('button', { name: 'Vis alle kanaler' }).click();
  const synlige = await page.$$eval('article.kanal', (rækker) =>
    rækker.filter((r) => {
      const b = r.getBoundingClientRect();
      return b.top >= 0 && b.bottom <= window.innerHeight;
    }).length);
  expect(synlige).toBeLessThanOrEqual(5);
});
