import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { StatementEntry } from '../../molecules/statement-entry/statement-entry';

export interface StatementItem {
  id: string;
  type: string;
  amount: string;
  date: string;
  negative: boolean;
}

@Component({
  selector: 'app-statement-card',
  templateUrl: './statement-card.html',
  imports: [StatementEntry],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatementCard {
  readonly items = input<StatementItem[]>([]);
  readonly busy = input(false);
  readonly loaded = input(false);
  readonly edited = output<string>();
  readonly deleted = output<string>();
}
