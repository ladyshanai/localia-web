import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { Business } from '../business/models/business';
import { BusinessService } from '../business/services/business.service';
import { BusinessContextService } from '../../core/services/business-context.service';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent implements OnInit {
  private readonly businessService = inject(BusinessService);
  private readonly businessContextService = inject(BusinessContextService);
  private readonly router = inject(Router);

  protected readonly selectedBusinessId = this.businessContextService.selectedBusinessId;

  businesses = signal<Business[]>([]);
  loadingBusinesses = signal(true);
  businessError = signal(false);
  hasBusiness = computed(() => this.businesses().length > 0);

  ngOnInit(): void {
    this.loadBusinesses();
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

  goToShareBusiness(): void {
    const businessId = this.selectedBusinessId();
    if (businessId === null) {
      return;
    }

    this.router.navigate(
      ['/business', businessId],
      { fragment: 'share' },
    );
  }
}
