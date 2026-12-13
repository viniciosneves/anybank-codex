import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Observable } from 'rxjs';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { authInterceptor } from '../auth/auth.interceptor';
import { AuthService } from '../auth/auth.service';
import { TransactionRequest, TransactionService } from './transaction.service';

describe('TransactionService and auth interceptor', () => {
  const baseUrl = environment.apiBaseUrl;
  const url = `${baseUrl}/transactions`;
  const body: TransactionRequest = { type: 'deposito', amount: '12.34' };
  let service: TransactionService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { getAccessToken: () => 'test-token' } },
      ],
    });
    service = TestBed.inject(TransactionService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('uses the configured API URL, all CRUD methods and bearer authentication', () => {
    const cases: {
      method: string;
      url: string;
      request: Observable<unknown>;
      response: object | null;
      body?: TransactionRequest;
    }[] = [
      { method: 'GET', url, request: service.list(), response: [] },
      { method: 'GET', url: url + '/id', request: service.get('id'), response: body },
      { method: 'POST', url, request: service.create(body), response: body, body },
      {
        method: 'PUT',
        url: url + '/id',
        request: service.update('id', body),
        response: body,
        body,
      },
      { method: 'DELETE', url: url + '/id', request: service.delete('id'), response: null },
    ];

    for (const item of cases) {
      item.request.subscribe((response) => expect(response).toEqual(item.response));
      const request = http.expectOne({ method: item.method, url: item.url });
      expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');
      expect(request.request.body).toEqual(item.body ?? null);
      request.flush(item.response);
    }
  });

  it('does not send tokens to public auth routes or other destinations', () => {
    const client = TestBed.inject(HttpClient);
    for (const target of [
      `${baseUrl}/auth/login`,
      `${baseUrl}/auth/register`,
      `${baseUrl}/auth/refresh?test=1`,
      'https://example.test/transactions',
    ]) {
      client.post(target, {}).subscribe();
      const request = http.expectOne(target);
      expect(request.request.headers.has('Authorization')).toBe(false);
      request.flush({});
    }
  });
});
