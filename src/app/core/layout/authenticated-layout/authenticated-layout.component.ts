import { Component, DestroyRef, OnInit, OnDestroy, inject, signal, HostListener } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter, timer } from 'rxjs';

import { AuthService } from '../../../features/auth/services/auth.service';
import { BusinessService } from '../../../features/business/services/business.service';
import { PaymentNoticeComponent } from '../../../features/payment/components/payment-notice/payment-notice.component';
import { BusinessContextService } from '../../services/business-context.service';

const SESSION_CHECK_MS = 10 * 60 * 1000;

@Component({
  selector: 'app-authenticated-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, PaymentNoticeComponent],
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
  protected readonly businesses = this.businessContextService.businesses;
  protected readonly isOwner = this.businessContextService.isOwner;
  protected readonly businessesLoading = signal(false);
  protected readonly businessDropdownOpen = signal(false);
  protected readonly mobileMenuOpen = signal(false);

  ngOnInit(): void {
    this.loadBusinesses();
    this.syncBusinessContextFromUrl();

    timer(0, SESSION_CHECK_MS)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.authService.renewSession());

    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => {
        this.syncBusinessContextFromUrl();
        this.reloadBusinessesIfUnknown();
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
    return this.businessContextService.selectedBusiness()?.name ?? 'Seleccioná un negocio';
  }

  protected selectBusiness(businessId: number): void {
    this.businessContextService.setBusinessId(businessId);
    this.router.navigate(
      this.isOwner() ? ['/business', businessId] : ['/business', businessId, 'menu']
    );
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

  protected isDashboardSection(): boolean {
    return this.router.url === '/dashboard';
  }

  protected isBusinessSection(): boolean {
    return /^\/business\/\d+(?:\/edit)?$/.test(this.router.url);
  }

  protected isMenuSection(): boolean {
    return /^\/business\/\d+\/menu(?:\/.*)?$/.test(this.router.url);
  }

  protected isTablesSection(): boolean {
    return /^\/business\/\d+\/tables$/.test(this.router.url);
  }

  protected isTeamSection(): boolean {
    return /^\/business\/\d+\/team$/.test(this.router.url);
  }

  protected isOrdersSection(): boolean {
    return /^\/business\/\d+\/orders$/.test(this.router.url);
  }

  protected isPaymentsSection(): boolean {
    return /^\/business\/\d+\/payments$/.test(this.router.url);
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

  protected goToMenu(): void {
    const id = this.getCurrentBusinessId();

    if (id !== null) {
      this.router.navigate(['/business', id, 'menu']);
    }
  }

  protected goToTables(): void {
    const id = this.getCurrentBusinessId();

    if (id !== null) {
      this.router.navigate(['/business', id, 'tables']);
    }
  }

  protected goToTeam(): void {
    const id = this.getCurrentBusinessId();

    if (id !== null) {
      this.router.navigate(['/business', id, 'team']);
    }
  }

  protected goToOrders(): void {
    const id = this.getCurrentBusinessId();

    if (id !== null) {
      this.router.navigate(['/business', id, 'orders']);
    }
  }

  protected goToPayments(): void {
    const id = this.getCurrentBusinessId();

    if (id !== null) {
      this.router.navigate(['/business', id, 'payments']);
    }
  }

  /** Un negocio recién creado todavía no está en la lista del menú. */
  private reloadBusinessesIfUnknown(): void {
    const id = this.getBusinessIdFromUrl();

    if (
      id !== null &&
      !this.businessesLoading() &&
      !this.businesses().some((business) => business.id === id)
    ) {
      this.loadBusinesses();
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
    this.businessContextService.businesses.set([]);
    this.router.navigate(['/login']);
  }
}
