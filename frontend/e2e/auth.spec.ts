import { expect, test } from '@playwright/test';
import { logout, newUser, register } from './helpers';

test('register, log out, then log in again and keep the session after a reload', async ({ page }) => {
  const user = await register(page, newUser());
  await expect(page).toHaveURL('/');
  await logout(page, user);

  // a protected page sends to the login page and comes back after signing in
  await page.goto('/history');
  await expect(page).toHaveURL(/\/login\?returnUrl=%2Fhistory/);
  await page.getByLabel('Adresse e-mail').fill(user.email);
  await page.getByLabel('Mot de passe', { exact: true }).fill('wrong-password1');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page.getByRole('alert')).toContainText('E-mail ou mot de passe incorrect');

  await page.getByLabel('Mot de passe', { exact: true }).fill(user.password);
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL('/history');
  await expect(page.getByRole('heading', { name: 'Mon historique' })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('button', { name: new RegExp(user.username) })).toBeVisible();
});

test('shows the back-end validation rules on the register form', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Mot de passe', { exact: true }).fill('nodigits');
  await page.getByRole('button', { name: 'Créer mon compte' }).click();
  await expect(page.getByText('Doit contenir au moins un chiffre.')).toBeVisible();
  await expect(page.getByText('Ce champ est obligatoire.').first()).toBeVisible();
});
