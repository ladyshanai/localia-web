import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

import { Business } from '../business/models/business';
import { BusinessService } from '../business/services/business.service';
import { BusinessContextService } from '../../core/services/business-context.service';
import { DashboardHeroComponent } from './components/dashboard-hero/dashboard-hero.component';
import { CatalogService } from '../catalog/services/catalog.service';
import { environment } from '../../../environments/environment';

type DashboardBusinessCard = {
  business: Business;
  catalogCount: number | null;
};

@Component({
  selector: 'app-dashboard',
  imports: [DashboardHeroComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent implements OnInit {
  private readonly businessService = inject(BusinessService);
  private readonly catalogService = inject(CatalogService);
  private readonly businessContextService = inject(BusinessContextService);
  private readonly router = inject(Router);
  private readonly syncSelectedBusinessFromBusinesses = effect(() => {
    const businesses = this.businessCards().map((card) => card.business);
    const selectedBusinessId = this.selectedBusinessId();

    if (selectedBusinessId === null || businesses.length === 0) {
      return;
    }

    if (!businesses.some((business) => business.id === selectedBusinessId)) {
      this.businessContextService.clear();
    }
  });

  protected readonly selectedBusinessId = this.businessContextService.selectedBusinessId;

  readonly businessCards = signal<DashboardBusinessCard[]>([]);
  readonly loadingBusinesses = signal(true);
  readonly businessError = signal(false);
  readonly hasBusiness = computed(() => this.businessCards().length > 0);
  readonly selectedBusiness = computed(() => {
    const id = this.selectedBusinessId();

    if (id === null) {
      return null;
    }

    return this.businessCards()
      .map((card) => card.business)
      .find((business) => business.id === id) ?? null;
  });

  ngOnInit(): void {
    this.loadBusinesses();
  }

  loadBusinesses(): void {
    this.loadingBusinesses.set(true);
    this.businessError.set(false);

    this.businessService.getBusinesses().subscribe({
      next: (businesses) => {
        const businessList = businesses ?? [];

        if (businessList.length === 0) {
          this.businessCards.set([]);
          this.loadingBusinesses.set(false);
          return;
        }

        forkJoin(
          businessList.map((business) =>
            this.catalogService.getCatalogs(business.id).pipe(
              map((catalogs) => ({
                business,
                catalogCount: catalogs?.length ?? 0,
              })),
              catchError(() =>
                of({
                  business,
                  catalogCount: null,
                })
              )
            )
          )
        ).subscribe({
          next: (cards) => {
            this.businessCards.set(cards);
            this.loadingBusinesses.set(false);
          },
          error: (error) => {
            console.error('Error cargando negocios:', error);
            this.businessCards.set([]);
            this.businessError.set(true);
            this.loadingBusinesses.set(false);
          },
        });
      },

      error: (error) => {
        console.error('Error cargando negocios:', error);

        this.businessCards.set([]);
        this.businessError.set(true);
        this.loadingBusinesses.set(false);
      }
    });
  }

  goToBusinessDetail(businessId: number): void {
    this.router.navigate(['/business', businessId]);
  }

  goToCreateBusiness(): void {
    this.router.navigate(['/business/create']);
  }


  openPublicBusiness(business: Business): void {
    const publicUrl = this.getPublicBusinessUrl(business);

    if (!publicUrl) {
      return;
    }

    window.open(publicUrl, '_blank', 'noopener,noreferrer');
  }

  getBusinessInitials(name: string): string {
    return name.trim().charAt(0).toUpperCase() || 'N';
  }

  getBusinessStatusLabel(business: Business): string {
    if (business.published) {
      return 'Publicado';
    }

    if (business.active === false) {
      return 'Inactivo';
    }

    return 'Borrador';
  }

  canViewPublicBusiness(business: Business): boolean {
    return Boolean(business.active === true && business.published === true && this.getPublicBusinessUrl(business));
  }

  getPublicBusinessUrl(business: Business): string {
    const slug = business.slug?.trim();
    if (!slug) {
      return '';
    }

    const baseUrl = environment.publicWebUrl.replace(/\/+$/, '');
    return baseUrl ? `${baseUrl}/${slug}` : '';
  }

}
