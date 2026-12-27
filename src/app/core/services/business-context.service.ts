import { Injectable, computed, signal } from '@angular/core';

import { Business } from '../../features/business/models/business';

@Injectable({
  providedIn: 'root',
})
export class BusinessContextService {
  private readonly STORAGE_KEY = 'selected_business_id';

  readonly selectedBusinessId = signal<number | null>(null);
  readonly businesses = signal<Business[]>([]);
  readonly selectedBusiness = computed(
    () => this.businesses().find((business) => business.id === this.selectedBusinessId()) ?? null,
  );
  readonly isOwner = computed(() => this.selectedBusiness()?.role === 'OWNER');

  constructor() {
    this.restoreFromStorage();
  }

  setBusinessId(id: number): void {
    const normalizedId = this.normalizeId(id);

    if (normalizedId === null) {
      this.clear();
      return;
    }

    this.selectedBusinessId.set(normalizedId);
    this.setStorageValue(String(normalizedId));
  }

  clear(): void {
    this.selectedBusinessId.set(null);
    this.removeStorageValue();
  }

  private restoreFromStorage(): void {
    const rawValue = this.getStorageValue();

    if (rawValue === null) {
      return;
    }

    const parsedId = Number(rawValue);
    const normalizedId = this.normalizeId(parsedId);

    if (normalizedId === null) {
      this.removeStorageValue();
      return;
    }

    this.selectedBusinessId.set(normalizedId);
  }

  private normalizeId(id: number | null | undefined): number | null {
    const normalizedId = Number(id);

    if (!Number.isInteger(normalizedId) || normalizedId <= 0) {
      return null;
    }

    return normalizedId;
  }

  private getStorageValue(): string | null {
    if (typeof sessionStorage === 'undefined') {
      return null;
    }

    return sessionStorage.getItem(this.STORAGE_KEY);
  }

  private setStorageValue(value: string): void {
    if (typeof sessionStorage === 'undefined') {
      return;
    }

    sessionStorage.setItem(this.STORAGE_KEY, value);
  }

  private removeStorageValue(): void {
    if (typeof sessionStorage === 'undefined') {
      return;
    }

    sessionStorage.removeItem(this.STORAGE_KEY);
  }
}
