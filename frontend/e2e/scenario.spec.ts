import { expect, test } from '@playwright/test';
import { register } from './helpers';

test('save a scenario from the visualizer, find it in "my scenarios" and reopen it', async ({ page }) => {
  await register(page);
  await page.goto('/');
  await page.getByRole('slider', { name: /Taille/ }).fill('12');

  await page.getByRole('button', { name: 'Sauvegarder ce scénario' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Titre').fill('Mon tableau e2e');
  await dialog.getByLabel(/Public/).check();
  await dialog.getByRole('button', { name: 'Sauvegarder' }).click();
  await expect(page.getByText('Scénario sauvegardé')).toBeVisible();

  await page.goto('/my-scenarios');
  const card = page.locator('app-scenario-card', { hasText: 'Mon tableau e2e' });
  await expect(card).toContainText('12 valeurs');
  await expect(card).toContainText('Public');

  await card.getByRole('link', { name: 'Ouvrir', exact: true }).click();
  await expect(page).toHaveURL(/\/scenarios\/\d+$/);
  await expect(page.getByRole('heading', { name: 'Mon tableau e2e' })).toBeVisible();
  await expect(page.locator('app-sort-bars .bar')).toHaveCount(12);

  // the shareable link works for visitors too
  const url = page.url();
  await page.context().clearCookies();
  await page.evaluate(() => sessionStorage.clear());
  await page.goto(url);
  await expect(page.getByRole('heading', { name: 'Mon tableau e2e' })).toBeVisible();
});
