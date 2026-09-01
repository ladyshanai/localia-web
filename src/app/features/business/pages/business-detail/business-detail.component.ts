import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import QRCode from 'qrcode';

import { Business } from '../../models/business';
import { BusinessService } from '../../services/business.service';
import { Catalog } from '../../../catalog/models/catalog';
import { CatalogService } from '../../../catalog/services/catalog.service';
import { environment } from '../../../../../environments/environment';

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
  readonly copySuccess = signal(false);
  readonly qrDataUrl = signal('');

  readonly hasCatalogs = computed(() => this.catalogs().length > 0);
  readonly catalogCount = computed(() => this.catalogs().length);
  readonly publicBusinessUrl = computed(() => {
    const slug = this.business()?.slug ?? '';
    if (!slug) {
      return '';
    }

    const baseUrl = environment.publicWebUrl.replace(/\/+$/, '');
    return `${baseUrl}/${slug}`;
  });
  readonly canShareBusiness = computed(() => {
    const business = this.business();
    return Boolean(business?.active === true && business?.published === true && this.publicBusinessUrl());
  });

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
        this.copySuccess.set(false);
        this.updateQrCode();
        this.loading.set(false);
      },
      error: () => {
        this.error.set(true);
        this.qrDataUrl.set('');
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

  copyPublicLink(): void {
    const url = this.publicBusinessUrl();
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

  openPublicBusiness(): void {
    const url = this.publicBusinessUrl();
    if (!url) {
      return;
    }

    window.open(url, '_blank', 'noopener,noreferrer');
  }

  downloadQr(): void {
    const qrUrl = this.qrDataUrl();
    if (!qrUrl) {
      return;
    }

    const link = document.createElement('a');
    link.href = qrUrl;
    link.download = `${this.getQrFilename()}.png`;
    link.click();
  }

  private updateQrCode(): void {
    const url = this.publicBusinessUrl();
    if (!url || !this.canShareBusiness()) {
      this.qrDataUrl.set('');
      return;
    }

    QRCode.toDataURL(url, { width: 240, margin: 1 })
      .then((dataUrl: string) => this.qrDataUrl.set(dataUrl))
      .catch((err: unknown) => {
        console.error('Error generando QR:', err);
        this.qrDataUrl.set('');
      });
  }

  private getQrFilename(): string {
    const slug = this.business()?.slug ?? 'localia';
    return `${slug}-localia-qr`;
  }
}
