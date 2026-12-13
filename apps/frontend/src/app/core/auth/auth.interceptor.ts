import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const baseUrl = environment.apiBaseUrl.replace(/\/$/, '');
  if (!request.url.startsWith(baseUrl + '/')) return next(request);

  const path = request.url.slice(baseUrl.length).split(/[?#]/)[0];
  if (['/auth/login', '/auth/register', '/auth/refresh'].includes(path)) return next(request);

  const auth = inject(AuthService);
  const token = auth.getAccessToken();
  if (!token) return next(request);
  const sessionVersion = auth.getSessionVersion();

  const send = (accessToken: string) =>
    next(request.clone({ setHeaders: { Authorization: `Bearer ${accessToken}` } }));

  if (auth.isAccessTokenExpired(token)) {
    return auth.refreshSession().pipe(switchMap(send));
  }

  return send(token).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401) {
        return throwError(() => error);
      }

      const currentToken = auth.getAccessToken();
      if (!currentToken || auth.getSessionVersion() !== sessionVersion) {
        return throwError(() => error);
      }

      if (currentToken !== token && !auth.isAccessTokenExpired(currentToken)) {
        return send(currentToken);
      }

      return auth.refreshSession().pipe(switchMap(send));
    }),
  );
};
