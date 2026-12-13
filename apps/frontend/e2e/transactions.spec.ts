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

  await page.clock.install();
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
  const creationToast = page.locator('app-feedback-toast').filter({
    hasText: 'Transação cadastrada com sucesso.',
  });
  await expect(creationToast).toBeVisible();
  await creationToast.hover();
  await page.clock.fastForward(7000);
  await expect(creationToast).toBeVisible();
  await balance.hover();
  await page.clock.fastForward(7000);
  await expect(creationToast).toHaveCount(0);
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

  const deleteButton = statement.getByRole('button', { name: 'Excluir' });
  await deleteButton.click();
  const dialog = page.getByRole('dialog', { name: 'Excluir transação?' });
  await expect(dialog.getByText('DOC/TED')).toBeVisible();
  await expect(dialog.getByText('-R$ 25,51')).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Cancelar' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(deleteButton).toBeFocused();

  await deleteButton.click();
  await dialog.getByRole('button', { name: 'Sim', exact: true }).click();
  const deletionToast = page.locator('app-feedback-toast').filter({
    hasText: 'Transação excluída com sucesso.',
  });
  await expect(deletionToast).toBeVisible();
  await deletionToast.getByRole('button', { name: 'Fechar notificação' }).click();
  await expect(deletionToast).toHaveCount(0);
  await expect(statement.getByText('Sem lançamentos')).toBeVisible();
  await expect(balance.getByText('R$ 0,00', { exact: true })).toBeVisible();
});
