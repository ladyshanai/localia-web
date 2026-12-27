import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { switchMap, tap } from 'rxjs';

import { CartBarComponent } from '../../../order/components/cart-bar/cart-bar.component';
import { CartService } from '../../../order/services/cart.service';
import { ItemPriceComponent } from '../../components/item-price/item-price.component';
import { TableBarComponent } from '../../components/table-bar/table-bar.component';
import { PublicMenuResponse, PublicItem, PublicTable } from '../../models/public-menu';
import { PublicMenuService } from '../../services/public-menu.service';

@Component({
  selector: 'app-public-menu',
  imports: [ItemPriceComponent, TableBarComponent, CartBarComponent],
  templateUrl: './public-menu.component.html',
  styleUrl: './public-menu.component.css',
})
export class PublicMenuComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly publicMenuService = inject(PublicMenuService);
  private readonly cart = inject(CartService);

  businessSlug = '';
  /** Presente solo si se entró con el QR de una mesa. */
  tableCode: string | null = null;

  readonly table = signal<PublicTable | null>(null);
  readonly menuData = signal<PublicMenuResponse | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly notAvailable = signal(false);

  readonly featuredItems = computed<PublicItem[]>(() => {
    const data = this.menuData();
    if (!data) return [];
    return data.categories.flatMap((c) => c.items).filter((item) => item.featured);
  });

  readonly primaryColor = computed(
    () => this.menuData()?.business.primaryColor || '#6b7280'
  );
  readonly secondaryColor = computed(
    () => this.menuData()?.business.secondaryColor || '#d1d5db'
  );
  readonly failedImages = signal<Set<number>>(new Set());

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const businessSlug = params.get('businessSlug')?.trim() ?? '';
      this.tableCode = params.get('tableCode');
      if (this.tableCode) this.cart.open(this.tableCode);

      if (!businessSlug && !this.tableCode) {
        this.businessSlug = '';
        this.menuData.set(null);
        this.error.set('Este menú no está disponible.');
        this.notAvailable.set(true);
        this.loading.set(false);
        return;
      }

      this.businessSlug = businessSlug;
      this.menuData.set(null);
      this.failedImages.set(new Set());
      this.error.set(null);
      this.notAvailable.set(false);
      this.loadMenu();
    });
  }

  loadMenu(): void {
    if (!this.businessSlug && !this.tableCode) {
      this.error.set('Este menú no está disponible.');
      this.notAvailable.set(true);
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    this.notAvailable.set(false);
    this.menuData.set(null);
    this.failedImages.set(new Set());
    this.table.set(null);

    const menu = this.tableCode
      ? this.publicMenuService.getTable(this.tableCode).pipe(
          tap((table) => this.table.set(table)),
          switchMap((table) => this.publicMenuService.getMenu(table.businessSlug))
        )
      : this.publicMenuService.getMenu(this.businessSlug);

    menu.subscribe({
      next: (data) => {
        this.menuData.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error cargando menú público:', err);
        const notAvailable = err instanceof HttpErrorResponse && err.status === 404;
        this.notAvailable.set(notAvailable);
        this.error.set(
          notAvailable
            ? this.tableCode && !this.table()
              ? 'Este QR ya no es válido. Pedile ayuda al personal del local.'
              : 'Este menú no está disponible.'
            : 'No pudimos cargar el menú. Intentá nuevamente.'
        );
        this.loading.set(false);
      },
    });
  }

  goToItem(itemId: number): void {
    this.router.navigate(
      this.tableCode
        ? ['/mesa', this.tableCode, 'item', itemId]
        : ['/', this.businessSlug, 'item', itemId]
    );
  }

  hasVisibleImage(item: PublicItem): boolean {
    return Boolean(item.imageUrl) && !this.failedImages().has(item.id);
  }

  markImageAsFailed(itemId: number): void {
    this.failedImages.update((current) => {
      const next = new Set(current);
      next.add(itemId);
      return next;
    });
  }
}
