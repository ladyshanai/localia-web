import { Component, computed, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { trialWarning } from '../../models/payment-settings';
import { PaymentSettingsService } from '../../services/payment-settings.service';

/** Avisos sobre los cobros que el dueño tiene que ver en cualquier pantalla. */
@Component({
  selector: 'app-payment-notice',
  imports: [RouterLink],
  template: `
    @if (notice(); as notice) {
      <p [class.urgent]="notice.urgent" role="status">
        {{ notice.message }}
        <a [routerLink]="['/business', businessId(), 'payments']">Ver cobros</a>
      </p>
    }
  `,
  styles: `
    p {
      margin: 0;
      padding: 12px 30px;
      background: #fbf3dc;
      color: #6b4e0b;
      font-size: 14px;
    }

    .urgent {
      background: #fff2f2;
      color: #a83d3d;
    }

    a {
      color: inherit;
      font-weight: 700;
    }
  `,
})
export class PaymentNoticeComponent {
  private readonly settingsService = inject(PaymentSettingsService);

  readonly businessId = input.required<number>();

  protected readonly notice = computed(() => {
    const current = this.settingsService.current();
    if (current?.businessId !== this.businessId()) return null;

    if (current.settings.connected && current.settings.needsReconnection) {
      return {
        message: current.settings.acceptsOrders
          ? 'Tenés que volver a conectar Mercado Pago para no dejar de recibir pedidos.'
          : 'No estás recibiendo pedidos: volvé a conectar Mercado Pago.',
        urgent: true,
      };
    }
    return trialWarning(current.settings);
  });

  constructor() {
    effect(() => {
      // Si falla, no se muestra ningún aviso: la pantalla de cobros informa el error.
      this.settingsService.load(this.businessId()).subscribe({ error: () => undefined });
    });
  }
}
