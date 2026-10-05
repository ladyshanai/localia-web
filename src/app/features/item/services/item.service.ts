import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { Item } from '../models/item';
import { CreateItemRequest } from '../models/create-item-request';
import { UpdateItemRequest } from '../models/update-item-request';
import { UpdateItemAvailabilityRequest } from '../models/update-item-availability-request';
import { UpdateItemFeaturedRequest } from '../models/update-item-featured-request';

@Injectable({
  providedIn: 'root',
})
export class ItemService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/businesses`;

  getItems(
    businessId: number,
    catalogId: number,
    categoryId: number
  ): Observable<Item[]> {
    return this.http.get<Item[]>(
      `${this.apiUrl}/${businessId}/catalogs/${catalogId}/categories/${categoryId}/items`
    );
  }

  getItem(
    businessId: number,
    catalogId: number,
    categoryId: number,
    itemId: number
  ): Observable<Item> {
    return this.http.get<Item>(
      `${this.apiUrl}/${businessId}/catalogs/${catalogId}/categories/${categoryId}/items/${itemId}`
    );
  }

  createItem(
    businessId: number,
    catalogId: number,
    categoryId: number,
    request: CreateItemRequest
  ): Observable<Item> {
    return this.http.post<Item>(
      `${this.apiUrl}/${businessId}/catalogs/${catalogId}/categories/${categoryId}/items`,
      request
    );
  }

  uploadImage(
    businessId: number,
    catalogId: number,
    categoryId: number,
    itemId: number,
    file: File
  ): Observable<Item> {
    const formData = new FormData();
    formData.append('file', file);

    return this.http.post<Item>(
      `${this.apiUrl}/${businessId}/catalogs/${catalogId}/categories/${categoryId}/items/${itemId}/image`,
      formData
    );
  }

  updateItem(
    businessId: number,
    catalogId: number,
    categoryId: number,
    itemId: number,
    request: UpdateItemRequest
  ): Observable<Item> {
    return this.http.put<Item>(
      `${this.apiUrl}/${businessId}/catalogs/${catalogId}/categories/${categoryId}/items/${itemId}`,
      request
    );
  }

  updateAvailability(
    businessId: number,
    catalogId: number,
    categoryId: number,
    itemId: number,
    available: boolean
  ): Observable<Item> {
    const body: UpdateItemAvailabilityRequest = { available };
    return this.http.patch<Item>(
      `${this.apiUrl}/${businessId}/catalogs/${catalogId}/categories/${categoryId}/items/${itemId}/availability`,
      body
    );
  }

  updateFeatured(
    businessId: number,
    catalogId: number,
    categoryId: number,
    itemId: number,
    featured: boolean
  ): Observable<Item> {
    const body: UpdateItemFeaturedRequest = { featured };
    return this.http.patch<Item>(
      `${this.apiUrl}/${businessId}/catalogs/${catalogId}/categories/${categoryId}/items/${itemId}/featured`,
      body
    );
  }

  deleteItem(
    businessId: number,
    catalogId: number,
    categoryId: number,
    itemId: number
  ): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/${businessId}/catalogs/${catalogId}/categories/${categoryId}/items/${itemId}`
    );
  }
}
