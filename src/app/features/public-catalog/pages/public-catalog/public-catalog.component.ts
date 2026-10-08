import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { PublicCatalogResponse, PublicItem } from '../../models/public-catalog';
import { PublicCatalogService } from '../../services/public-catalog.service';

@Component({
  selector: 'app-public-catalog',
  imports: [CurrencyPipe],
  templateUrl: './public-catalog.component.html',
  styleUrl: './public-catalog.component.css',
})
export class PublicCatalogComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly publicCatalogService = inject(PublicCatalogService);

  businessSlug = '';
  catalogId = 0;

  readonly catalogData = signal<PublicCatalogResponse | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly notAvailable = signal(false);

  readonly featuredItems = computed<PublicItem[]>(() => {
    const data = this.catalogData();
    if (!data) return [];
    return data.categories.flatMap((c) => c.items).filter((item) => item.featured);
  });

  readonly primaryColor = computed(
    () => this.catalogData()?.business.primaryColor || '#6b7280'
  );
  readonly secondaryColor = computed(
    () => this.catalogData()?.business.secondaryColor || '#d1d5db'
  );
  readonly businessName = computed(() => this.catalogData()?.business.name ?? '');
  readonly failedImages = signal<Set<number>>(new Set());

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const businessSlug = params.get('businessSlug')?.trim() ?? '';
      const catalogId = Number(params.get('catalogId'));

      if (!businessSlug || !Number.isInteger(catalogId) || catalogId <= 0) {
        this.businessSlug = '';
        this.catalogId = 0;
        this.catalogData.set(null);
        this.error.set('Este catálogo no está disponible.');
        this.notAvailable.set(true);
        this.loading.set(false);
        return;
      }

      this.businessSlug = businessSlug;
      this.catalogId = catalogId;
      this.catalogData.set(null);
      this.failedImages.set(new Set());
      this.error.set(null);
      this.notAvailable.set(false);
      this.loadCatalog();
    });
  }

  loadCatalog(): void {
    if (!this.businessSlug || !Number.isInteger(this.catalogId) || this.catalogId <= 0) {
      this.error.set('Este catálogo no está disponible.');
      this.notAvailable.set(true);
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    this.notAvailable.set(false);
    this.catalogData.set(null);
    this.failedImages.set(new Set());

    this.publicCatalogService.getPublicCatalog(this.businessSlug, this.catalogId).subscribe({
      next: (data) => {
        this.catalogData.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error cargando catálogo público:', err);
        const notAvailable = err instanceof HttpErrorResponse && err.status === 404;
        this.notAvailable.set(notAvailable);
        this.error.set(
          notAvailable
            ? 'Este catálogo no está disponible.'
            : 'No pudimos cargar el catálogo. Intentá nuevamente.'
        );
        this.loading.set(false);
      },
    });
  }

  goToBusiness(): void {
    this.router.navigate(['/', this.businessSlug]);
  }

  goToItem(itemId: number): void {
    this.router.navigate(['/', this.businessSlug, 'catalog', this.catalogId, 'item', itemId]);
  }

  hasVisibleImage(item: PublicItem): boolean {
    return Boolean(item.imageUrl) && !this.failedImages().has(item.id);
  }

  markImageAsFailed(itemId: number): void {
    this.failedImages.update((current) => {
      const next = new Set(current);
      next.add(itemId);
      return next;
    });
  }
}
