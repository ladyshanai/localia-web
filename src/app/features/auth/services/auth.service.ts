import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { AuthResponse } from '../models/auth-response';
import { UserResponse } from '../models/user-response';
import { GoogleLoginRequest } from '../models/google-login-request';

function needsRenewal(token: string): boolean {
  try {
    const { iat, exp } = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return Date.now() / 1000 > (iat + exp) / 2;
  } catch {
    return false;
  }
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);

  private readonly TOKEN_KEY = 'access_token';
  private readonly USER_KEY = 'auth_user';

  loginWithGoogle(credential: string): Observable<AuthResponse> {
    const request: GoogleLoginRequest = { credential };

    return this.http
      .post<AuthResponse>(`${environment.apiUrl}/auth/google`, request)
      .pipe(
        tap((response) => {
          this.saveSession(response);
        })
      );
  }

  saveSession(response: AuthResponse): void {
    localStorage.setItem(this.TOKEN_KEY, response.token);
    localStorage.setItem(this.USER_KEY, JSON.stringify(response.user));
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  getCurrentUser(): UserResponse | null {
    const savedUser = localStorage.getItem(this.USER_KEY);

    if (!savedUser) {
      return null;
    }

    try {
      return JSON.parse(savedUser) as UserResponse;
    } catch {
      localStorage.removeItem(this.USER_KEY);
      return null;
    }
  }

  /** Extiende la sesión cuando ya pasó la mitad de su duración. Si falla, sigue valiendo la actual. */
  renewSession(): void {
    const token = this.getToken();
    if (!token || !needsRenewal(token)) {
      return;
    }

    this.http.post<{ token: string }>(`${environment.apiUrl}/session/renew`, null).subscribe({
      next: (response) => {
        // Pudo salir mientras esperaba la respuesta.
        if (this.getToken() === token) {
          localStorage.setItem(this.TOKEN_KEY, response.token);
        }
      },
      error: () => undefined,
    });
  }

  isAuthenticated(): boolean {
    const token = this.getToken();

    if (!token) {
      return false;
    }

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const expiration = payload.exp;

      if (!expiration) {
        return false;
      }

      const now = Math.floor(Date.now() / 1000);

      if (expiration <= now) {
        this.logout();
        return false;
      }

      return true;
    } catch {
      this.logout();
      return false;
    }
  }

  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);

    if (typeof google !== 'undefined') {
      google.accounts.id.disableAutoSelect();
    }
  }
}
