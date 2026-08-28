import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { Business } from '../models/business';

@Injectable({
  providedIn: 'root',
})
export class BusinessService {
  private readonly http = inject(HttpClient);

  getBusinesses(): Observable<Business[]> {
    return this.http.get<Business[]>(
      `${environment.apiUrl}/businesses`
    );
  }
}
