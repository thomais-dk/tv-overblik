// User Story 4: Se hvad der kommer senere i dag (spec.md, P2)
import { test, expect } from '@playwright/test';
import { aabn, kanalRaekke, tale } from './helpers.js';

test.describe('US4: Senere i dag', () => {
  test('accepttest 1: "Senere" viser de næste 3 programmer i tidsorden', async ({ page }) => {
    await aabn(page);
    await page.getByRole('button', { name: 'Vis hvad der kommer senere i dag' }).click();
    const linjer = await kanalRaekke(page, 'DR1').locator('.senere-liste li').allTextContents();
    expect(linjer).toEqual(['20.00 Matador', '21.00 Kriminalkommissær Barnaby', '22.30 Deadline']);
    await expect(page.locator('#knap-senere')).toHaveAttribute('aria-pressed', 'true');
  });

  test('accepttest 2: "Nu" fører tilbage til visningen af nu', async ({ page }) => {
    await aabn(page);
    await page.getByRole('button', { name: 'Vis hvad der kommer senere i dag' }).click();
    await page.getByRole('button', { name: 'Vis hvad der er i fjernsynet nu' }).click();
    await expect(kanalRaekke(page, 'DR1').locator('.titel')).toHaveText('Aftenshowet');
    await expect(page.locator('#knap-nu')).toHaveAttribute('aria-pressed', 'true');
  });

  test('oplæsning i "Senere" læser de næste programmer', async ({ page }) => {
    await aabn(page);
    await page.getByRole('button', { name: 'Vis hvad der kommer senere i dag' }).click();
    await kanalRaekke(page, 'TV 2').getByRole('button', { name: 'Læs op: TV 2' }).click();
    expect((await tale(page))[0].text).toBe('TV 2. Senere: Klokken 21 nul nul: Nyhederne.');
  });

  test('kanal uden kommende programmer viser "Ingen oplysninger"', async ({ page }) => {
    await aabn(page);
    await page.getByRole('button', { name: 'Vis hvad der kommer senere i dag' }).click();
    await expect(kanalRaekke(page, 'Kanal 4').locator('.ingen-data')).toHaveText('Ingen oplysninger');
  });
});
