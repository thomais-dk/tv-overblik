// User Story 2: Få det læst højt (spec.md, P1)
import { test, expect } from '@playwright/test';
import { aabn, kanalRaekke, tale } from './helpers.js';

test.describe('US2: Oplæsning', () => {
  test('accepttest 1: kanal, titel og tidspunkt læses op på dansk', async ({ page }) => {
    await aabn(page);
    await kanalRaekke(page, 'DR1').getByRole('button', { name: 'Læs op: DR1' }).click();
    const [u] = await tale(page);
    expect(u.text).toBe('DR1. Nu: Aftenshowet. Slutter klokken 20 nul nul.');
    expect(u.lang).toBe('da-DK');
    expect(u.voice).toBe('Sara');
  });

  test('accepttest 2: et nyt tryk stopper oplæsningen', async ({ page }) => {
    await aabn(page);
    const raekke = kanalRaekke(page, 'DR1');
    await raekke.getByRole('button', { name: 'Læs op: DR1' }).click();
    const stopKnap = raekke.getByRole('button', { name: 'Stop oplæsning' });
    await expect(stopKnap).toHaveText('⏹');
    await stopKnap.click();
    expect(await page.evaluate(() => window.__annulleret)).toBeGreaterThan(0);
    await expect(raekke.getByRole('button', { name: 'Læs op: DR1' })).toHaveText('🔊');
  });

  test('knappen skifter tilbage, når oplæsningen er færdig', async ({ page }) => {
    await aabn(page);
    const raekke = kanalRaekke(page, 'TV 2');
    await raekke.getByRole('button', { name: 'Læs op: TV 2' }).click();
    await expect(raekke.getByRole('button', { name: 'Stop oplæsning' })).toBeVisible();
    await page.evaluate(() => window.speechSynthesis.__afslut());
    await expect(raekke.getByRole('button', { name: 'Læs op: TV 2' })).toBeVisible();
  });

  test('kanal uden data læses op som "Ingen oplysninger"', async ({ page }) => {
    await aabn(page);
    await kanalRaekke(page, 'Kanal 4').getByRole('button', { name: 'Læs op: Kanal 4' }).click();
    expect((await tale(page))[0].text).toBe('Kanal 4. Ingen oplysninger.');
  });

  test('"Læs alle op" læser rækkerne i rækkefølge (FR-011)', async ({ page }) => {
    await aabn(page);
    await page.getByRole('button', { name: 'Læs alle op, alle programmer på skærmen' }).click();
    const tekster = (await tale(page)).map((u) => u.text);
    expect(tekster).toEqual([
      'TV 2. Nu: Vild med dans. Slutter klokken 21 nul nul.',
      'DR1. Nu: Aftenshowet. Slutter klokken 20 nul nul.',
      'Kanal 4. Ingen oplysninger.',
    ]);
    await expect(page.locator('#knap-laes-alle')).toHaveText('Stop oplæsning');
  });

  test('uden dansk stemme er knapperne deaktiverede med "Dansk stemme mangler"', async ({ page }) => {
    await aabn(page, { stemmer: [{ name: 'Samantha', lang: 'en-US' }] });
    const knap = kanalRaekke(page, 'DR1').locator('button.laes-op');
    await expect(knap).toBeDisabled();
    await expect(knap).toHaveText('Dansk stemme mangler');
    await expect(page.locator('#knap-laes-alle')).toBeDisabled();
  });

  test('tidspunkter med nul læses som ord', async ({ page }) => {
    await aabn(page);
    await page.getByRole('button', { name: 'Vis alle kanaler' }).click();
    await kanalRaekke(page, 'DR2').getByRole('button', { name: 'Læs op: DR2' }).click();
    expect((await tale(page))[0].text).toContain('Slutter klokken 20 15.');
  });
});
