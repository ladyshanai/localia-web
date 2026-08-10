import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { AuthResponse } from '../../../core/models/auth-response';
import { GoogleLoginRequest } from '../../../core/models/google-login-request';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);

  loginWithGoogle(credential: string): Observable<AuthResponse> {
    const request: GoogleLoginRequest = { credential };

    return this.http
      .post<AuthResponse>(`${environment.apiUrl}/auth/google`, request)
      .pipe(
        tap((response) => {
          localStorage.setItem('access_token', response.token);
          localStorage.setItem('auth_user', JSON.stringify(response.user));
        })
      );
  }

  getToken(): string | null {
    return localStorage.getItem('access_token');
  }

  getUser(): AuthResponse['user'] | null {
    const savedUser = localStorage.getItem('auth_user');

    if (!savedUser) {
      return null;
    }

    try {
      return JSON.parse(savedUser) as AuthResponse['user'];
    } catch {
      localStorage.removeItem('auth_user');
      return null;
    }
  }

  logout(): void {
    localStorage.removeItem('access_token');
    localStorage.removeItem('auth_user');

    if (typeof google !== 'undefined') {
      google.accounts.id.disableAutoSelect();
    }
  }
}
