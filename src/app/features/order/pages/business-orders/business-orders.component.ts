import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { EMPTY, Observable, Subject, catchError, distinctUntilChanged, map, merge, switchMap, tap, timer } from 'rxjs';

import { BusinessContextService } from '../../../../core/services/business-context.service';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { groupOrders, newArrivals, nextStatus, previousStatus } from '../../models/business-orders';
import { BusinessOrder, OrderStatus } from '../../models/order';
import { BusinessOrderService } from '../../services/business-order.service';
import { OrderSoundService } from '../../services/order-sound.service';

/** Por si un aviso no llega: la lista nunca queda más vieja que esto. */
const REFRESH_MS = 30_000;

const STATUS_NAMES: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'Pendiente de pago',
  RECEIVED: 'Recibido',
  IN_PREPARATION: 'En preparación',
  READY: 'Listo',
  DELIVERED: 'Entregado',
  EXPIRED: 'Pago tardío',
  REFUND_IN_PROGRESS: 'Devolución en curso',
  CANCELED: 'Cancelado',
};

const NEXT_ACTIONS: Partial<Record<OrderStatus, string>> = {
  RECEIVED: 'Empezar a preparar',
  IN_PREPARATION: 'Marcar listo',
  READY: 'Marcar entregado',
};

/** Pantalla de trabajo del local: los pedidos pagados aparecen solos. */
@Component({
  selector: 'app-business-orders',
  imports: [CurrencyPipe, DatePipe, ConfirmDialogComponent],
  providers: [OrderSoundService],
  templateUrl: './business-orders.component.html',
  styleUrl: './business-orders.component.css',
})
export class BusinessOrdersComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly orderService = inject(BusinessOrderService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly title = inject(Title);

  private businessId = 0;
  private readonly reload = new Subject<void>();
  /** Los que ya se vieron; null hasta la primera carga, que no suena. */
  private known: Set<string> | null = null;

  protected readonly isOwner = inject(BusinessContextService).isOwner;
  protected readonly sound = inject(OrderSoundService);
  protected readonly statusNames = STATUS_NAMES;
  protected readonly nextActions = NEXT_ACTIONS;
  protected readonly nextStatus = nextStatus;
  protected readonly previousStatus = previousStatus;

  protected readonly orders = signal<BusinessOrder[] | null>(null);
  protected readonly groups = computed(() => {
    const orders = this.orders();
    if (!orders) return null;

    const { open, finished } = groupOrders(orders);
    return [
      { title: 'En curso', orders: open },
      ...(finished.length > 0 ? [{ title: 'Últimos terminados', orders: finished }] : []),
    ];
  });
  protected readonly disconnected = signal(false);
  protected readonly loadError = signal(false);
  protected readonly saving = signal(false);
  protected readonly actionError = signal<string | null>(null);
  protected readonly pendingRefund = signal<BusinessOrder | null>(null);

  constructor() {
    const previousTitle = this.title.getTitle();
    effect(() => {
      const waiting = (this.orders() ?? []).filter(({ status, needsDecision }) => status === 'RECEIVED' || needsDecision);
      this.title.setTitle(waiting.length > 0 ? `(${waiting.length}) Pedidos` : previousTitle);
    });
    this.destroyRef.onDestroy(() => this.title.setTitle(previousTitle));
  }

  ngOnInit(): void {
    this.keepScreenOn();

    this.route.paramMap
      .pipe(
        map((params) => Number(params.get('businessId'))),
        distinctUntilChanged(),
        tap((businessId) => this.reset(businessId)),
        switchMap((businessId) =>
          merge(
            this.reload,
            timer(0, REFRESH_MS),
            // Al reconectar también se recarga: pudo entrar un pedido durante el corte.
            this.orderService
              .watch(businessId)
              .pipe(tap((event) => this.disconnected.set(event === 'disconnected'))),
          ).pipe(switchMap(() => this.fetch(businessId))),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((orders) => this.show(orders));
  }

  protected canRefund(order: BusinessOrder): boolean {
    return (
      this.isOwner() &&
      !order.chargedBack &&
      (order.needsDecision ||
        order.refundProblem !== null ||
        ['RECEIVED', 'IN_PREPARATION', 'READY'].includes(order.status))
    );
  }

  protected retry(): void {
    this.reload.next();
  }

  protected accept(order: BusinessOrder): void {
    this.run(this.orderService.accept(this.businessId, order.code));
  }

  protected changeStatus(order: BusinessOrder, to: OrderStatus): void {
    this.run(this.orderService.changeStatus(this.businessId, order.code, order.status, to));
  }

  protected refund(order: BusinessOrder): void {
    this.run(this.orderService.refund(this.businessId, order.code));
  }

  private reset(businessId: number): void {
    this.businessId = businessId;
    this.known = null;
    this.orders.set(null);
    this.disconnected.set(false);
    this.loadError.set(false);
    this.actionError.set(null);
    this.pendingRefund.set(null);
  }

  private fetch(businessId: number): Observable<BusinessOrder[]> {
    return this.orderService.getOrders(businessId).pipe(
      catchError(() => {
        this.loadError.set(true);
        return EMPTY;
      }),
    );
  }

  private show(orders: BusinessOrder[]): void {
    if (this.known && newArrivals(orders, this.known).length > 0) {
      this.sound.play();
    }
    this.known = new Set([...(this.known ?? []), ...orders.map(({ code }) => code)]);
    this.loadError.set(false);
    this.orders.set(orders);
  }

  private run(request: Observable<void>): void {
    if (this.saving()) return;

    const businessId = this.businessId;
    this.saving.set(true);
    this.actionError.set(null);
    const finish = () => {
      this.saving.set(false);
      this.pendingRefund.set(null);
      this.reload.next();
    };
    request.subscribe({
      next: finish,
      error: (error: HttpErrorResponse) => {
        if (businessId === this.businessId) {
          this.actionError.set(error.error?.message ?? 'No pudimos completar la acción. Intentá de nuevo.');
        }
        finish();
      },
    });
  }

  /** Una tablet con la pantalla apagada no suena. Si el dispositivo no lo permite, sigue como siempre. */
  private keepScreenOn(): void {
    let lock: WakeLockSentinel | undefined;
    let destroyed = false;
    const request = async () => {
      if (document.hidden || !('wakeLock' in navigator)) return;
      try {
        lock = await navigator.wakeLock.request('screen');
        if (destroyed) await lock.release();
      } catch {
        // Por ejemplo, con el ahorro de batería activado.
      }
    };
    void request();
    // El navegador lo suelta al cambiar de pestaña.
    document.addEventListener('visibilitychange', request);
    this.destroyRef.onDestroy(() => {
      destroyed = true;
      document.removeEventListener('visibilitychange', request);
      void lock?.release();
    });
  }
}
