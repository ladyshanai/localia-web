import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Observable } from 'rxjs';

import { BusinessContextService } from '../../../../core/services/business-context.service';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { BusinessOrder, OrderStatus } from '../../models/order';
import { BusinessOrderService } from '../../services/business-order.service';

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

/** Pedidos pagados del local. La actualización en vivo y los cambios de estado llegan en la etapa 6. */
@Component({
  selector: 'app-business-orders',
  imports: [CurrencyPipe, DatePipe, ConfirmDialogComponent],
  templateUrl: './business-orders.component.html',
  styleUrl: './business-orders.component.css',
})
export class BusinessOrdersComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly orderService = inject(BusinessOrderService);

  private businessId = 0;
  protected readonly isOwner = inject(BusinessContextService).isOwner;
  protected readonly statusNames = STATUS_NAMES;

  protected readonly orders = signal<BusinessOrder[] | null>(null);
  protected readonly loading = signal(false);
  protected readonly loadError = signal(false);
  protected readonly saving = signal(false);
  protected readonly actionError = signal<string | null>(null);
  protected readonly pendingRefund = signal<BusinessOrder | null>(null);

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      this.businessId = Number(params.get('businessId'));
      this.orders.set(null);
      this.actionError.set(null);
      this.pendingRefund.set(null);
      this.load();
    });
  }

  protected load(): void {
    const businessId = this.businessId;
    this.loading.set(true);
    this.loadError.set(false);

    this.orderService.getOrders(businessId).subscribe({
      next: (orders) => {
        if (businessId !== this.businessId) return;
        this.orders.set(orders);
        this.loading.set(false);
      },
      error: () => {
        if (businessId !== this.businessId) return;
        this.loadError.set(true);
        this.loading.set(false);
      },
    });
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

  protected accept(order: BusinessOrder): void {
    this.run(this.orderService.accept(this.businessId, order.code));
  }

  protected refund(order: BusinessOrder): void {
    this.run(this.orderService.refund(this.businessId, order.code));
  }

  private run(request: Observable<void>): void {
    if (this.saving()) return;

    this.saving.set(true);
    this.actionError.set(null);
    const finish = () => {
      this.saving.set(false);
      this.pendingRefund.set(null);
      this.load();
    };
    request.subscribe({
      next: finish,
      error: (error: HttpErrorResponse) => {
        this.actionError.set(error.error?.message ?? 'No pudimos completar la acción. Intentá de nuevo.');
        finish();
      },
    });
  }
}
