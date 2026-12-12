import { Page, expect } from '@playwright/test';

export interface TestUser {
  email: string;
  username: string;
  password: string;
}

/** A fresh account per test: tests stay independent and can run in parallel. */
export function newUser(): TestUser {
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
  return { email: `e2e_${id}@example.test`, username: `e2e_${id}`, password: `password${id.length}9` };
}

export async function register(page: Page, user: TestUser = newUser()): Promise<TestUser> {
  await page.goto('/register');
  await page.getByLabel('Adresse e-mail').fill(user.email);
  await page.getByLabel("Nom d'utilisateur").fill(user.username);
  await page.getByLabel('Mot de passe', { exact: true }).fill(user.password);
  await page.getByRole('button', { name: 'Créer mon compte' }).click();
  await expect(page.getByRole('button', { name: new RegExp(user.username) })).toBeVisible();
  return user;
}

export async function logout(page: Page, user: TestUser): Promise<void> {
  await page.getByRole('button', { name: new RegExp(user.username) }).click();
  await page.getByRole('button', { name: 'Déconnexion' }).click();
  await expect(page.getByRole('link', { name: 'Connexion' })).toBeVisible();
}
