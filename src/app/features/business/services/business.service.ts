import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { Business } from '../models/business';
import { CreateBusinessRequest } from '../models/create-business-request';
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
}
