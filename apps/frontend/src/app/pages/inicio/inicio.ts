import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable } from 'rxjs';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { DashboardHeader } from '../../components/organisms/dashboard-header/dashboard-header';
import { SidebarNav, NavLink } from '../../components/organisms/sidebar-nav/sidebar-nav';
import { BalanceCard } from '../../components/organisms/balance-card/balance-card';
import { TransactionForm } from '../../components/organisms/transaction-form/transaction-form';
import {
  StatementCard,
  StatementItem,
} from '../../components/organisms/statement-card/statement-card';
import { formatCents, toCents } from '../../core/transaction/transaction-amount';
import {
  Transaction,
  TransactionRequest,
  TransactionService,
  transactionTypes,
} from '../../core/transaction/transaction.service';

const statementDate = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' });

@Component({
  selector: 'app-inicio-page',
  templateUrl: './inicio.html',
  imports: [DashboardHeader, SidebarNav, BalanceCard, TransactionForm, StatementCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InicioPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  private readonly transactions = inject(TransactionService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly entries = signal<Transaction[]>([]);

  protected readonly busy = signal(false);
  protected readonly loaded = signal(false);
  protected readonly error = signal('');
  protected readonly canReload = signal(false);
  protected readonly editingId = signal<string | null>(null);
  protected readonly type = signal('');
  protected readonly amount = signal('');

  protected readonly userName: string;
  protected readonly greetingName: string;
  protected readonly today = this.formatToday();
  protected readonly balance = computed(() =>
    this.loaded()
      ? formatCents(
          this.entries().reduce(
            (sum, entry) => sum + transactionTypes[entry.type].direction * toCents(entry.amount),
            0n,
          ),
        )
      : '—',
  );

  protected readonly navLinks: NavLink[] = [
    { label: 'Início', href: '#', active: true },
    { label: 'Transferências', href: '#' },
    { label: 'Investimentos', href: '#' },
    { label: 'Outros serviços', href: '#' },
  ];

  protected readonly statement = computed<StatementItem[]>(() =>
    this.entries().map((entry) => {
      const { label, direction } = transactionTypes[entry.type];
      return {
        id: entry.id,
        type: label,
        amount: formatCents(direction * toCents(entry.amount)),
        date: statementDate.format(new Date(entry.createdAt)),
        negative: direction < 0n,
      };
    }),
  );

  constructor() {
    const user = this.auth.getUser();
    if (!user) {
      this.router.navigateByUrl('/login');
    }
    this.userName = user?.name ?? '';
    this.greetingName = this.userName.trim().split(/\s+/)[0] ?? '';
    if (user) this.reload();
  }

  protected reload(afterWrite = false): void {
    this.run(
      this.transactions.list(),
      (entries) => {
        this.entries.set(entries);
        this.loaded.set(true);
      },
      afterWrite
        ? 'Alteração salva. O extrato e o saldo podem estar desatualizados.'
        : 'Não foi possível carregar o extrato.',
      true,
    );
  }

  protected onTransaction(request: TransactionRequest): void {
    const id = this.editingId();
    this.run(
      id ? this.transactions.update(id, request) : this.transactions.create(request),
      () => {
        this.cancelEdit();
        this.reload(true);
      },
      'Não foi possível salvar a transação.',
    );
  }

  protected edit(id: string): void {
    this.run(
      this.transactions.get(id),
      (entry) => {
        this.editingId.set(entry.id);
        this.type.set(entry.type);
        this.amount.set(entry.amount.replace('.', ','));
      },
      'Não foi possível carregar a transação.',
    );
  }

  protected cancelEdit(): void {
    this.editingId.set(null);
    this.type.set('');
    this.amount.set('');
  }

  protected delete(id: string): void {
    if (this.busy() || !window.confirm('Excluir esta transação?')) return;
    this.run(
      this.transactions.delete(id),
      () => {
        if (this.editingId() === id) this.cancelEdit();
        this.reload(true);
      },
      'Não foi possível excluir a transação.',
    );
  }

  private run<T>(
    request: Observable<T>,
    onSuccess: (value: T) => void,
    fallback: string,
    canReload = false,
  ): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.canReload.set(false);
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (value) => {
        this.busy.set(false);
        onSuccess(value);
      },
      error: (error: HttpErrorResponse) => {
        this.busy.set(false);
        if (error.status === 401) {
          this.onLogout();
          return;
        }
        const fields = error.status === 400 ? error.error?.errors : undefined;
        this.error.set(
          fields?.map((field: { message: string }) => field.message).join(' ') || fallback,
        );
        this.canReload.set(canReload);
      },
    });
  }

  protected onLogout(): void {
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }

  private formatToday(): string {
    const formatted = new Intl.DateTimeFormat('pt-BR', {
      weekday: 'long',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date());
    return formatted.charAt(0).toUpperCase() + formatted.slice(1);
  }
}
