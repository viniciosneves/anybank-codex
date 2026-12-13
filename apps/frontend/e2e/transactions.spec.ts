import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { API_BASE_URL, TEST_USER } from './test-user';

test('cria, consulta, edita e exclui transações com saldo atualizado', async ({
  page,
  request,
}) => {
  const user = { ...TEST_USER, email: `transacoes-${randomUUID()}@anybank.test` };
  const registration = await request.post(`${API_BASE_URL}/auth/register`, { data: user });
  expect(registration.status()).toBe(201);

  await page.goto('/login');
  await page.fill('#login-email', user.email);
  await page.fill('#login-senha', user.password);
  await page.check('#login-policy');
  await page.getByRole('button', { name: 'Entrar' }).click();

  const balance = page.locator('app-balance-card');
  const statement = page.locator('app-statement-card');
  const amount = page.getByLabel('Valor', { exact: true });
  const type = page.getByLabel('Transação', { exact: true });

  await expect(balance.getByText('R$ 0,00', { exact: true })).toBeVisible();
  await expect(statement.getByText('Sem lançamentos')).toBeVisible();

  await type.selectOption('deposito');
  await amount.fill('125,50');
  await page.getByRole('button', { name: 'Criar transação' }).click();
  await expect(statement.getByText('Depósito', { exact: true })).toBeVisible();
  await expect(balance.getByText('R$ 125,50', { exact: true })).toBeVisible();

  await page.reload();
  await expect(statement.getByText('R$ 125,50', { exact: true })).toBeVisible();
  await expect(balance.getByText('R$ 125,50', { exact: true })).toBeVisible();

  await statement.getByRole('button', { name: 'Editar' }).click();
  await expect(amount).toHaveValue('125,50');
  await type.selectOption('doc-ted');
  await amount.fill('25,51');
  await page.getByRole('button', { name: 'Salvar alterações' }).click();
  await expect(statement.getByText('DOC/TED', { exact: true })).toBeVisible();
  await expect(balance.getByText('-R$ 25,51', { exact: true })).toBeVisible();

  page.once('dialog', (dialog) => dialog.accept());
  await statement.getByRole('button', { name: 'Excluir' }).click();
  await expect(statement.getByText('Sem lançamentos')).toBeVisible();
  await expect(balance.getByText('R$ 0,00', { exact: true })).toBeVisible();
});
