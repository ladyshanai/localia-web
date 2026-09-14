import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { Catalog } from '../../models/catalog';
import { CatalogService } from '../../services/catalog.service';

@Component({
  selector: 'app-catalog-list',
  templateUrl: './catalog-list.component.html',
  styleUrl: './catalog-list.component.css',
})
export class CatalogListComponent implements OnInit {
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly catalogService = inject(CatalogService);
  private readonly router = inject(Router);

  protected businessId = 0;

  readonly catalogs = signal<Catalog[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly hasCatalogs = computed(() => this.catalogs().length > 0);

  ngOnInit(): void {
    this.activatedRoute.paramMap.subscribe((params) => {
      const businessId = Number(params.get('businessId'));

      if (!Number.isInteger(businessId) || businessId <= 0) {
        this.businessId = 0;
        this.catalogs.set([]);
        this.error.set(true);
        this.loading.set(false);
        return;
      }

      this.businessId = businessId;
      this.loadCatalogs();
    });
  }

  loadCatalogs(): void {
    this.loading.set(true);
    this.error.set(false);

    this.catalogService.getCatalogs(this.businessId).subscribe({
      next: (catalogs) => {
        this.catalogs.set(catalogs ?? []);
        this.loading.set(false);
      },
      error: () => {
        this.catalogs.set([]);
        this.error.set(true);
        this.loading.set(false);
      },
    });
  }

  goToCreateCatalog(): void {
    this.router.navigate(['/business', this.businessId, 'catalogs', 'create']);
  }

  goToCatalogDetail(catalogId: number): void {
    this.router.navigate(['/business', this.businessId, 'catalogs', catalogId]);
  }

  goToEditCatalog(catalogId: number): void {
    this.router.navigate([
      '/business',
      this.businessId,
      'catalogs',
      catalogId,
      'edit',
    ]);
  }
}
