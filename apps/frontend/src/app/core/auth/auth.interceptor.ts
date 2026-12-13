import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const baseUrl = environment.apiBaseUrl.replace(/\/$/, '');
  if (!request.url.startsWith(baseUrl + '/')) return next(request);

  const path = request.url.slice(baseUrl.length).split(/[?#]/)[0];
  if (['/auth/login', '/auth/register', '/auth/refresh'].includes(path)) return next(request);

  const token = inject(AuthService).getAccessToken();
  return next(
    token ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : request,
  );
};
