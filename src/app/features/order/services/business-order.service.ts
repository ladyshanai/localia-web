import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { AuthService } from '../../auth/services/auth.service';
import { BusinessOrder, OrderStatus } from '../models/order';

/** La API manda una señal cada 20 segundos: sin nada durante este tiempo, la conexión está cortada. */
const SILENCE_MS = 45_000;
const RETRY_MS = 4_000;

export type LiveEvent = 'connected' | 'changed' | 'disconnected';

@Injectable({
  providedIn: 'root',
})
export class BusinessOrderService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);

  getOrders(businessId: number): Observable<BusinessOrder[]> {
    return this.http.get<BusinessOrder[]>(this.url(businessId));
  }

  accept(businessId: number, code: string): Observable<void> {
    return this.http.post<void>(`${this.url(businessId)}/${encodeURIComponent(code)}/accept`, null);
  }

  /** from es el estado que se ve en la pantalla: si ya cambió, el backend lo rechaza. */
  changeStatus(businessId: number, code: string, from: OrderStatus, to: OrderStatus): Observable<void> {
    return this.http.post<void>(`${this.url(businessId)}/${encodeURIComponent(code)}/status`, { from, to });
  }

  refund(businessId: number, code: string): Observable<void> {
    return this.http.post<void>(`${this.url(businessId)}/${encodeURIComponent(code)}/refund`, null);
  }

  /** Avisa cuándo volver a pedir la lista. Se reconecta sola. */
  watch(businessId: number): Observable<LiveEvent> {
    return new Observable((subscriber) => {
      const stop = new AbortController();
      const run = async () => {
        while (!stop.signal.aborted) {
          try {
            await this.listen(businessId, stop.signal, (event) => subscriber.next(event));
            // La API cierra la conexión cada tanto: no es un corte.
          } catch {
            if (!stop.signal.aborted) subscriber.next('disconnected');
          }
          if (!stop.signal.aborted) await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
        }
      };
      void run();
      return () => stop.abort();
    });
  }

  /** EventSource no permite enviar la sesión, por eso se lee la respuesta a mano. */
  private async listen(
    businessId: number,
    stop: AbortSignal,
    onEvent: (event: LiveEvent) => void,
  ): Promise<void> {
    const request = new AbortController();
    const abort = () => request.abort();
    stop.addEventListener('abort', abort);
    let timer = setTimeout(abort, SILENCE_MS);
    try {
      const response = await fetch(`${this.url(businessId)}/stream`, {
        headers: { Authorization: `Bearer ${this.authService.getToken()}` },
        cache: 'no-store',
        signal: request.signal,
      });
      if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`);

      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let pending = '';
      for (;;) {
        const { done, value } = await reader.read();
        if (done) return;

        clearTimeout(timer);
        timer = setTimeout(abort, SILENCE_MS);

        const lines = (pending + value).split('\n');
        pending = lines.pop() ?? '';
        for (const line of lines) {
          const event = line.trim();
          if (event === 'event:connected') onEvent('connected');
          if (event === 'event:changed') onEvent('changed');
        }
      }
    } finally {
      clearTimeout(timer);
      stop.removeEventListener('abort', abort);
    }
  }

  private url(businessId: number): string {
    return `${environment.apiUrl}/businesses/${businessId}/orders`;
  }
}
