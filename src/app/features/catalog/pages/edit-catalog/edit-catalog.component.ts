import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { UpdateCatalogRequest } from '../../models/update-catalog-request';
import { CatalogService } from '../../services/catalog.service';

@Component({
  selector: 'app-edit-catalog',
  imports: [ReactiveFormsModule],
  templateUrl: './edit-catalog.component.html',
  styleUrl: './edit-catalog.component.css',
})
export class EditCatalogComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly catalogService = inject(CatalogService);

  businessId = 0;
  catalogId = 0;

  readonly loading = signal(true);
  readonly submitting = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly submitError = signal<string | null>(null);

  readonly form = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(150)]],
    description: ['', Validators.maxLength(1000)],
    currency: ['ARS', Validators.required],
    whatsappEnabled: [false],
  });

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const businessId = Number(params.get('businessId'));
      const catalogId = Number(params.get('catalogId'));

      if (!Number.isInteger(businessId) || businessId <= 0 || !Number.isInteger(catalogId) || catalogId <= 0) {
        this.businessId = 0;
        this.catalogId = 0;
        this.loadError.set('No pudimos identificar el catálogo.');
        this.loading.set(false);
        return;
      }

      this.businessId = businessId;
      this.catalogId = catalogId;
      this.submitError.set(null);
      this.loadCatalog();
    });
  }

  loadCatalog(): void {
    this.loading.set(true);
    this.loadError.set(null);

    this.catalogService.getCatalog(this.businessId, this.catalogId).subscribe({
      next: (catalog) => {
        this.form.reset({
          name: '',
          description: '',
          currency: 'ARS',
          whatsappEnabled: false,
        });

        this.form.patchValue({
          name: catalog.name,
          description: catalog.description ?? '',
          currency: catalog.currency,
          whatsappEnabled: catalog.whatsappEnabled ?? false,
        });

        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error cargando catálogo:', err);
        this.loadError.set('No pudimos cargar los datos del catálogo.');
        this.loading.set(false);
      },
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (this.submitting()) {
      return;
    }

    this.submitting.set(true);
    this.submitError.set(null);

    const request: UpdateCatalogRequest = this.form.getRawValue();

    this.catalogService
      .updateCatalog(this.businessId, this.catalogId, request)
      .subscribe({
        next: () => {
          this.router.navigate([
            '/business',
            this.businessId,
            'catalogs',
            this.catalogId,
          ]);
        },
        error: (err) => {
          console.error('Error actualizando catálogo:', err);
          this.submitError.set(
            'No pudimos guardar los cambios. Intentá nuevamente.'
          );
          this.submitting.set(false);
        },
      });
  }

  cancel(): void {
    this.router.navigate([
      '/business',
      this.businessId,
      'catalogs',
      this.catalogId,
    ]);
  }
}
