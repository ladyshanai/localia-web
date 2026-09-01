import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { Catalog } from '../models/catalog';
import { CreateCatalogRequest } from '../models/create-catalog-request';
import { UpdateCatalogRequest } from '../models/update-catalog-request';

@Injectable({
  providedIn: 'root',
})
export class CatalogService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/businesses`;

  createCatalog(
    businessId: number,
    request: CreateCatalogRequest
  ): Observable<Catalog> {
    return this.http.post<Catalog>(
      `${this.apiUrl}/${businessId}/catalogs`,
      request
    );
  }

  getCatalogs(businessId: number): Observable<Catalog[]> {
    return this.http.get<Catalog[]>(`${this.apiUrl}/${businessId}/catalogs`);
  }

  getCatalog(businessId: number, catalogId: number): Observable<Catalog> {
    return this.http.get<Catalog>(
      `${this.apiUrl}/${businessId}/catalogs/${catalogId}`
    );
  }

  updateCatalog(
    businessId: number,
    catalogId: number,
    request: UpdateCatalogRequest
  ): Observable<Catalog> {
    return this.http.put<Catalog>(
      `${this.apiUrl}/${businessId}/catalogs/${catalogId}`,
      request
    );
  }
}
