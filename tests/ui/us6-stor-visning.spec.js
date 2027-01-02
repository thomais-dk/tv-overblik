// User Story 6: Stor visning med én kanal ad gangen (spec.md, P1, tilføjet 2027-01-02)
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { aabn, tale } from './helpers.js';

const basis = JSON.parse(readFileSync(new URL('./fixtures/config.json', import.meta.url), 'utf8'));
const stor = (ekstra = {}) => ({ ...basis, layout: 'big', readOnChange: false, textScale: 2, ...ekstra });

const flade = (page) => page.locator('button.stor-flade');

test.describe('US6: Stor visning', () => {
  test('accepttest 1: én kanal alene på skærmen med navn, titel og sluttid', async ({ page }) => {
    await aabn(page, { config: stor() });
    await expect(page.locator('article.kanal')).toHaveCount(0);
    await expect(flade(page)).toHaveCount(1);
    await expect(flade(page).locator('.kanal-navn')).toHaveText('TV 2');
    await expect(flade(page).locator('.titel')).toHaveText('Vild med dans');
    await expect(flade(page).locator('.tid')).toHaveText('slutter 21.00');
    await expect(flade(page).locator('.placering')).toHaveText('1 / 3');
  });

  test('accepttest 2: tryk hvor som helst på kanalen læser den op, nyt tryk stopper', async ({ page }) => {
    await aabn(page, { config: stor() });
    await expect(flade(page)).toHaveAttribute('aria-label', 'Læs op: TV 2');
    const boks = await flade(page).boundingBox();
    await page.mouse.click(boks.x + boks.width * 0.8, boks.y + boks.height * 0.2);
    expect((await tale(page))[0].text).toBe('TV 2. Nu: Vild med dans. Slutter klokken 21 nul nul.');
    await expect(flade(page)).toHaveAttribute('aria-label', 'Stop oplæsning');
    await flade(page).click();
    expect(await page.evaluate(() => window.__annulleret)).toBeGreaterThan(0);
    await expect(flade(page)).toHaveAttribute('aria-label', 'Læs op: TV 2');
  });

  test('accepttest 3: "Næste" og "Forrige" skifter kanal og går rundt', async ({ page }) => {
    await aabn(page, { config: stor() });
    const navn = flade(page).locator('.kanal-navn');
    await page.getByRole('button', { name: 'Næste kanal' }).click();
    await expect(navn).toHaveText('DR1');
    await expect(flade(page).locator('.placering')).toHaveText('2 / 3');
    await page.getByRole('button', { name: 'Næste kanal' }).click();
    await expect(navn).toHaveText('Kanal 4');
    await page.getByRole('button', { name: 'Næste kanal' }).click();
    await expect(navn).toHaveText('TV 2');
    await page.getByRole('button', { name: 'Forrige kanal' }).click();
    await expect(navn).toHaveText('Kanal 4');
  });

  test('accepttest 4: med readOnChange læses den nye kanal op ved skift', async ({ page }) => {
    await aabn(page, { config: stor({ readOnChange: true }) });
    await page.getByRole('button', { name: 'Næste kanal' }).click();
    expect((await tale(page)).at(-1).text).toBe('DR1. Nu: Aftenshowet. Slutter klokken 20 nul nul.');
  });

  test('uden readOnChange læses intet op ved skift', async ({ page }) => {
    await aabn(page, { config: stor() });
    await page.getByRole('button', { name: 'Næste kanal' }).click();
    expect(await tale(page)).toEqual([]);
  });

  test('accepttest 5: lang tekst ombrydes, og knapperne forbliver synlige', async ({ page }) => {
    await aabn(page, { config: stor({ textScale: 3, favorites: ['dr2', 'dr1'] }) });
    await expect(flade(page).locator('.titel')).toContainText('En meget lang titel');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.setViewportSize({ width: 810, height: 1080 });
    const bund = await page.locator('.stor-navigation').boundingBox();
    expect(bund.y + bund.height).toBeLessThanOrEqual(1080 + 1);
  });

  for (const [retning, viewport] of [['stående', { width: 810, height: 1080 }], ['liggende', { width: 1080, height: 810 }]]) {
    test(`${retning}: kanal, titel og sluttid står over knapperne ved skriftstørrelse 2.0`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await aabn(page, { config: stor({ favorites: ['dr1', 'tv2'] }) });
      const tid = await flade(page).locator('.tid').boundingBox();
      const nav = await page.locator('.stor-navigation').boundingBox();
      expect(tid.y + tid.height).toBeLessThanOrEqual(nav.y);
    });
  }

  test('"Forrige" og "Næste" er hver mindst halv bredde og 160 px høje', async ({ page }) => {
    await aabn(page, { config: stor() });
    const bredde = await page.evaluate(() => window.innerWidth);
    for (const navn of ['Forrige kanal', 'Næste kanal']) {
      const b = await page.getByRole('button', { name: navn }).boundingBox();
      expect(b.height).toBeGreaterThanOrEqual(160);
      expect(b.width).toBeGreaterThanOrEqual(bredde / 2 - 40);
    }
  });

  test('topbjælken skaleres ikke med skriftstørrelsen', async ({ page }) => {
    await aabn(page, { config: stor({ textScale: 3 }) });
    const str = await page.$eval('#knap-nu', (e) => parseFloat(getComputedStyle(e).fontSize));
    expect(str).toBeLessThanOrEqual(59);
    const titel = await flade(page).locator('.titel').evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
    expect(titel).toBeGreaterThanOrEqual(59 * 3 * 1.2);
  });

  test('skift til alle kanaler nulstiller til første kanal, og "Læs alle op" er skjult', async ({ page }) => {
    await aabn(page, { config: stor() });
    await page.getByRole('button', { name: 'Næste kanal' }).click();
    await page.getByRole('button', { name: 'Vis alle kanaler' }).click();
    await expect(flade(page).locator('.kanal-navn')).toHaveText('DR1');
    await expect(flade(page).locator('.placering')).toHaveText('1 / 7');
    await expect(page.locator('#knap-laes-alle')).toBeHidden();
  });

  test('"Senere" viser de næste programmer for kanalen', async ({ page }) => {
    await aabn(page, { config: stor({ favorites: ['dr1'] }) });
    await page.getByRole('button', { name: 'Vis hvad der kommer senere i dag' }).click();
    const linjer = await flade(page).locator('.senere-liste .linje').allTextContents();
    expect(linjer).toEqual(['20.00 Matador', '21.00 Kriminalkommissær Barnaby', '22.30 Deadline']);
    await expect(page.locator('.stor-navigation')).toBeHidden();
  });

  test('axe uden fejl ved skriftstørrelse 3.0 i begge temaer', async ({ page }) => {
    for (const theme of ['light', 'dark']) {
      await aabn(page, { config: stor({ textScale: 3, theme }) });
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag2aaa', 'wcag21aa', 'wcag22aa']).analyze();
      expect(r.violations.map((v) => v.id)).toEqual([]);
    }
  });
});
