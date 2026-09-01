import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import {
  PublicBusinessPageResponse,
  PublicCatalogResponse,
} from '../models/public-catalog';

@Injectable({
  providedIn: 'root',
})
export class PublicCatalogService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/public/businesses`;

  getPublicCatalog(
    businessSlug: string,
    catalogId: number
  ): Observable<PublicCatalogResponse> {
    return this.http.get<PublicCatalogResponse>(
      `${this.apiUrl}/${businessSlug}/catalogs/${catalogId}`
    );
  }

  getPublicBusiness(businessSlug: string): Observable<PublicBusinessPageResponse> {
    return this.http.get<PublicBusinessPageResponse>(`${this.apiUrl}/${businessSlug}`);
  }
}
