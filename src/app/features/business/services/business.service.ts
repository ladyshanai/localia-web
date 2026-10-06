import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { Business } from '../models/business';
import { CreateBusinessRequest } from '../models/create-business-request';
import { UpdateBusinessPublicationRequest } from '../models/update-business-publication-request';
import { UpdateBusinessRequest } from '../models/update-business-request';

@Injectable({
  providedIn: 'root',
})
export class BusinessService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/businesses`;

  getBusinesses(): Observable<Business[]> {
    return this.http.get<Business[]>(this.apiUrl);
  }

  getBusinessById(id: number): Observable<Business> {
    return this.http.get<Business>(`${this.apiUrl}/${id}`);
  }

  createBusiness(request: CreateBusinessRequest): Observable<Business> {
    return this.http.post<Business>(this.apiUrl, request);
  }

  updateBusiness(
    id: number,
    request: UpdateBusinessRequest
  ): Observable<Business> {
    return this.http.put<Business>(`${this.apiUrl}/${id}`, request);
  }

  uploadLogo(businessId: number, file: File): Observable<Business> {
    const formData = new FormData();
    formData.append('file', file);

    return this.http.post<Business>(
      `${this.apiUrl}/${businessId}/logo`,
      formData
    );
  }

  uploadCover(businessId: number, file: File): Observable<Business> {
    const formData = new FormData();
    formData.append('file', file);

    return this.http.post<Business>(
      `${this.apiUrl}/${businessId}/cover`,
      formData
    );
  }

  updatePublication(businessId: number, published: boolean): Observable<Business> {
    const request: UpdateBusinessPublicationRequest = { published };
    return this.http.patch<Business>(`${this.apiUrl}/${businessId}/publication`, request);
  }
}
