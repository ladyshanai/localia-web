import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';

import { Business } from '../../models/business';
import { BusinessService } from '../../services/business.service';
import { Catalog } from '../../../catalog/models/catalog';
import { CatalogService } from '../../../catalog/services/catalog.service';

@Component({
  selector: 'app-business-detail',
  imports: [],
  templateUrl: './business-detail.component.html',
  styleUrl: './business-detail.component.css',
})
export class BusinessDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly businessService = inject(BusinessService);
  private readonly catalogService = inject(CatalogService);

  readonly businessId = Number(this.route.snapshot.paramMap.get('businessId'));

  readonly business = signal<Business | null>(null);
  readonly catalogs = signal<Catalog[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);

  readonly hasCatalogs = computed(() => this.catalogs().length > 0);
  readonly catalogCount = computed(() => this.catalogs().length);

  ngOnInit(): void {
    if (Number.isNaN(this.businessId) || this.businessId <= 0) {
      this.error.set(true);
      this.loading.set(false);
      return;
    }

    this.loadBusiness();
  }

  loadBusiness(): void {
    this.loading.set(true);
    this.error.set(false);

    forkJoin({
      business: this.businessService.getBusinessById(this.businessId),
      catalogs: this.catalogService.getCatalogs(this.businessId),
    }).subscribe({
      next: ({ business, catalogs }) => {
        this.business.set(business);
        this.catalogs.set(catalogs ?? []);
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }

  getBusinessInitials(): string {
    const name = this.business()?.name ?? 'N';
    return name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('') || 'N';
  }

  getBusinessAccent(): string {
    return this.business()?.primaryColor ?? '#4c591b';
  }

  goToEdit(): void {
    this.router.navigate(['/business', this.businessId, 'edit']);
  }

  goToCreateCatalog(): void {
    this.router.navigate(['/business', this.businessId, 'catalogs', 'create']);
  }

  goToCatalogList(): void {
    this.router.navigate(['/business', this.businessId, 'catalogs']);
  }

  goToCatalog(catalogId: number): void {
    this.router.navigate(['/business', this.businessId, 'catalogs', catalogId]);
  }
}
