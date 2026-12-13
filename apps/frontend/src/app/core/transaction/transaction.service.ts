import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../../environments/environment';

export const transactionTypes = {
  cambio: { label: 'Câmbio de moeda', direction: -1n },
  'doc-ted': { label: 'DOC/TED', direction: -1n },
  emprestimo: { label: 'Empréstimo e financiamento', direction: 1n },
  deposito: { label: 'Depósito', direction: 1n },
} as const;

export type TransactionType = keyof typeof transactionTypes;

export interface TransactionRequest {
  type: TransactionType;
  amount: string;
}

export interface Transaction extends TransactionRequest {
  id: string;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class TransactionService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiBaseUrl.replace(/\/$/, '')}/transactions`;

  list() {
    return this.http.get<Transaction[]>(this.url);
  }

  get(id: string) {
    return this.http.get<Transaction>(`${this.url}/${id}`);
  }

  create(request: TransactionRequest) {
    return this.http.post<Transaction>(this.url, request);
  }

  update(id: string, request: TransactionRequest) {
    return this.http.put<Transaction>(`${this.url}/${id}`, request);
  }

  delete(id: string) {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
