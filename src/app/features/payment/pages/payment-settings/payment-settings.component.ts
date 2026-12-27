import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { trialDaysLeft } from '../../models/payment-settings';
import { PaymentSettingsService } from '../../services/payment-settings.service';

/** Cobros: conexión con Mercado Pago, prueba y comisión. */
@Component({
  selector: 'app-payment-settings',
  imports: [DatePipe, DecimalPipe, ConfirmDialogComponent],
  templateUrl: './payment-settings.component.html',
  styleUrl: './payment-settings.component.css',
})
export class PaymentSettingsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly settingsService = inject(PaymentSettingsService);

  private readonly businessId = signal(0);
  protected readonly settings = computed(() => {
    const current = this.settingsService.current();
    return current?.businessId === this.businessId() ? current.settings : null;
  });
  protected readonly daysLeft = computed(() => {
    const endsAt = this.settings()?.trialEndsAt;
    return endsAt ? trialDaysLeft(endsAt) : null;
  });

  protected readonly loadError = signal(false);
  protected readonly accepted = signal(false);
  protected readonly saving = signal(false);
  protected readonly confirmingDisconnection = signal(false);
  protected readonly actionError = signal<string | null>(null);

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      this.businessId.set(Number(params.get('businessId')));
      this.accepted.set(false);
      this.actionError.set(null);
      this.load();
    });
  }

  protected load(): void {
    this.loadError.set(false);
    this.settingsService.load(this.businessId()).subscribe({ error: () => this.loadError.set(true) });
  }

  protected connect(): void {
    if (this.saving()) return;

    this.saving.set(true);
    this.actionError.set(null);
    this.settingsService.startConnection(this.businessId()).subscribe({
      next: ({ authorizationUrl }) => {
        if (authorizationUrl) {
          window.location.href = authorizationUrl;
          return;
        }
        this.saving.set(false);
        this.load();
      },
      error: (error: HttpErrorResponse) => this.fail(error),
    });
  }

  protected disconnect(): void {
    this.saving.set(true);
    this.actionError.set(null);
    this.settingsService.disconnect(this.businessId()).subscribe({
      next: () => {
        this.saving.set(false);
        this.confirmingDisconnection.set(false);
        this.accepted.set(false);
        this.load();
      },
      error: (error: HttpErrorResponse) => {
        this.confirmingDisconnection.set(false);
        this.fail(error);
      },
    });
  }

  private fail(error: HttpErrorResponse): void {
    this.saving.set(false);
    this.actionError.set(error.error?.message ?? 'No pudimos completar la acción. Intentá de nuevo.');
  }
}
