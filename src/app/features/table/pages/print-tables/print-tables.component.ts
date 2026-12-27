import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import QRCode from 'qrcode';
import { forkJoin } from 'rxjs';

import { BusinessService } from '../../../business/services/business.service';
import { sortTables, tableUrl } from '../../models/dining-table';
import { TableService } from '../../services/table.service';

interface PrintableTable {
  id: number;
  name: string;
  qr: string;
}

/** Hoja para imprimir y recortar. Va fuera del menú lateral para que solo salgan los QR. */
@Component({
  selector: 'app-print-tables',
  imports: [RouterLink],
  templateUrl: './print-tables.component.html',
  styleUrl: './print-tables.component.css',
})
export class PrintTablesComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly tableService = inject(TableService);
  private readonly businessService = inject(BusinessService);

  protected readonly businessId = Number(this.route.snapshot.paramMap.get('businessId'));
  /** Sin este dato se imprimen todas las mesas. */
  private readonly onlyTableId = Number(this.route.snapshot.queryParamMap.get('table')) || null;

  protected readonly businessName = signal('');
  protected readonly tables = signal<PrintableTable[] | null>(null);
  protected readonly error = signal(false);

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.error.set(false);

    forkJoin({
      business: this.businessService.getBusinessById(this.businessId),
      tables: this.tableService.getTables(this.businessId),
    }).subscribe({
      next: async ({ business, tables }) => {
        const selected = tables.filter(({ id }) => !this.onlyTableId || id === this.onlyTableId);
        this.businessName.set(business.name);
        this.tables.set(
          await Promise.all(
            sortTables(selected).map(async (table) => ({
              id: table.id,
              name: table.name,
              qr: await QRCode.toDataURL(tableUrl(table), { width: 600, margin: 4 }),
            })),
          ),
        );
      },
      error: () => this.error.set(true),
    });
  }

  protected print(): void {
    window.print();
  }
}
