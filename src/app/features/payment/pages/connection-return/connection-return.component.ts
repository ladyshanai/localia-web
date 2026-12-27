import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { PaymentSettingsService } from '../../services/payment-settings.service';

/** Adonde vuelve el dueño después de autorizar a Localia en Mercado Pago. */
@Component({
  selector: 'app-connection-return',
  imports: [RouterLink],
  template: `
    @if (error(); as message) {
      <p role="alert">{{ message }}</p>
      <a class="primary-button" routerLink="/dashboard">Volver al panel</a>
    } @else {
      <p role="status">Conectando con Mercado Pago...</p>
    }
  `,
  styles: `
    :host {
      display: block;
      padding: 80px 24px;
      text-align: center;
    }

    a {
      text-decoration: none;
    }
  `,
})
export class ConnectionReturnComponent implements OnInit {
  private readonly params = inject(ActivatedRoute).snapshot.queryParamMap;
  private readonly router = inject(Router);
  private readonly settingsService = inject(PaymentSettingsService);

  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    const code = this.params.get('code');
    const state = this.params.get('state');

    if (!code || !state) {
      this.error.set('No se completó la conexión con Mercado Pago. Podés intentarlo de nuevo desde Cobros.');
      return;
    }

    this.settingsService.finishConnection(code, state).subscribe({
      next: ({ businessId }) =>
        this.router.navigate(['/business', businessId, 'payments'], { replaceUrl: true }),
      error: (error: HttpErrorResponse) =>
        this.error.set(error.error?.message ?? 'No pudimos completar la conexión. Intentá de nuevo desde Cobros.'),
    });
  }
}
