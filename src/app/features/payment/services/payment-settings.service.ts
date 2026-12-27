import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { PaymentSettings } from '../models/payment-settings';

@Injectable({
  providedIn: 'root',
})
export class PaymentSettingsService {
  private readonly http = inject(HttpClient);

  /** Lo último que se cargó: lo comparten la pantalla de cobros y los avisos del panel. */
  readonly current = signal<{ businessId: number; settings: PaymentSettings } | null>(null);

  load(businessId: number): Observable<PaymentSettings> {
    return this.http
      .get<PaymentSettings>(this.url(businessId))
      .pipe(tap((settings) => this.current.set({ businessId, settings })));
  }

  /** authorizationUrl es null si quedó conectado con la cuenta de prueba. */
  startConnection(businessId: number): Observable<{ authorizationUrl: string | null }> {
    return this.http.post<{ authorizationUrl: string | null }>(`${this.url(businessId)}/connection`, {
      acceptsCommission: true,
    });
  }

  finishConnection(code: string, state: string): Observable<{ businessId: number }> {
    return this.http.post<{ businessId: number }>(`${environment.apiUrl}/mercado-pago/connection`, {
      code,
      state,
    });
  }

  disconnect(businessId: number): Observable<void> {
    return this.http.delete<void>(`${this.url(businessId)}/connection`);
  }

  private url(businessId: number): string {
    return `${environment.apiUrl}/businesses/${businessId}/payment-settings`;
  }
}
