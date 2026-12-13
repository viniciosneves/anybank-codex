import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { vi } from 'vitest';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/auth/auth.service';
import { Transaction } from '../../core/transaction/transaction.service';
import { InicioPage } from './inicio';

describe('Dashboard de transações', () => {
  const url = `${environment.apiBaseUrl}/transactions`;
  const deposit: Transaction = {
    id: 'deposit',
    type: 'deposito',
    amount: '10.21',
    createdAt: '2026-10-02T12:00:00Z',
  };
  const debit: Transaction = { ...deposit, id: 'debit', type: 'cambio', amount: '10.22' };
  let view: HTMLElement;
  let fixture: ComponentFixture<InicioPage>;
  let http: HttpTestingController;
  const logout = vi.fn();
  const navigateByUrl = vi.fn();

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [InicioPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { getUser: () => ({ name: 'Joana' }), logout } },
        { provide: Router, useValue: { navigateByUrl } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(InicioPage);
    view = fixture.nativeElement;
    await render();
  });

  afterEach(() => {
    http.verify();
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  async function render() {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  function text(selector = '') {
    return (selector ? view.querySelector(selector)?.textContent : view.textContent)?.replace(
      /\s+/g,
      ' ',
    );
  }

  function click(label: string) {
    const button = Array.from(view.querySelectorAll('button')).find(
      (element) => element.textContent.trim() === label,
    );
    expect(button).toBeDefined();
    button!.click();
  }

  async function fill(type: string, amount: string) {
    const select = view.querySelector<HTMLSelectElement>('#transaction-type')!;
    select.value = type;
    select.dispatchEvent(new Event('change'));
    const input = view.querySelector<HTMLInputElement>('#transaction-amount')!;
    input.value = amount;
    input.dispatchEvent(new Event('input'));
    await render();
  }

  it('loads the statement and computes the exact signed balance', async () => {
    expect(text('[role="status"]')).toContain('Carregando extrato');
    http.expectOne(url).flush([debit, deposit]);
    await render();
    expect(text('app-statement-card')).toContain('Câmbio de moeda');
    expect(text('app-statement-card')).toContain('Depósito');
    expect(text('app-balance-card')).toContain('-R$ 0,01');
  });

  it('validates the form, keeps a failed draft and reloads after a successful creation', async () => {
    http.expectOne(url).flush([]);
    await render();
    expect(text()).toContain('Sem lançamentos');
    await fill('deposito', '0,001');
    click('Criar transação');
    await render();
    expect(text('[role="alert"]')).toContain('duas casas decimais');
    http.expectNone({ method: 'POST', url });

    await fill('deposito', '10,21');
    click('Criar transação');
    click('Criar transação');
    const create = http.expectOne({ method: 'POST', url });
    await render();
    expect(text()).toContain('Cadastrando transação…');
    expect(create.request.body).toEqual({ type: 'deposito', amount: '10.21' });
    create.flush({}, { status: 500, statusText: 'Server Error' });
    await render();
    expect(text('[role="alert"]')).toContain('Não foi possível cadastrar');
    expect(view.querySelector<HTMLInputElement>('#transaction-amount')?.value).toBe('10,21');

    click('Criar transação');
    http.expectOne({ method: 'POST', url }).flush(deposit);
    http.expectOne({ method: 'GET', url }).flush({}, { status: 500, statusText: 'Server Error' });
    await render();
    expect(text('[role="alert"]')).toContain('Não foi possível atualizar o extrato e o saldo');
    expect(text()).toContain('Transação cadastrada com sucesso.');
    click('Tentar novamente');
    http.expectOne({ method: 'GET', url }).flush([deposit]);
    await render();
    expect(text('app-balance-card')).toContain('R$ 10,21');
    expect(view.querySelector<HTMLInputElement>('#transaction-amount')?.value).toBe('');
  });

  it('loads edit details, supports cancellation and confirms deletion', async () => {
    http.expectOne(url).flush([deposit]);
    await render();
    click('Editar');
    http.expectOne(url + '/deposit').flush(deposit);
    await render();
    expect(view.querySelector<HTMLInputElement>('#transaction-amount')?.value).toBe('10,21');
    click('Cancelar');
    http.expectNone({ method: 'PUT', url: url + '/deposit' });
    await render();

    const dialog = view.querySelector('dialog')!;
    dialog.showModal = vi.fn(() => dialog.setAttribute('open', ''));
    dialog.close = vi.fn(() => dialog.removeAttribute('open'));
    click('Excluir');
    await render();
    expect(dialog.open).toBe(true);
    expect(text('dialog')).toContain('Depósito');
    expect(text('dialog')).toContain('R$ 10,21');
    expect(text('dialog')).toContain(
      new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' }).format(new Date(deposit.createdAt)),
    );
    click('Cancelar');
    expect(dialog.open).toBe(false);
    http.expectNone({ method: 'DELETE', url: url + '/deposit' });

    click('Excluir');
    await render();
    click('Sim');
    const deletion = http.expectOne({ method: 'DELETE', url: url + '/deposit' });
    await render();
    expect(text('dialog [role="status"]')).toContain('Excluindo transação…');
    expect(dialog.querySelector<HTMLButtonElement>('button[autofocus]')?.disabled).toBe(true);
    deletion.flush(null, { status: 500, statusText: 'Server Error' });
    await render();
    expect(dialog.open).toBe(true);
    expect(text('dialog [role="alert"]')).toContain('Não foi possível excluir a transação.');
    expect(text('app-statement-card')).toContain('Depósito');

    click('Sim');
    http.expectOne({ method: 'DELETE', url: url + '/deposit' }).flush(null);
    expect(dialog.open).toBe(false);
    http.expectOne({ method: 'GET', url }).flush([]);
    await render();
    expect(text('app-balance-card')).toContain('R$ 0,00');
    expect(text()).toContain('Transação excluída com sucesso.');
    expect(text()).toContain('Sem lançamentos');
  });

  it('clears an expired session and redirects to login', async () => {
    http.expectOne(url).flush(null, { status: 401, statusText: 'Unauthorized' });
    await render();
    expect(logout).toHaveBeenCalledOnce();
    expect(navigateByUrl).toHaveBeenCalledWith('/login');
  });
});
