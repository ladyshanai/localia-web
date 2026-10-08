import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { PublicItemDetailResponse } from '../../models/public-catalog';
import { PublicCatalogService } from '../../services/public-catalog.service';

@Component({
  selector: 'app-public-item-detail',
  imports: [CurrencyPipe],
  templateUrl: './public-item-detail.component.html',
  styleUrl: './public-item-detail.component.css',
})
export class PublicItemDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly publicCatalogService = inject(PublicCatalogService);

  businessSlug = '';
  catalogId = 0;
  itemId = 0;

  readonly itemData = signal<PublicItemDetailResponse | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly notAvailable = signal(false);
  readonly imageFailed = signal(false);

  readonly primaryColor = computed(
    () => this.itemData()?.business.primaryColor || '#4f46e5'
  );
  readonly secondaryColor = computed(
    () => this.itemData()?.business.secondaryColor || '#a5b4fc'
  );
  readonly whatsappLink = computed(() => {
    const data = this.itemData();

    if (!data || !data.catalog.whatsappEnabled) {
      return null;
    }

    const whatsapp = data.business.whatsapp?.replace(/\D/g, '') ?? '';

    if (!whatsapp) {
      return null;
    }

    const publicItemUrl = window.location.href;
    const message = encodeURIComponent(
      `Hola, quisiera consultar por ${data.item.name} de ${data.business.name}.\n\n${publicItemUrl}`
    );
    return `https://wa.me/${whatsapp}?text=${message}`;
  });
  readonly hasVisibleImage = computed(
    () => Boolean(this.itemData()?.item.imageUrl) && !this.imageFailed()
  );

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const businessSlug = params.get('businessSlug')?.trim() ?? '';
      const catalogId = Number(params.get('catalogId'));
      const itemId = Number(params.get('itemId'));

      if (
        !businessSlug ||
        !Number.isInteger(catalogId) ||
        catalogId <= 0 ||
        !Number.isInteger(itemId) ||
        itemId <= 0
      ) {
        this.businessSlug = '';
        this.catalogId = 0;
        this.itemId = 0;
        this.itemData.set(null);
        this.imageFailed.set(false);
        this.error.set('Este producto o servicio no está disponible.');
        this.notAvailable.set(true);
        this.loading.set(false);
        return;
      }

      this.businessSlug = businessSlug;
      this.catalogId = catalogId;
      this.itemId = itemId;
      this.itemData.set(null);
      this.imageFailed.set(false);
      this.error.set(null);
      this.notAvailable.set(false);
      this.loadItem();
    });
  }

  loadItem(): void {
    if (
      !this.businessSlug ||
      !Number.isInteger(this.catalogId) ||
      this.catalogId <= 0 ||
      !Number.isInteger(this.itemId) ||
      this.itemId <= 0
    ) {
      this.error.set('Este producto o servicio no está disponible.');
      this.notAvailable.set(true);
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    this.notAvailable.set(false);
    this.itemData.set(null);
    this.imageFailed.set(false);

    this.publicCatalogService.getPublicItem(this.businessSlug, this.catalogId, this.itemId).subscribe({
      next: (data) => {
        this.itemData.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error cargando item público:', err);
        const notAvailable = err instanceof HttpErrorResponse && err.status === 404;
        this.notAvailable.set(notAvailable);
        this.error.set(
          notAvailable
            ? 'Este producto o servicio no está disponible.'
            : 'No pudimos cargar el producto o servicio. Intentá nuevamente.'
        );
        this.loading.set(false);
      },
    });
  }

  goBackToCatalog(): void {
    this.router.navigate(['/', this.businessSlug, 'catalog', this.catalogId]);
  }

  markImageAsFailed(): void {
    this.imageFailed.set(true);
  }
}
