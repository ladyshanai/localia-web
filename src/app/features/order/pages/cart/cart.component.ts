import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EMPTY, Subject, catchError, switchMap } from 'rxjs';

import { TableBarComponent } from '../../../public-menu/components/table-bar/table-bar.component';
import { PublicMenuService } from '../../../public-menu/services/public-menu.service';
import { MAX_QUANTITY } from '../../models/cart';
import { Quote } from '../../models/order';
import { CartService } from '../../services/cart.service';
import { OrderService } from '../../services/order.service';

@Component({
  selector: 'app-cart',
  imports: [CurrencyPipe, RouterLink, TableBarComponent],
  templateUrl: './cart.component.html',
  styleUrls: ['../order-page.css', './cart.component.css'],
})
export class CartComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly orderService = inject(OrderService);
  private readonly publicMenuService = inject(PublicMenuService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly quoteRequests = new Subject<void>();

  protected readonly tableCode = inject(ActivatedRoute).snapshot.paramMap.get('tableCode') ?? '';
  protected readonly cart = inject(CartService);
  protected readonly maxQuantity = MAX_QUANTITY;

  protected readonly tableName = signal<string | null>(null);
  protected readonly acceptsOrders = signal(true);
  /** null mientras se calcula: sin total del backend no se puede confirmar. */
  protected readonly quote = signal<Quote | null>(null);
  protected readonly quoteError = signal<string | null>(null);
  protected readonly orderError = signal<string | null>(null);
  protected readonly sending = signal(false);

  ngOnInit(): void {
    this.cart.open(this.tableCode);

    // Si el carrito cambia mientras se calcula, solo vale la última respuesta.
    this.quoteRequests
      .pipe(
        switchMap(() =>
          this.orderService.quote(this.tableCode, this.cart.lines()).pipe(
            catchError((error: HttpErrorResponse) => {
              this.quoteError.set(
                error.status === 404
                  ? 'No se puede pedir desde este QR. Pedile ayuda al personal del local.'
                  : 'No pudimos calcular el total. Revisá tu conexión e intentá de nuevo.',
              );
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((quote) => this.quote.set(quote));

    this.publicMenuService
      .getTable(this.tableCode)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (table) => {
          this.tableName.set(table.name);
          this.acceptsOrders.set(table.acceptsOrders);
        },
        // El motivo lo informa el cálculo del total.
        error: () => undefined,
      });

    this.updateQuote();
  }

  protected updateQuote(): void {
    this.quote.set(null);
    this.quoteError.set(null);
    if (this.cart.lines().length > 0) this.quoteRequests.next();
  }

  protected setQuantity(index: number, quantity: number): void {
    this.orderError.set(null);
    this.cart.setQuantity(index, quantity);
    this.updateQuote();
  }

  protected remove(index: number): void {
    this.orderError.set(null);
    this.cart.remove(index);
    this.updateQuote();
  }

  protected hasProblems(quote: Quote): boolean {
    return quote.lines.some(({ problem }) => problem !== null);
  }

  protected confirm(quote: Quote): void {
    if (this.sending()) return;

    this.sending.set(true);
    this.orderError.set(null);

    this.orderService
      .createOrder(this.tableCode, this.cart.requestId, quote.total, this.cart.lines())
      .subscribe({
        next: (order) => {
          this.cart.clear();
          this.router.navigate(['/mesa', this.tableCode, 'pedido', order.code], {
            replaceUrl: true,
            state: { pay: true },
          });
        },
        error: (error: HttpErrorResponse) => {
          this.sending.set(false);
          this.orderError.set(
            error.status === 409 && error.error?.message
              ? error.error.message
              : 'No pudimos confirmar el pedido. Intentá de nuevo.',
          );
          if (error.status === 409 || error.status === 404) this.updateQuote();
        },
      });
  }
}
