import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, EMPTY, exhaustMap, filter, timer } from 'rxjs';

import { TableBarComponent } from '../../../public-menu/components/table-bar/table-bar.component';
import { Order, canPay, describeOrder, isWaiting } from '../../models/order';
import { OrderService } from '../../services/order.service';

const REFRESH_MS = 5000;

/** Lo que ve el cliente después de confirmar: paga desde acá y vuelve acá. */
@Component({
  selector: 'app-order-detail',
  imports: [CurrencyPipe, DatePipe, RouterLink, TableBarComponent],
  templateUrl: './order-detail.component.html',
  styleUrls: ['../order-page.css', './order-detail.component.css'],
})
export class OrderDetailComponent implements OnInit {
  private readonly params = inject(ActivatedRoute).snapshot.paramMap;
  private readonly orderService = inject(OrderService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly orderCode = this.params.get('orderCode') ?? '';

  protected readonly tableCode = this.params.get('tableCode') ?? '';
  protected readonly order = signal<Order | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly paying = signal(false);
  protected readonly payError = signal<string | null>(null);

  protected readonly status = computed(() => {
    const order = this.order();
    return order && describeOrder(order);
  });
  protected readonly payable = computed(() => {
    const order = this.order();
    return order !== null && canPay(order);
  });

  ngOnInit(): void {
    // Recién confirmado en el carrito: pasa directo a pagar. Si vuelve atrás, no se repite.
    if (history.state?.pay) {
      history.replaceState({ ...history.state, pay: undefined }, '');
      this.pay();
    }
    this.load();

    timer(REFRESH_MS, REFRESH_MS)
      .pipe(
        filter(() => {
          const order = this.order();
          return !document.hidden && order !== null && isWaiting(order);
        }),
        exhaustMap(() => this.orderService.checkPayment(this.orderCode).pipe(catchError(() => EMPTY))),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((order) => this.order.set(order));
  }

  /** El navegador puede mostrar la página guardada al volver de Mercado Pago. */
  @HostListener('window:pageshow', ['$event'])
  protected onPageShow(event: PageTransitionEvent): void {
    if (event.persisted) {
      this.paying.set(false);
      this.load();
    }
  }

  protected load(): void {
    this.error.set(null);

    this.orderService.checkPayment(this.orderCode).subscribe({
      next: (order) => this.order.set(order),
      error: (error: HttpErrorResponse) =>
        this.error.set(
          error.status === 404 ? 'No encontramos este pedido.' : 'No pudimos cargar tu pedido.',
        ),
    });
  }

  protected pay(): void {
    if (this.paying()) return;

    this.paying.set(true);
    this.payError.set(null);
    this.orderService.startCheckout(this.orderCode).subscribe({
      next: ({ checkoutUrl }) => (window.location.href = checkoutUrl),
      error: (error: HttpErrorResponse) => {
        this.paying.set(false);
        this.payError.set(error.error?.message ?? 'No pudimos abrir Mercado Pago. Intentá de nuevo.');
        this.load();
      },
    });
  }
}
