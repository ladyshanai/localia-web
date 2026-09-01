import { CurrencyPipe } from '@angular/common';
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

  readonly businessSlug = this.route.snapshot.paramMap.get('businessSlug') ?? '';
  readonly catalogId = Number(this.route.snapshot.paramMap.get('catalogId'));

  readonly catalogData = signal<PublicCatalogResponse | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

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

  ngOnInit(): void {
    if (!this.businessSlug || Number.isNaN(this.catalogId) || this.catalogId <= 0) {
      this.error.set('No pudimos identificar el catálogo.');
      this.loading.set(false);
      return;
    }

    this.publicCatalogService.getPublicCatalog(this.businessSlug, this.catalogId).subscribe({
      next: (data) => {
        this.catalogData.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error cargando catálogo público:', err);
        this.error.set('No pudimos cargar el catálogo. Intentá nuevamente.');
        this.loading.set(false);
      },
    });
  }

  goToBusiness(): void {
    this.router.navigate(['/', this.businessSlug]);
  }
}
