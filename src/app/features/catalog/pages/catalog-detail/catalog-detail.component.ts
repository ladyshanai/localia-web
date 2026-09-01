import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';

import { Catalog } from '../../models/catalog';
import { Category } from '../../../category/models/category';
import { CatalogService } from '../../services/catalog.service';
import { CategoryService } from '../../../category/services/category.service';
import { CategorySectionComponent } from '../../../category/components/category-section/category-section.component';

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

  readonly businessId = Number(this.route.snapshot.paramMap.get('businessId'));
  readonly catalogId = Number(this.route.snapshot.paramMap.get('catalogId'));

  readonly catalog = signal<Catalog | null>(null);
  readonly categories = signal<Category[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);

  readonly hasCategories = computed(() => this.categories().length > 0);

  ngOnInit(): void {
    if (
      Number.isNaN(this.businessId) || this.businessId <= 0 ||
      Number.isNaN(this.catalogId) || this.catalogId <= 0
    ) {
      this.loadError.set('No pudimos identificar el catálogo.');
      this.loading.set(false);
      return;
    }

    this.loadCatalog();
  }

  loadCatalog(): void {
    this.loading.set(true);
    this.loadError.set(null);

    forkJoin({
      catalog: this.catalogService.getCatalog(this.businessId, this.catalogId),
      categories: this.categoryService.getCategories(this.businessId, this.catalogId),
    }).subscribe({
      next: ({ catalog, categories }) => {
        this.catalog.set(catalog);
        this.categories.set(categories ?? []);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error cargando catálogo:', err);
        this.catalog.set(null);
        this.categories.set([]);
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
}

