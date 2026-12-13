import { ChangeDetectionStrategy, Component, input, model, output, signal } from '@angular/core';
import { normalizeAmount } from '../../../core/transaction/transaction-amount';
import {
  TransactionRequest,
  TransactionType,
  transactionTypes,
} from '../../../core/transaction/transaction.service';
import { Button } from '../../atoms/button/button';
import { FormField } from '../../molecules/form-field/form-field';
import { SelectField } from '../../molecules/select-field/select-field';

@Component({
  selector: 'app-transaction-form',
  templateUrl: './transaction-form.html',
  imports: [Button, FormField, SelectField],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TransactionForm {
  readonly type = model('');
  readonly amount = model('');
  readonly editing = input(false);
  readonly busy = input(false);
  readonly submitted = output<TransactionRequest>();
  readonly cancelled = output<void>();

  protected readonly invalidAmount = signal(false);
  protected readonly options = Object.entries(transactionTypes).map(([value, { label }]) => ({
    label,
    value,
  }));

  protected onSubmit(event: Event): void {
    event.preventDefault();
    const type = this.type();
    if (this.busy() || !Object.hasOwn(transactionTypes, type)) return;

    const amount = normalizeAmount(this.amount());
    this.invalidAmount.set(amount === null);
    if (amount !== null) this.submitted.emit({ type: type as TransactionType, amount });
  }
}
