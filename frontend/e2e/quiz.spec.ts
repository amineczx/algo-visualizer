import { expect, test } from '@playwright/test';
import { register } from './helpers';

test('play a full quiz, see the correction, then find the attempt', async ({ page }) => {
  await register(page);
  await page.goto('/quiz?algorithm=BUBBLE_SORT');
  const card = page.locator('.quiz-card').first();
  const title = (await card.getByRole('heading').textContent())?.trim() ?? '';
  await card.getByRole('link', { name: /Commencer/ }).click();

  const total = Number((await page.getByText(/Question 1 sur \d+/).textContent())?.match(/sur (\d+)/)?.[1]);
  expect(total).toBeGreaterThan(0);
  for (let i = 1; i <= total; i++) {
    await expect(page.getByText(`Question ${i} sur ${total}`)).toBeVisible();
    await page.getByRole('radio').first().check();
    if (i < total) await page.getByRole('button', { name: /Suivante/ }).click();
  }
  await expect(page.getByRole('progressbar', { name: 'Avancement du quiz' })).toHaveAttribute('aria-valuenow', '100');
  await page.getByRole('button', { name: /Valider/ }).click();

  await expect(page.getByText(/Score : \d+ \/ \d+/)).toBeVisible();
  await expect(page.locator('.review-item')).toHaveCount(total);

  await page.goto('/quiz/attempts');
  await expect(page.getByRole('row', { name: new RegExp(title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) })).toBeVisible();
});
