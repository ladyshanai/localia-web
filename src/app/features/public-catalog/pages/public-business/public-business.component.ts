import { Location, NgOptimizedImage } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import {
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
  private readonly location = inject(Location);
  private readonly publicCatalogService = inject(PublicCatalogService);

  businessSlug = '';
  readonly businessData = signal<PublicBusinessPageResponse | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly notAvailable = signal(false);

  readonly primaryColor = computed(
    () => this.businessData()?.business.primaryColor || '#4f46e5'
  );
  readonly secondaryColor = computed(
    () => this.businessData()?.business.secondaryColor || '#a5b4fc'
  );

  readonly catalogs = computed(() => this.businessData()?.catalogs ?? []);

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const slug = params.get('businessSlug')?.trim() ?? '';

      if (!slug) {
        this.businessSlug = '';
        this.businessData.set(null);
        this.error.set('Este negocio no está disponible.');
        this.notAvailable.set(true);
        this.loading.set(false);
        return;
      }

      this.businessSlug = slug;
      this.businessData.set(null);
      this.error.set(null);
      this.notAvailable.set(false);
      this.loadBusiness();
    });
  }

  loadBusiness(): void {
    if (!this.businessSlug) {
      this.error.set('Este negocio no está disponible.');
      this.notAvailable.set(true);
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    this.notAvailable.set(false);
    this.businessData.set(null);

    this.publicCatalogService.getPublicBusiness(this.businessSlug).subscribe({
      next: (data) => {
        this.businessData.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error cargando negocio público:', err);
        const notAvailable = err instanceof HttpErrorResponse && err.status === 404;
        this.notAvailable.set(notAvailable);
        this.error.set(
          notAvailable
            ? 'Este negocio no está disponible.'
            : 'No pudimos cargar el negocio. Intentá nuevamente.'
        );
        this.loading.set(false);
      },
    });
  }

  goBack(): void {
    this.location.back();
  }

  goToCatalog(catalogId: number): void {
    this.router.navigate(['/', this.businessSlug, 'catalog', catalogId]);
  }
}
