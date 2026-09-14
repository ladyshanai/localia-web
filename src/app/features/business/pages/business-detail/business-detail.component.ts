import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import QRCode from 'qrcode';

import { Business } from '../../models/business';
import { BusinessService } from '../../services/business.service';
import { Catalog } from '../../../catalog/models/catalog';
import { CatalogService } from '../../../catalog/services/catalog.service';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { environment } from '../../../../../environments/environment';

@Component({
  selector: 'app-business-detail',
  imports: [ConfirmDialogComponent],
  templateUrl: './business-detail.component.html',
  styleUrl: './business-detail.component.css',
})
export class BusinessDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly businessService = inject(BusinessService);
  private readonly catalogService = inject(CatalogService);

  businessId: number | null = null;

  readonly business = signal<Business | null>(null);
  readonly catalogs = signal<Catalog[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly copySuccess = signal(false);
  readonly qrDataUrl = signal('');
  readonly publicationLoading = signal(false);
  readonly publicationError = signal<string | null>(null);
  readonly showUnpublishDialog = signal(false);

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
    this.route.paramMap.subscribe((params) => {
      const businessId = Number(params.get('businessId'));

      if (!Number.isInteger(businessId) || businessId <= 0) {
        this.businessId = null;
        this.business.set(null);
        this.catalogs.set([]);
        this.error.set(true);
        this.loading.set(false);
        return;
      }

      this.businessId = businessId;
      this.loadBusiness();
    });
  }

  loadBusiness(): void {
    const currentBusinessId = this.businessId;

    if (currentBusinessId === null || !Number.isInteger(currentBusinessId) || currentBusinessId <= 0) {
      this.error.set(true);
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.error.set(false);

    forkJoin({
      business: this.businessService.getBusinessById(currentBusinessId),
      catalogs: this.catalogService.getCatalogs(currentBusinessId),
    }).subscribe({
      next: ({ business, catalogs }) => {
        if (this.businessId !== currentBusinessId) {
          return;
        }

        this.business.set(business);
        this.catalogs.set(catalogs ?? []);
        this.copySuccess.set(false);
        this.updateQrCode();
        this.loading.set(false);
      },
      error: () => {
        if (this.businessId !== currentBusinessId) {
          return;
        }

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
    if (this.businessId === null) {
      return;
    }

    this.router.navigate(['/business', this.businessId, 'edit']);
  }

  goToCreateCatalog(): void {
    if (this.businessId === null) {
      return;
    }

    this.router.navigate(['/business', this.businessId, 'catalogs', 'create']);
  }

  goToCatalogList(): void {
    if (this.businessId === null) {
      return;
    }

    this.router.navigate(['/business', this.businessId, 'catalogs']);
  }

  goToCatalog(catalogId: number): void {
    if (this.businessId === null) {
      return;
    }

    this.router.navigate(['/business', this.businessId, 'catalogs', catalogId]);
  }

  publishBusiness(): void {
    if (this.businessId === null) {
      return;
    }

    this.publicationLoading.set(true);
    this.publicationError.set(null);

    this.businessService.updatePublication(this.businessId, true).subscribe({
      next: (business) => {
        if (this.businessId === null) {
          return;
        }

        this.business.set(business);
        this.publicationLoading.set(false);
        this.copySuccess.set(false);
        this.updateQrCode();
      },
      error: (err: unknown) => {
        this.publicationError.set(this.getPublicationErrorMessage(err));
        this.publicationLoading.set(false);
      },
    });
  }

  unpublishBusiness(): void {
    if (this.businessId === null) {
      return;
    }

    this.publicationLoading.set(true);
    this.publicationError.set(null);

    this.businessService.updatePublication(this.businessId, false).subscribe({
      next: (business) => {
        if (this.businessId === null) {
          return;
        }

        this.business.set(business);
        this.publicationLoading.set(false);
        this.copySuccess.set(false);
        this.updateQrCode();
        this.showUnpublishDialog.set(false);
      },
      error: (err: unknown) => {
        this.publicationError.set(this.getPublicationErrorMessage(err));
        this.publicationLoading.set(false);
        this.showUnpublishDialog.set(false);
      },
    });
  }

  openUnpublishDialog(): void {
    this.publicationError.set(null);
    this.showUnpublishDialog.set(true);
  }

  closeUnpublishDialog(): void {
    if (!this.publicationLoading()) {
      this.showUnpublishDialog.set(false);
    }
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

  private getShareMessage(): string | null {
    const business = this.business();
    if (!business) {
      return null;
    }

    if (business.active !== true) {
      return 'El negocio no está activo.';
    }

    if (business.published !== true) {
      return 'Publicá tu negocio para habilitar el enlace público y el código QR.';
    }

    return null;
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

  private getPublicationErrorMessage(err: unknown): string {
    const message = this.extractErrorMessage(err);
    return message || 'No pudimos actualizar la publicación.';
  }

  private extractErrorMessage(err: unknown): string {
    if (!err || typeof err !== 'object') {
      return '';
    }

    const candidate = err as { error?: unknown; message?: unknown };
    const backendError = candidate.error;

    if (typeof backendError === 'string' && backendError.trim()) {
      return backendError;
    }

    if (backendError && typeof backendError === 'object') {
      const backendMessage = backendError as { message?: unknown; error?: unknown; detail?: unknown };
      if (typeof backendMessage.message === 'string' && backendMessage.message.trim()) {
        return backendMessage.message;
      }
      if (typeof backendMessage.detail === 'string' && backendMessage.detail.trim()) {
        return backendMessage.detail;
      }
      if (typeof backendMessage.error === 'string' && backendMessage.error.trim()) {
        return backendMessage.error;
      }
    }

    if (typeof candidate.message === 'string' && candidate.message.trim()) {
      return candidate.message;
    }

    return '';
  }

  private getQrFilename(): string {
    const slug = this.business()?.slug ?? 'localia';
    return `${slug}-localia-qr`;
  }
}
