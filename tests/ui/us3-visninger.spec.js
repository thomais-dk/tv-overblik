// User Story 3: Lille og udvidet visning (spec.md, P1)
import { test, expect } from '@playwright/test';
import { aabn } from './helpers.js';

const navne = (page) => page.locator('article.kanal .kanal-navn').allTextContents();

test.describe('US3: Lille og udvidet visning', () => {
  test('accepttest 1: starter i den lille visning med favoritterne i rækkefølge', async ({ page }) => {
    await aabn(page);
    expect(await navne(page)).toEqual(['TV 2', 'DR1', 'Kanal 4']);
    const knap = page.locator('#knap-udvalg');
    await expect(knap).toHaveText('Alle kanaler');
    await expect(knap).toHaveAttribute('aria-label', 'Vis alle kanaler');
  });

  test('accepttest 2: "Alle kanaler" viser alle kanalerne', async ({ page }) => {
    await aabn(page);
    await page.getByRole('button', { name: 'Vis alle kanaler' }).click();
    expect(await navne(page)).toEqual(['DR1', 'DR2', 'TV 2', 'TV3', 'Kanal 4', 'Kanal 5', "6'eren"]);
    const knap = page.locator('#knap-udvalg');
    await expect(knap).toHaveText('Mine kanaler');
    await expect(knap).toHaveAttribute('aria-label', 'Vis kun mine kanaler');
  });

  test('accepttest 3: "Mine kanaler" fører tilbage til den lille visning', async ({ page }) => {
    await aabn(page);
    await page.getByRole('button', { name: 'Vis alle kanaler' }).click();
    await page.getByRole('button', { name: 'Vis kun mine kanaler' }).click();
    expect(await navne(page)).toEqual(['TV 2', 'DR1', 'Kanal 4']);
  });

  test('accepttest 4: genåbnet i den udvidede visning starter den i den lille', async ({ page }) => {
    await aabn(page);
    await page.getByRole('button', { name: 'Vis alle kanaler' }).click();
    await page.reload();
    await page.locator('main[aria-busy="false"]').waitFor();
    expect(await navne(page)).toEqual(['TV 2', 'DR1', 'Kanal 4']);
  });

  test('accepttest 5: en ny favoritliste vises næste gang', async ({ page }) => {
    const state = await aabn(page);
    state.config = { ...state.config, favorites: ['6eren', 'tv3'] };
    await page.reload();
    await page.locator('main[aria-busy="false"]').waitFor();
    expect(await navne(page)).toEqual(["6'eren", 'TV3']);
  });
});
