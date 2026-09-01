import { Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthService } from '../../../features/auth/services/auth.service';
import { BusinessService } from '../../../features/business/services/business.service';

@Component({
  selector: 'app-authenticated-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './authenticated-layout.component.html',
  styleUrl: './authenticated-layout.component.css',
})
export class AuthenticatedLayoutComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly businessService = inject(BusinessService);

  protected readonly user = this.authService.getCurrentUser();
  protected readonly businessId = signal<number | null>(null);

  ngOnInit(): void {
    const routeBusinessId = this.getBusinessIdFromUrl();
    if (routeBusinessId) {
      this.businessId.set(routeBusinessId);
      return;
    }

    this.businessService.getBusinesses().subscribe({
      next: (businesses) => {
        const first = businesses?.[0];
        if (first) {
          this.businessId.set(first.id);
        }
      },
      error: () => {},
    });
  }

  protected getCurrentBusinessId(): number | null {
    return this.businessId() ?? this.getBusinessIdFromUrl();
  }

  protected isSection(segment: string): boolean {
    return this.router.url.includes(`/${segment}`);
  }

  protected isCatalogsSection(): boolean {
    return /\/business\/\d+\/catalogs(?:\/|$)/.test(this.router.url);
  }

  protected goToBusiness(): void {
    const id = this.getCurrentBusinessId();
    if (id) {
      this.router.navigate(['/business', id]);
    }
  }

  protected goToCatalogs(): void {
    const id = this.getCurrentBusinessId();
    if (id) {
      this.router.navigate(['/business', id, 'catalogs']);
    }
  }

  private getBusinessIdFromUrl(): number | null {
    const match = this.router.url.match(/\/business\/(\d+)(?:\/|$)/);
    if (!match) {
      return null;
    }

    const businessId = Number(match[1]);
    return Number.isNaN(businessId) || businessId <= 0 ? null : businessId;
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
