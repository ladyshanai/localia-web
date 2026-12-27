import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';

import { AuthService } from '../../features/auth/services/auth.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const isAuthRequest = request.url.includes('/auth/');

  if (isAuthRequest) {
    return next(request);
  }

  const token = localStorage.getItem('access_token');

  if (!token) {
    return next(request);
  }

  const authenticatedRequest = request.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`,
    },
  });

  const authService = inject(AuthService);
  const router = inject(Router);

  return next(authenticatedRequest).pipe(
    tap({
      error: (error: HttpErrorResponse) => {
        // Si no se pudo renovar, la sesión actual todavía puede servir.
        if (error.status === 401 && !request.url.endsWith('/session/renew') && authService.getToken() === token) {
          authService.logout();
          void router.navigate(['/login']);
        }
      },
    }),
  );
};
