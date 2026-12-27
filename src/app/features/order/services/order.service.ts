import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { CartLine } from '../models/cart';
import { Order, Quote } from '../models/order';

@Injectable({
  providedIn: 'root',
})
export class OrderService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/public`;

  quote(tableCode: string, lines: CartLine[]): Observable<Quote> {
    return this.http.post<Quote>(`${this.tableUrl(tableCode)}/quote`, { lines: toRequest(lines) });
  }

  /** expectedTotal es el total que vio el cliente: si ya no es ese, el backend rechaza el pedido. */
  createOrder(
    tableCode: string,
    requestId: string,
    expectedTotal: number,
    lines: CartLine[],
  ): Observable<Order> {
    return this.http.post<Order>(`${this.tableUrl(tableCode)}/orders`, {
      requestId,
      expectedTotal,
      lines: toRequest(lines),
    });
  }

  /** Vuelve a consultar el pago en Mercado Pago antes de responder. */
  checkPayment(code: string): Observable<Order> {
    return this.http.post<Order>(`${this.url}/orders/${encodeURIComponent(code)}/payment-check`, null);
  }

  startCheckout(code: string): Observable<{ checkoutUrl: string }> {
    return this.http.post<{ checkoutUrl: string }>(
      `${this.url}/orders/${encodeURIComponent(code)}/checkout`,
      null,
    );
  }

  private tableUrl(tableCode: string): string {
    return `${this.url}/tables/${encodeURIComponent(tableCode)}`;
  }
}

const toRequest = (lines: CartLine[]) =>
  lines.map(({ itemId, optionIds, quantity, note }) => ({ itemId, optionIds, quantity, note }));
