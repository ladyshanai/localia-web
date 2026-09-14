import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';

import { Catalog } from '../../models/catalog';
import { Category } from '../../../category/models/category';
import { CatalogService } from '../../services/catalog.service';
import { CategoryService } from '../../../category/services/category.service';
import { CategorySectionComponent } from '../../../category/components/category-section/category-section.component';
import { BusinessService } from '../../../business/services/business.service';
import { Business } from '../../../business/models/business';
import { environment } from '../../../../../environments/environment';

@Component({
  selector: 'app-catalog-detail',
  imports: [CategorySectionComponent],
  templateUrl: './catalog-detail.component.html',
  styleUrl: './catalog-detail.component.css',
})
export class CatalogDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly catalogService = inject(CatalogService);
  private readonly categoryService = inject(CategoryService);
  private readonly businessService = inject(BusinessService);

  businessId = 0;
  catalogId = 0;

  readonly catalog = signal<Catalog | null>(null);
  readonly categories = signal<Category[]>([]);
  readonly business = signal<Business | null>(null);
  readonly copySuccess = signal(false);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);

  readonly hasCategories = computed(() => this.categories().length > 0);
  readonly publicCatalogUrl = computed(() => {
    const slug = this.business()?.slug ?? '';
    if (!slug) {
      return '';
    }

    const baseUrl = environment.publicWebUrl.replace(/\/+$/, '');
    return `${baseUrl}/${slug}/catalog/${this.catalogId}`;
  });
  readonly canShareCatalog = computed(() => {
    const catalog = this.catalog();
    const business = this.business();
    return Boolean(
      business?.active === true &&
      business.published === true &&
      catalog?.active === true &&
      this.publicCatalogUrl()
    );
  });
  readonly shouldShowPublishBusinessMessage = computed(() => {
    const business = this.business();
    const catalog = this.catalog();
    return Boolean(
      business &&
      catalog &&
      business.published !== true
    );
  });

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const businessId = Number(params.get('businessId'));
      const catalogId = Number(params.get('catalogId'));

      if (!Number.isInteger(businessId) || businessId <= 0 || !Number.isInteger(catalogId) || catalogId <= 0) {
        this.businessId = 0;
        this.catalogId = 0;
        this.catalog.set(null);
        this.categories.set([]);
        this.business.set(null);
        this.copySuccess.set(false);
        this.loadError.set('No pudimos identificar el catálogo.');
        this.loading.set(false);
        return;
      }

      this.businessId = businessId;
      this.catalogId = catalogId;
      this.catalog.set(null);
      this.categories.set([]);
      this.business.set(null);
      this.copySuccess.set(false);
      this.loadCatalog();
    });
  }

  loadCatalog(): void {
    this.loading.set(true);
    this.loadError.set(null);

    forkJoin({
      catalog: this.catalogService.getCatalog(this.businessId, this.catalogId),
      categories: this.categoryService.getCategories(this.businessId, this.catalogId),
      business: this.businessService.getBusinessById(this.businessId),
    }).subscribe({
      next: ({ catalog, categories, business }) => {
        if (this.businessId <= 0 || this.catalogId <= 0) {
          return;
        }

        this.catalog.set(catalog);
        this.categories.set(categories ?? []);
        this.business.set(business);
        this.copySuccess.set(false);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error cargando catálogo:', err);
        this.catalog.set(null);
        this.categories.set([]);
        this.business.set(null);
        this.loadError.set('No pudimos cargar el catálogo. Intentá nuevamente.');
        this.loading.set(false);
      },
    });
  }

  goToCreateCategory(): void {
    this.router.navigate([
      '/business',
      this.businessId,
      'catalogs',
      this.catalogId,
      'categories',
      'create',
    ]);
  }

  goToEditCategory(categoryId: number): void {
    this.router.navigate([
      '/business',
      this.businessId,
      'catalogs',
      this.catalogId,
      'categories',
      categoryId,
      'edit',
    ]);
  }

  goBackToCatalogs(): void {
    this.router.navigate(['/business', this.businessId, 'catalogs']);
  }

  goToEditCatalog(): void {
    this.router.navigate([
      '/business',
      this.businessId,
      'catalogs',
      this.catalogId,
      'edit',
    ]);
  }

  copyPublicLink(): void {
    const url = this.publicCatalogUrl();
    if (!url) {
      return;
    }

    navigator.clipboard.writeText(url).then(() => {
      this.copySuccess.set(true);
      setTimeout(() => this.copySuccess.set(false), 1600);
    }).catch((err: unknown) => {
      console.error('Error copiando enlace:', err);
      this.copySuccess.set(false);
    });
  }

  openPublicCatalog(): void {
    const url = this.publicCatalogUrl();
    if (!url) {
      return;
    }

    window.open(url, '_blank', 'noopener,noreferrer');
  }
}
