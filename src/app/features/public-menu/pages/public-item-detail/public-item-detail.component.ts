import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { switchMap, tap } from 'rxjs';

import { OptionGroup } from '../../../item/models/option-group';
import { ItemOrderFormComponent } from '../../../order/components/item-order-form/item-order-form.component';
import { CartLine } from '../../../order/models/cart';
import { CartService } from '../../../order/services/cart.service';
import { ItemPriceComponent } from '../../components/item-price/item-price.component';
import { TableBarComponent } from '../../components/table-bar/table-bar.component';
import { PublicItemDetailResponse, PublicTable } from '../../models/public-menu';
import { PublicMenuService } from '../../services/public-menu.service';

@Component({
  selector: 'app-public-item-detail',
  imports: [CurrencyPipe, ItemPriceComponent, TableBarComponent, ItemOrderFormComponent],
  templateUrl: './public-item-detail.component.html',
  styleUrl: './public-item-detail.component.css',
})
export class PublicItemDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly publicMenuService = inject(PublicMenuService);
  private readonly cart = inject(CartService);

  businessSlug = '';
  itemId = 0;
  /** Presente solo si se entró con el QR de una mesa. */
  tableCode: string | null = null;

  readonly table = signal<PublicTable | null>(null);
  readonly itemData = signal<PublicItemDetailResponse | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly notAvailable = signal(false);
  readonly imageFailed = signal(false);
  readonly cartFull = signal(false);

  readonly primaryColor = computed(
    () => this.itemData()?.business.primaryColor || '#4f46e5'
  );
  readonly secondaryColor = computed(
    () => this.itemData()?.business.secondaryColor || '#a5b4fc'
  );
  readonly whatsappLink = computed(() => {
    const data = this.itemData();

    if (!data) {
      return null;
    }

    const whatsapp = data.business.whatsapp?.replace(/\D/g, '') ?? '';

    if (!whatsapp) {
      return null;
    }

    // Sin el código de la mesa: este enlace se comparte.
    const publicItemUrl = `${window.location.origin}/${data.business.slug}/item/${data.item.id}`;
    const message = encodeURIComponent(
      `Hola, quisiera consultar por ${data.item.name} de ${data.business.name}.\n\n${publicItemUrl}`
    );
    return `https://wa.me/${whatsapp}?text=${message}`;
  });
  readonly hasVisibleImage = computed(
    () => Boolean(this.itemData()?.item.imageUrl) && !this.imageFailed()
  );

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const businessSlug = params.get('businessSlug')?.trim() ?? '';
      const itemId = Number(params.get('itemId'));
      this.tableCode = params.get('tableCode');
      if (this.tableCode) this.cart.open(this.tableCode);

      if (
        (!businessSlug && !this.tableCode) ||
        !Number.isInteger(itemId) ||
        itemId <= 0
      ) {
        this.businessSlug = '';
        this.itemId = 0;
        this.itemData.set(null);
        this.imageFailed.set(false);
        this.error.set('Este producto no está disponible.');
        this.notAvailable.set(true);
        this.loading.set(false);
        return;
      }

      this.businessSlug = businessSlug;
      this.itemId = itemId;
      this.itemData.set(null);
      this.imageFailed.set(false);
      this.error.set(null);
      this.notAvailable.set(false);
      this.loadItem();
    });
  }

  loadItem(): void {
    if (
      (!this.businessSlug && !this.tableCode) ||
      !Number.isInteger(this.itemId) ||
      this.itemId <= 0
    ) {
      this.error.set('Este producto no está disponible.');
      this.notAvailable.set(true);
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    this.notAvailable.set(false);
    this.itemData.set(null);
    this.imageFailed.set(false);
    this.table.set(null);

    const item = this.tableCode
      ? this.publicMenuService.getTable(this.tableCode).pipe(
          tap((table) => this.table.set(table)),
          switchMap((table) => this.publicMenuService.getItem(table.businessSlug, this.itemId))
        )
      : this.publicMenuService.getItem(this.businessSlug, this.itemId);

    item.subscribe({
      next: (data) => {
        this.itemData.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error cargando item público:', err);
        const notAvailable = err instanceof HttpErrorResponse && err.status === 404;
        this.notAvailable.set(notAvailable);
        this.error.set(
          notAvailable
            ? this.tableCode && !this.table()
              ? 'Este QR ya no es válido. Pedile ayuda al personal del local.'
              : 'Este producto no está disponible.'
            : 'No pudimos cargar el producto. Intentá nuevamente.'
        );
        this.loading.set(false);
      },
    });
  }

  addToCart(line: CartLine): void {
    if (this.cart.add(line)) {
      this.goBackToMenu();
    } else {
      this.cartFull.set(true);
    }
  }

  goBackToMenu(): void {
    this.router.navigate(this.tableCode ? ['/mesa', this.tableCode] : ['/', this.businessSlug]);
  }

  canGoBack(): boolean {
    return Boolean(this.businessSlug || this.table());
  }

  markImageAsFailed(): void {
    this.imageFailed.set(true);
  }

  describeSelection({ minSelections: min, maxSelections: max }: OptionGroup): string {
    if (min === 0) return max === 1 ? 'Opcional, hasta 1' : `Opcional, hasta ${max}`;
    if (min === max) return `Elegí ${min}`;
    return `Elegí entre ${min} y ${max}`;
  }
}
