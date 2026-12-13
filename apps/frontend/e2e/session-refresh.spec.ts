import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { API_BASE_URL, TEST_USER } from './test-user';

test('mantém a sessão e cria uma transação após a expiração do access token', async ({
  page,
  request,
}) => {
  test.setTimeout(45_000);

  const user = { ...TEST_USER, email: `sessao-${randomUUID()}@anybank.test` };
  const registration = await request.post(`${API_BASE_URL}/auth/register`, { data: user });
  expect(registration.status()).toBe(201);

  await page.goto('/login');
  await page.fill('#login-email', user.email);
  await page.fill('#login-senha', user.password);
  await page.check('#login-policy');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL(/\/inicio$/);
  await expect(page.getByText('Sem lançamentos')).toBeVisible();

  const readTokens = () =>
    page.evaluate(() => ({
      access: localStorage.getItem('anybank.accessToken'),
      refresh: localStorage.getItem('anybank.refreshToken'),
    }));
  const initial = await readTokens();
  if (!initial.access || !initial.refresh) throw new Error('Sessão inicial ausente.');

  const { exp } = JSON.parse(Buffer.from(initial.access.split('.')[1], 'base64url').toString());
  await expect.poll(() => Date.now(), { timeout: 25_000 }).toBeGreaterThanOrEqual(exp * 1000);

  const refresh = page.waitForResponse(`${API_BASE_URL}/auth/refresh`);
  const transaction = page.waitForResponse(
    (response) =>
      response.url() === `${API_BASE_URL}/transactions` && response.request().method() === 'POST',
  );
  await page.getByLabel('Transação', { exact: true }).selectOption('deposito');
  await page.getByLabel('Valor', { exact: true }).fill('15,00');
  await page.getByRole('button', { name: 'Criar transação' }).click();

  expect((await refresh).status()).toBe(200);
  expect((await transaction).status()).toBe(201);
  await expect(page).toHaveURL(/\/inicio$/);
  await expect(
    page.locator('app-statement-card').getByText('R$ 15,00', { exact: true }),
  ).toBeVisible();

  const renewed = await readTokens();
  expect(renewed.access).toBeTruthy();
  expect(renewed.access).not.toBe(initial.access);
  expect(renewed.refresh).toBeTruthy();
  expect(renewed.refresh).not.toBe(initial.refresh);
});
