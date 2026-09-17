import { Component, OnDestroy, OnInit, inject, input, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import QRCode from 'qrcode';

import { Business } from '../../../business/models/business';
import { BusinessContextService } from '../../../../core/services/business-context.service';

@Component({
  selector: 'app-dashboard-hero',
  templateUrl: './dashboard-hero.component.html',
  styleUrl: './dashboard-hero.component.css',
})
export class DashboardHeroComponent implements OnInit, OnDestroy {
  private readonly businessContextService = inject(BusinessContextService);
  private readonly router = inject(Router);
  private readonly autoplayDelayMs = 8000;
  private autoplayTimer: number | undefined;
  private readonly shareDemoUrl = 'https://localia.app/cafe-rincon';

  readonly selectedBusiness = input<Business | null>(null);

  protected readonly selectedBusinessId = this.businessContextService.selectedBusinessId;
  protected readonly currentSlide = signal(0);
  protected readonly isPaused = signal(false);
  protected readonly slideCount = 3;
  protected readonly heroQrDataUrl = signal('');
  protected readonly shareQrDataUrl = signal('');

  protected readonly slide1Content = computed(() => {
    const business = this.selectedBusiness();

    if (!business) {
      return {
        eyebrow: 'TU NEGOCIO, SIEMPRE ACTUALIZADO',
        title: 'Creá tu catálogo y compartilo en minutos',
        description: 'Mostrá tus productos o servicios, compartí tu enlace o QR y llegá a más clientes.',
        buttonText: 'Crear mi negocio',
        action: 'create',
      };
    }

    if (business.published) {
      return {
        eyebrow: 'TU NEGOCIO ESTÁ PUBLICADO',
        title: `${business.name} está publicado`,
        description: 'Actualizá tus productos o servicios cuando quieras.\nLos cambios se reflejan automáticamente en tu catálogo público.',
        buttonText: 'Administrar catálogos',
        action: 'catalogs',
      };
    }

    return {
      eyebrow: 'TU NEGOCIO ESTÁ EN PREPARACIÓN',
      title: `Terminá de preparar ${business.name}`,
      description: 'Completá tu catálogo y publicalo cuando esté listo para compartir con tus clientes.',
      buttonText: 'Continuar configurando',
      action: 'configure',
    };
  });

  ngOnInit(): void {
    this.startAutoplay();
    this.generateHeroQr();
    this.generateShareQr();
  }

  ngOnDestroy(): void {
    this.stopAutoplay();
  }

  protected pauseAutoplay(): void {
    this.isPaused.set(true);
  }

  protected resumeAutoplay(): void {
    this.isPaused.set(false);
  }

  protected goToSlide(index: number): void {
    const normalizedIndex = (index + this.slideCount) % this.slideCount;
    this.currentSlide.set(normalizedIndex);
  }

  protected onSlide1Action(): void {
    const action = this.slide1Content().action;

    switch (action) {
      case 'create':
        this.goToCreateBusiness();
        break;
      case 'catalogs': {
        const businessId = this.selectedBusinessId();
        if (businessId !== null) {
          this.router.navigate(['/business', businessId, 'catalogs']);
        }
        break;
      }
      case 'configure': {
        const businessId = this.selectedBusinessId();
        if (businessId !== null) {
          this.router.navigate(['/business', businessId]);
        }
        break;
      }
    }
  }

  protected goToCreateBusiness(): void {
    this.router.navigate(['/business/create']);
  }

  protected goToCatalogManagement(): void {
    const businessId = this.selectedBusinessId();
    if (businessId === null) {
      return;
    }

    this.router.navigate(['/business', businessId, 'catalogs']);
  }

  protected goToShareBusiness(): void {
    const businessId = this.selectedBusinessId();
    if (businessId === null) {
      return;
    }

    this.router.navigate(['/business', businessId], { fragment: 'share' });
  }

  protected getSlideTransform(): string {
    return `translateX(-${this.currentSlide() * 100}%)`;
  }

  protected onProductImageError(event: Event, product: 'cappuccino' | 'medialunas'): void {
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

  private startAutoplay(): void {
    this.stopAutoplay();
    this.autoplayTimer = window.setInterval(() => {
      if (!this.isPaused()) {
        this.goToNextSlide();
      }
    }, this.autoplayDelayMs);
  }

  private stopAutoplay(): void {
    if (this.autoplayTimer !== undefined) {
      window.clearInterval(this.autoplayTimer);
      this.autoplayTimer = undefined;
    }
  }

  private goToNextSlide(): void {
    this.currentSlide.set((this.currentSlide() + 1) % this.slideCount);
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
