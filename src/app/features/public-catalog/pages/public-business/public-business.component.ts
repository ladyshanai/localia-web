import { NgOptimizedImage } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import {
  PublicBusiness,
  PublicBusinessPageResponse,
} from '../../models/public-catalog';
import { PublicCatalogService } from '../../services/public-catalog.service';

@Component({
  selector: 'app-public-business',
  imports: [NgOptimizedImage],
  templateUrl: './public-business.component.html',
  styleUrl: './public-business.component.css',
})
export class PublicBusinessComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly publicCatalogService = inject(PublicCatalogService);

  readonly businessSlug = this.route.snapshot.paramMap.get('businessSlug') ?? '';
  readonly businessData = signal<PublicBusinessPageResponse | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly primaryColor = computed(
    () => this.businessData()?.business.primaryColor || '#4f46e5'
  );
  readonly secondaryColor = computed(
    () => this.businessData()?.business.secondaryColor || '#a5b4fc'
  );

  readonly catalogs = computed(() => this.businessData()?.catalogs ?? []);

  ngOnInit(): void {
    if (!this.businessSlug) {
      this.error.set('No pudimos identificar el negocio.');
      this.loading.set(false);
      return;
    }

    this.publicCatalogService.getPublicBusiness(this.businessSlug).subscribe({
      next: (data) => {
        this.businessData.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error cargando negocio público:', err);
        this.error.set('No pudimos cargar el negocio. Intentá nuevamente.');
        this.loading.set(false);
      },
    });
  }

  goToCatalog(catalogId: number): void {
    this.router.navigate(['/', this.businessSlug, 'catalog', catalogId]);
  }
}
