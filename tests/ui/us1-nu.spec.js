// User Story 1: Se hvad der vises nu (spec.md, P1)
import { test, expect } from '@playwright/test';
import { aabn, kanalRaekke, NU } from './helpers.js';

test.describe('US1: Se hvad der vises nu', () => {
  test('accepttest 1: viser kanal, titel og sluttidspunkt for det, der vises nu', async ({ page }) => {
    await aabn(page);
    const dr1 = kanalRaekke(page, 'DR1');
    await expect(dr1.locator('.titel')).toHaveText('Aftenshowet');
    await expect(dr1.locator('.tid')).toHaveText('slutter 20.00');
  });

  test('program uden sluttid slutter, når det næste begynder', async ({ page }) => {
    await aabn(page);
    const tv2 = kanalRaekke(page, 'TV 2');
    await expect(tv2.locator('.titel')).toHaveText('Vild med dans');
    await expect(tv2.locator('.tid')).toHaveText('slutter 21.00');
  });

  test('accepttest 2: visningen opdateres af sig selv, når et program slutter', async ({ page }) => {
    await aabn(page);
    const dr1 = kanalRaekke(page, 'DR1');
    await expect(dr1.locator('.titel')).toHaveText('Aftenshowet');
    await page.clock.runFor('21:00'); // forbi 20.00
    await expect(dr1.locator('.titel')).toHaveText('Matador');
    await expect(dr1.locator('.tid')).toHaveText('slutter 21.00');
  });

  test('kanal uden programdata viser "Ingen oplysninger" i stedet for at forsvinde', async ({ page }) => {
    await aabn(page);
    await expect(kanalRaekke(page, 'Kanal 4').locator('.ingen-data')).toHaveText('Ingen oplysninger');
  });

  test('en meget lang titel ombrydes uden vandret rulning', async ({ page }) => {
    await aabn(page);
    await page.getByRole('button', { name: 'Vis alle kanaler' }).click();
    await expect(kanalRaekke(page, 'DR2').locator('.titel')).toContainText('En meget lang titel');
    const vandret = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(vandret).toBe(false);
  });

  test('skifter dag ved midnat', async ({ page }) => {
    await aabn(page, { nu: new Date('2026-12-26T22:58:00.000Z') }); // 23.58
    await page.clock.runFor('05:00');
    await page.clock.runFor('06:00:00'); // 06.03 søndag
    await expect(kanalRaekke(page, 'DR1').locator('.titel')).toHaveText('Morgenhyrderne');
  });

  test('tryk på titlen viser og skjuler beskrivelsen', async ({ page }) => {
    await aabn(page);
    const titel = kanalRaekke(page, 'DR1').locator('.titel');
    await expect(titel).toHaveAttribute('aria-expanded', 'false');
    await titel.click();
    await expect(titel).toHaveAttribute('aria-expanded', 'true');
    await expect(kanalRaekke(page, 'DR1').locator('.beskrivelse')).toHaveText('Live fra København med aftenens gæster.');
    await titel.click();
    await expect(kanalRaekke(page, 'DR1').locator('.beskrivelse')).toHaveCount(0);
  });

  test('advarsel, når data er mere end 24 timer gamle', async ({ page }) => {
    await aabn(page, { nu: new Date(NU.getTime() + 25 * 3600 * 1000) });
    await expect(page.locator('#besked')).toContainText('Oplysningerne kan være forældede. Senest opdateret');
    await expect(page.locator('#besked')).toContainText('kl. 16.17');
  });

  test('besked uden internetforbindelse, når data kommer fra cache', async ({ page }) => {
    await aabn(page, { fraCache: true });
    await expect(page.locator('#besked')).toHaveText('Ingen forbindelse. Viser de senest hentede programmer.');
    await expect(kanalRaekke(page, 'DR1').locator('.titel')).toHaveText('Aftenshowet');
  });

  test('besked, når programoversigten slet ikke kan hentes', async ({ page }) => {
    await aabn(page, { guideStatus: 503 });
    await expect(page.locator('#besked')).toHaveText('Programoversigten kunne ikke hentes. Prøv igen senere.');
  });

  test('ingen besked, når data er friske', async ({ page }) => {
    await aabn(page);
    await expect(page.locator('#besked')).toBeEmpty();
  });
});
