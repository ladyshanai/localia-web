import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { PublicItemDetailResponse, PublicMenuResponse, PublicTable } from '../models/public-menu';

@Injectable({
  providedIn: 'root',
})
export class PublicMenuService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/public/businesses`;

  getMenu(businessSlug: string): Observable<PublicMenuResponse> {
    return this.http.get<PublicMenuResponse>(`${this.apiUrl}/${encodeURIComponent(businessSlug)}`);
  }

  getTable(code: string): Observable<PublicTable> {
    return this.http.get<PublicTable>(
      `${environment.apiUrl}/public/tables/${encodeURIComponent(code)}`
    );
  }

  getItem(businessSlug: string, itemId: number): Observable<PublicItemDetailResponse> {
    return this.http.get<PublicItemDetailResponse>(
      `${this.apiUrl}/${encodeURIComponent(businessSlug)}/items/${itemId}`
    );
  }
}
