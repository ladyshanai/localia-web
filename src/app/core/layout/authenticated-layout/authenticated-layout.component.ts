import { Component, DestroyRef, OnInit, OnDestroy, inject, signal, HostListener } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';

import { AuthService } from '../../../features/auth/services/auth.service';
import { Business } from '../../../features/business/models/business';
import { BusinessService } from '../../../features/business/services/business.service';
import { BusinessContextService } from '../../services/business-context.service';

@Component({
  selector: 'app-authenticated-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './authenticated-layout.component.html',
  styleUrl: './authenticated-layout.component.css',
})
export class AuthenticatedLayoutComponent implements OnInit, OnDestroy {
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly businessService = inject(BusinessService);
  private readonly businessContextService = inject(BusinessContextService);

  protected readonly user = this.authService.getCurrentUser();
  protected readonly selectedBusinessId = this.businessContextService.selectedBusinessId;
  protected readonly businesses = signal<Business[]>([]);
  protected readonly businessesLoading = signal(false);
  protected readonly businessDropdownOpen = signal(false);
  protected readonly mobileMenuOpen = signal(false);

  ngOnInit(): void {
    this.loadBusinesses();
    this.syncBusinessContextFromUrl();

    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => {
        this.syncBusinessContextFromUrl();
        this.closeMobileMenu();
      });
  }

  ngOnDestroy(): void {
    this.restoreBodyScroll();
  }

  protected toggleBusinessDropdown(): void {
    this.businessDropdownOpen.update((open) => !open);
  }

  protected closeBusinessDropdown(): void {
    this.businessDropdownOpen.set(false);
  }

  protected openMobileMenu(): void {
    this.mobileMenuOpen.set(true);
    this.preventBodyScroll();
  }

  protected closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
    this.restoreBodyScroll();
  }

  protected toggleMobileMenu(): void {
    if (this.mobileMenuOpen()) {
      this.closeMobileMenu();
    } else {
      this.openMobileMenu();
    }
  }

  private preventBodyScroll(): void {
    document.body.style.overflow = 'hidden';
  }

  private restoreBodyScroll(): void {
    document.body.style.overflow = '';
  }

  @HostListener('document:keydown.escape')
  protected onEscapeKey(): void {
    if (this.mobileMenuOpen()) {
      this.closeMobileMenu();
    }
  }

  protected onOverlayClick(): void {
    this.closeMobileMenu();
  }

  protected getSelectedBusinessName(): string {
    const id = this.selectedBusinessId();
    if (id === null) return 'Seleccioná un negocio';
    const business = this.businesses().find((b) => b.id === id);
    return business?.name ?? 'Seleccioná un negocio';
  }

  protected selectBusiness(businessId: number): void {
    this.businessContextService.setBusinessId(businessId);
    this.router.navigate(['/business', businessId]);
    this.closeBusinessDropdown();
    this.closeMobileMenu();
  }

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (
      this.businessDropdownOpen() &&
      !target.closest('.business-selector')
    ) {
      this.closeBusinessDropdown();
    }
  }

  protected onBusinessChange(event: Event): void {
    const target = event.target as HTMLSelectElement | null;
    const rawValue = target?.value;

    if (!rawValue) {
      return;
    }

    const nextBusinessId = Number(rawValue);

    if (!Number.isInteger(nextBusinessId) || nextBusinessId <= 0) {
      return;
    }

    this.businessContextService.setBusinessId(nextBusinessId);
    this.router.navigate(['/business', nextBusinessId]);
  }

  protected isDashboardSection(): boolean {
    return this.router.url === '/dashboard';
  }

  protected isBusinessSection(): boolean {
    return /^\/business\/\d+(?:\/edit)?$/.test(this.router.url);
  }

  protected isCatalogsSection(): boolean {
    return /^\/business\/\d+\/catalogs(?:\/.*)?$/.test(this.router.url);
  }

  protected isCreateBusinessSection(): boolean {
    return this.router.url === '/business/create';
  }

  protected getCurrentBusinessId(): number | null {
    return this.selectedBusinessId() ?? this.getBusinessIdFromUrl();
  }

  protected goToBusiness(): void {
    const id = this.getCurrentBusinessId();

    if (id !== null) {
      this.router.navigate(['/business', id]);
    }
  }

  protected goToCatalogs(): void {
    const id = this.getCurrentBusinessId();

    if (id !== null) {
      this.router.navigate(['/business', id, 'catalogs']);
    }
  }

  private loadBusinesses(): void {
    this.businessesLoading.set(true);

    this.businessService.getBusinesses().subscribe({
      next: (businesses) => {
        const normalizedBusinesses = businesses ?? [];
        this.businesses.set(normalizedBusinesses);
        this.businessesLoading.set(false);

        const selectedBusinessId = this.businessContextService.selectedBusinessId();
        if (
          selectedBusinessId !== null &&
          !normalizedBusinesses.some((business) => business.id === selectedBusinessId)
        ) {
          this.businessContextService.clear();
        }
      },
      error: () => {
        this.businesses.set([]);
        this.businessesLoading.set(false);
      },
    });
  }

  private syncBusinessContextFromUrl(): void {
    const businessId = this.getBusinessIdFromUrl();

    if (businessId === null) {
      return;
    }

    this.businessContextService.setBusinessId(businessId);
  }

  private getBusinessIdFromUrl(): number | null {
    const match = this.router.url.match(/\/business\/(\d+)(?:\/|$)/);

    if (!match) {
      return null;
    }

    const businessId = Number(match[1]);
    return Number.isNaN(businessId) || businessId <= 0 ? null : businessId;
  }

  protected logout(): void {
    this.authService.logout();
    this.businessContextService.clear();
    this.router.navigate(['/login']);
  }
}
