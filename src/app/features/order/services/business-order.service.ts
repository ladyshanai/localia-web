import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { BusinessOrder } from '../models/order';

@Injectable({
  providedIn: 'root',
})
export class BusinessOrderService {
  private readonly http = inject(HttpClient);

  getOrders(businessId: number): Observable<BusinessOrder[]> {
    return this.http.get<BusinessOrder[]>(this.url(businessId));
  }

  accept(businessId: number, code: string): Observable<void> {
    return this.http.post<void>(`${this.url(businessId)}/${encodeURIComponent(code)}/accept`, null);
  }

  refund(businessId: number, code: string): Observable<void> {
    return this.http.post<void>(`${this.url(businessId)}/${encodeURIComponent(code)}/refund`, null);
  }

  private url(businessId: number): string {
    return `${environment.apiUrl}/businesses/${businessId}/orders`;
  }
}
