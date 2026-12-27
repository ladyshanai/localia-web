import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import QRCode from 'qrcode';
import { Observable, forkJoin } from 'rxjs';

import { environment } from '../../../../../environments/environment';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { BusinessService } from '../../../business/services/business.service';
import { DiningTable, numberedNames, sortTables, tableUrl } from '../../models/dining-table';
import { TableService } from '../../services/table.service';

const MAX_TABLES_AT_ONCE = 100;

@Component({
  selector: 'app-tables',
  imports: [ReactiveFormsModule, RouterLink, ConfirmDialogComponent],
  templateUrl: './tables.component.html',
  styleUrl: './tables.component.css',
})
export class TablesComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly tableService = inject(TableService);
  private readonly businessService = inject(BusinessService);
  private readonly formBuilder = inject(FormBuilder).nonNullable;

  protected businessId = 0;
  protected readonly tableUrl = tableUrl;
  /** En desarrollo los QR apuntan a esta computadora: no sirven para imprimir. */
  protected readonly testUrl = environment.production ? null : environment.publicWebUrl;

  protected readonly tables = signal<DiningTable[]>([]);
  protected readonly published = signal(true);
  protected readonly loading = signal(true);
  protected readonly loadError = signal(false);
  protected readonly saving = signal(false);
  protected readonly actionError = signal<string | null>(null);
  protected readonly notice = signal<string | null>(null);
  protected readonly several = signal(false);
  protected readonly renaming = signal<DiningTable | null>(null);
  protected readonly pendingRenewal = signal<DiningTable | null>(null);
  protected readonly pendingRemoval = signal<DiningTable | null>(null);

  protected readonly oneForm = this.formBuilder.group({
    name: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(60)]],
  });
  protected readonly severalForm = this.formBuilder.group({
    prefix: ['Mesa', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(50)]],
    from: [1, [Validators.required, Validators.min(1), Validators.max(9999), Validators.pattern(/^\d+$/)]],
    to: [10, [Validators.required, Validators.min(1), Validators.max(9999), Validators.pattern(/^\d+$/)]],
  });
  protected readonly renameForm = this.formBuilder.group({
    name: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(60)]],
  });

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      this.businessId = Number(params.get('businessId'));
      this.actionError.set(null);
      this.notice.set(null);
      this.renaming.set(null);
      this.loadTables();
    });
  }

  protected loadTables(): void {
    const businessId = this.businessId;
    this.loading.set(true);
    this.loadError.set(false);

    forkJoin({
      business: this.businessService.getBusinessById(businessId),
      tables: this.tableService.getTables(businessId),
    }).subscribe({
      next: ({ business, tables }) => {
        if (businessId !== this.businessId) return;
        this.published.set(business.published);
        this.tables.set(sortTables(tables));
        this.loading.set(false);
      },
      error: () => {
        if (businessId !== this.businessId) return;
        this.loadError.set(true);
        this.loading.set(false);
      },
    });
  }

  protected publish(): void {
    this.run(this.businessService.updatePublication(this.businessId, true), (business) => {
      this.published.set(business.published);
      this.notice.set('Negocio publicado. Tus clientes ya pueden ver el menú.');
    });
  }

  protected addOne(): void {
    if (this.oneForm.invalid) {
      this.oneForm.markAllAsTouched();
      return;
    }
    this.create([this.oneForm.controls.name.value.trim()], () => this.oneForm.reset());
  }

  protected addSeveral(): void {
    const { prefix, from, to } = this.severalForm.getRawValue();
    const count = to - from + 1;

    if (this.severalForm.invalid || count < 1 || count > MAX_TABLES_AT_ONCE) {
      this.notice.set(null);
      this.actionError.set(
        `Completá el nombre y un rango válido, de hasta ${MAX_TABLES_AT_ONCE} mesas por vez.`,
      );
      return;
    }
    this.create(numberedNames(prefix, from, to), () => this.several.set(false));
  }

  protected startRenaming(table: DiningTable): void {
    this.renameForm.setValue({ name: table.name });
    this.actionError.set(null);
    this.renaming.set(table);
  }

  protected rename(table: DiningTable): void {
    if (this.renameForm.invalid) return;

    const name = this.renameForm.controls.name.value.trim();
    this.run(this.tableService.renameTable(this.businessId, table.id, name), (renamed) => {
      this.replace(renamed);
      this.renaming.set(null);
      this.notice.set('Nombre cambiado. El QR impreso sigue funcionando.');
    });
  }

  protected renewCode(table: DiningTable): void {
    this.run(
      this.tableService.renewCode(this.businessId, table.id),
      (renewed) => {
        this.replace(renewed);
        this.pendingRenewal.set(null);
        this.notice.set(`${renewed.name} tiene un QR nuevo. Imprimilo y reemplazá el anterior.`);
      },
      () => this.pendingRenewal.set(null),
    );
  }

  protected remove(table: DiningTable): void {
    this.run(
      this.tableService.deleteTable(this.businessId, table.id),
      () => {
        this.tables.update((tables) => tables.filter(({ id }) => id !== table.id));
        this.pendingRemoval.set(null);
        this.notice.set(`${table.name} eliminada.`);
      },
      () => this.pendingRemoval.set(null),
    );
  }

  protected async downloadQr(table: DiningTable): Promise<void> {
    const link = document.createElement('a');
    link.href = await QRCode.toDataURL(tableUrl(table), { width: 1000, margin: 4 });
    link.download = `QR ${table.name.replace(/[\\/:*?"<>|]/g, '-')}.png`;
    link.click();
  }

  private create(names: string[], onSuccess: () => void): void {
    this.run(this.tableService.createTables(this.businessId, names), (tables) => {
      this.tables.set(sortTables(tables));
      this.notice.set(names.length === 1 ? `${names[0]} agregada.` : `${names.length} mesas agregadas.`);
      onSuccess();
    });
  }

  private replace(changed: DiningTable): void {
    this.tables.update((tables) =>
      sortTables(tables.map((table) => (table.id === changed.id ? changed : table))),
    );
  }

  private run<T>(request: Observable<T>, onSuccess: (value: T) => void, onError?: () => void): void {
    if (this.saving()) return;

    const businessId = this.businessId;
    this.saving.set(true);
    this.actionError.set(null);
    this.notice.set(null);

    request.subscribe({
      next: (value) => {
        this.saving.set(false);
        if (businessId === this.businessId) onSuccess(value);
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        this.actionError.set(error.error?.message ?? 'No pudimos guardar el cambio. Intentá de nuevo.');
        onError?.();
      },
    });
  }
}
