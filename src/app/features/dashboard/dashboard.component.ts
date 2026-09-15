import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import QRCode from 'qrcode';

import { Business } from '../business/models/business';
import { BusinessService } from '../business/services/business.service';
import { BusinessContextService } from '../../core/services/business-context.service';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent implements OnInit, OnDestroy {
  private readonly businessService = inject(BusinessService);
  private readonly businessContextService = inject(BusinessContextService);
  private readonly router = inject(Router);
  private readonly autoplayDelayMs = 8000;
  private autoplayTimer: number | undefined;

  protected readonly selectedBusinessId = this.businessContextService.selectedBusinessId;

  businesses = signal<Business[]>([]);
  loadingBusinesses = signal(true);
  businessError = signal(false);
  currentSlide = signal(0);
  isPaused = signal(false);
  hasBusiness = computed(() => this.businesses().length > 0);
  readonly shareQrDataUrl = signal('');

  readonly slideCount = 3;
  readonly heroQrDataUrl = signal('');
  private readonly shareDemoUrl = 'https://localia.app/cafe-rincon';

  ngOnInit(): void {
    this.loadBusinesses();
    this.startAutoplay();
    this.generateHeroQr();
    this.generateShareQr();
  }

  ngOnDestroy(): void {
    this.stopAutoplay();
  }

  pauseAutoplay(): void {
    this.isPaused.set(true);
  }

  resumeAutoplay(): void {
    this.isPaused.set(false);
  }

  startAutoplay(): void {
    this.stopAutoplay();
    this.autoplayTimer = window.setInterval(() => {
      if (!this.isPaused()) {
        this.goToNextSlide();
      }
    }, this.autoplayDelayMs);
  }

  stopAutoplay(): void {
    if (this.autoplayTimer !== undefined) {
      window.clearInterval(this.autoplayTimer);
      this.autoplayTimer = undefined;
    }
  }

  loadBusinesses(): void {
    this.loadingBusinesses.set(true);
    this.businessError.set(false);

    this.businessService.getBusinesses().subscribe({
      next: (businesses) => {
        this.businesses.set(businesses ?? []);
        this.loadingBusinesses.set(false);
      },

      error: (error) => {
        console.error('Error cargando negocios:', error);

        this.businesses.set([]);
        this.businessError.set(true);
        this.loadingBusinesses.set(false);
      }
    });
  }

  goToPreviousSlide(): void {
    this.currentSlide.set(
      (this.currentSlide() - 1 + this.slideCount) % this.slideCount
    );
  }

  goToNextSlide(): void {
    this.currentSlide.set((this.currentSlide() + 1) % this.slideCount);
  }

  goToSlide(index: number): void {
    const normalizedIndex = (index + this.slideCount) % this.slideCount;
    this.currentSlide.set(normalizedIndex);
  }

  goToBusinessDetail(businessId: number): void {
    this.router.navigate(['/business', businessId]);
  }

  goToCreateBusiness(): void {
    this.router.navigate(['/business/create']);
  }

  goToEditBusiness(): void {
    if (!this.hasBusiness()) {
      this.router.navigate(['/business/create']);
      return;
    }

    const business = this.businesses()[0];

    this.router.navigate(['/business', business.id, 'edit']);
  }

  goToCreateCatalog(): void {
    if (!this.hasBusiness()) {
      this.router.navigate(['/business/create']);
      return;
    }

    const business = this.businesses()[0];

    this.router.navigate(['/business', business.id, 'catalogs', 'create']);
  }

  goToCatalogManagement(): void {
    const businessId = this.selectedBusinessId();
    if (businessId === null) {
      return;
    }

    this.router.navigate(['/business', businessId, 'catalogs']);
  }

  goToShareBusiness(): void {
    const businessId = this.selectedBusinessId();
    if (businessId === null) {
      return;
    }

    this.router.navigate(['/business', businessId], { fragment: 'share' });
  }

  getSlideTransform(): string {
    return `translateX(-${this.currentSlide() * 100}%)`;
  }

  onProductImageError(event: Event, product: 'cappuccino' | 'medialunas'): void {
    const target = event.target as HTMLImageElement | null;
    if (!target) {
      return;
    }

    target.style.display = 'none';
    const parent = target.parentElement;
    if (!parent) {
      return;
    }

    const fallback = parent.querySelector<HTMLElement>(
      product === 'cappuccino' ? '.mini-product-fallback--coffee' : '.mini-product-fallback--medialunas'
    );

    if (fallback) {
      fallback.style.display = 'flex';
    }
  }

  private generateHeroQr(): void {
    QRCode.toDataURL(this.shareDemoUrl, {
      width: 150,
      margin: 1,
      color: {
        dark: '#1d2b1d',
        light: '#f9f7f2',
      },
    })
      .then((dataUrl: string) => this.heroQrDataUrl.set(dataUrl))
      .catch((error: unknown) => {
        console.error('Error generando QR del slide 1:', error);
        this.heroQrDataUrl.set('');
      });
  }

  private generateShareQr(): void {
    QRCode.toDataURL(this.shareDemoUrl, {
      width: 180,
      margin: 1,
      color: {
        dark: '#1d2b1d',
        light: '#f9f7f2',
      },
    })
      .then((dataUrl: string) => this.shareQrDataUrl.set(dataUrl))
      .catch((error: unknown) => {
        console.error('Error generando QR del slide 3:', error);
        this.shareQrDataUrl.set('');
      });
  }
}
