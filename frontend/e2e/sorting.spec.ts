import { expect, test } from '@playwright/test';
import { register } from './helpers';

test('a full sort is animated, recorded, and appears in the history', async ({ page }) => {
  await register(page);
  await page.goto('/');

  await page.getByLabel('Algorithme 1').selectOption('INSERTION_SORT');
  await page.getByRole('slider', { name: /Taille/ }).fill('8');
  await page.getByRole('slider', { name: /Vitesse/ }).fill('100');
  await page.getByRole('button', { name: 'Lecture' }).click();

  await expect(page.getByText('Exécution enregistrée')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('app-sort-bars .bar.sorted')).toHaveCount(8);

  await page.goto('/history');
  const row = page.getByRole('row', { name: /Tri par insertion/ });
  await expect(row).toBeVisible();
  await expect(row.getByRole('cell').nth(2)).toHaveText('8');
});
