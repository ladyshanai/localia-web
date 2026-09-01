import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { Category } from '../models/category';
import { CreateCategoryRequest } from '../models/create-category-request';
import { UpdateCategoryRequest } from '../models/update-category-request';

@Injectable({
  providedIn: 'root',
})
export class CategoryService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/businesses`;

  getCategories(
    businessId: number,
    catalogId: number
  ): Observable<Category[]> {
    return this.http.get<Category[]>(
      `${this.apiUrl}/${businessId}/catalogs/${catalogId}/categories`
    );
  }

  getCategory(
    businessId: number,
    catalogId: number,
    categoryId: number
  ): Observable<Category> {
    return this.http.get<Category>(
      `${this.apiUrl}/${businessId}/catalogs/${catalogId}/categories/${categoryId}`
    );
  }

  createCategory(
    businessId: number,
    catalogId: number,
    request: CreateCategoryRequest
  ): Observable<Category> {
    return this.http.post<Category>(
      `${this.apiUrl}/${businessId}/catalogs/${catalogId}/categories`,
      request
    );
  }

  updateCategory(
    businessId: number,
    catalogId: number,
    categoryId: number,
    request: UpdateCategoryRequest
  ): Observable<Category> {
    return this.http.put<Category>(
      `${this.apiUrl}/${businessId}/catalogs/${catalogId}/categories/${categoryId}`,
      request
    );
  }
}
