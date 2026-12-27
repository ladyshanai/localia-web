import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { DiningTable } from '../models/dining-table';

@Injectable({
  providedIn: 'root',
})
export class TableService {
  private readonly http = inject(HttpClient);

  getTables(businessId: number): Observable<DiningTable[]> {
    return this.http.get<DiningTable[]>(this.url(businessId));
  }

  /** Crea todas o ninguna, y devuelve la lista completa. */
  createTables(businessId: number, names: string[]): Observable<DiningTable[]> {
    return this.http.post<DiningTable[]>(this.url(businessId), { names });
  }

  renameTable(businessId: number, tableId: number, name: string): Observable<DiningTable> {
    return this.http.put<DiningTable>(`${this.url(businessId)}/${tableId}`, { name });
  }

  renewCode(businessId: number, tableId: number): Observable<DiningTable> {
    return this.http.post<DiningTable>(`${this.url(businessId)}/${tableId}/code`, null);
  }

  deleteTable(businessId: number, tableId: number): Observable<void> {
    return this.http.delete<void>(`${this.url(businessId)}/${tableId}`);
  }

  private url(businessId: number): string {
    return `${environment.apiUrl}/businesses/${businessId}/tables`;
  }
}
