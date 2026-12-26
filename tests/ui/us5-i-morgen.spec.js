// User Story 5: Se hvad der kommer de næste dage (spec.md, P3)
import { test, expect } from '@playwright/test';
import { aabn, kanalRaekke } from './helpers.js';

test.describe('US5: I morgen', () => {
  test('"I morgen" vises kun i "Senere"', async ({ page }) => {
    await aabn(page);
    await expect(page.locator('#knap-i-morgen')).toBeHidden();
    await page.getByRole('button', { name: 'Vis hvad der kommer senere i dag' }).click();
    await expect(page.getByRole('button', { name: 'Vis programmerne for i morgen' })).toBeVisible();
  });

  test('accepttest 1: viser programmerne for i morgen i tidsorden', async ({ page }) => {
    await aabn(page);
    await page.getByRole('button', { name: 'Vis hvad der kommer senere i dag' }).click();
    await page.getByRole('button', { name: 'Vis programmerne for i morgen' }).click();
    await expect(page.locator('.dag-overskrift')).toHaveText('I morgen, søndag 27. december');
    const linjer = await kanalRaekke(page, 'DR1').locator('.senere-liste li').allTextContents();
    expect(linjer).toEqual(['06.00 Morgenhyrderne', '20.00 Søndagsfilm']);
  });

  test('"Nu" fører tilbage til i dag', async ({ page }) => {
    await aabn(page);
    await page.getByRole('button', { name: 'Vis hvad der kommer senere i dag' }).click();
    await page.getByRole('button', { name: 'Vis programmerne for i morgen' }).click();
    await page.getByRole('button', { name: 'Vis hvad der er i fjernsynet nu' }).click();
    await expect(kanalRaekke(page, 'DR1').locator('.titel')).toHaveText('Aftenshowet');
    await expect(page.locator('#knap-i-morgen')).toBeHidden();
  });
});
