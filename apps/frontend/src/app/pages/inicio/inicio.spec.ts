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
    expect(text('[role="status"]')).toContain('Carregando');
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
    expect(create.request.body).toEqual({ type: 'deposito', amount: '10.21' });
    create.flush({}, { status: 500, statusText: 'Server Error' });
    await render();
    expect(text('[role="alert"]')).toContain('Não foi possível salvar');
    expect(view.querySelector<HTMLInputElement>('#transaction-amount')?.value).toBe('10,21');

    click('Criar transação');
    http.expectOne({ method: 'POST', url }).flush(deposit);
    http.expectOne({ method: 'GET', url }).flush({}, { status: 500, statusText: 'Server Error' });
    await render();
    expect(text('[role="alert"]')).toContain('Alteração salva');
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

    const confirm = vi
      .spyOn(window, 'confirm')
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(true);
    click('Excluir');
    http.expectNone({ method: 'DELETE', url: url + '/deposit' });
    click('Excluir');
    expect(confirm).toHaveBeenCalledTimes(2);
    http.expectOne({ method: 'DELETE', url: url + '/deposit' }).flush(null);
    http.expectOne({ method: 'GET', url }).flush([]);
    await render();
    expect(text('app-balance-card')).toContain('R$ 0,00');
    expect(text()).toContain('Sem lançamentos');
  });

  it('clears an expired session and redirects to login', async () => {
    http.expectOne(url).flush(null, { status: 401, statusText: 'Unauthorized' });
    await render();
    expect(logout).toHaveBeenCalledOnce();
    expect(navigateByUrl).toHaveBeenCalledWith('/login');
  });
});
