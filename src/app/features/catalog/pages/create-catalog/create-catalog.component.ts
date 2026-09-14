import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { CreateCatalogRequest } from '../../models/create-catalog-request';
import { CatalogService } from '../../services/catalog.service';

@Component({
  selector: 'app-create-catalog',
  imports: [ReactiveFormsModule],
  templateUrl: './create-catalog.component.html',
  styleUrl: './create-catalog.component.css',
})
export class CreateCatalogComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly catalogService = inject(CatalogService);

  readonly submitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  businessId = 0;

  readonly form = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(150)]],
    description: ['', Validators.maxLength(1000)],
    currency: ['ARS', Validators.required],
    whatsappEnabled: [false],
  });

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const businessId = Number(params.get('businessId'));

      if (!Number.isInteger(businessId) || businessId <= 0) {
        this.businessId = 0;
        this.errorMessage.set('No pudimos identificar el negocio.');
        return;
      }

      this.businessId = businessId;
      this.errorMessage.set(null);
    });
  }

  submit(): void {
    if (!Number.isInteger(this.businessId) || this.businessId <= 0) {
      this.errorMessage.set('No pudimos identificar el negocio.');
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (this.submitting()) {
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);

    const request: CreateCatalogRequest = this.form.getRawValue();

    this.catalogService
      .createCatalog(this.businessId, request)
      .subscribe({
        next: (catalog) => {
          this.router.navigate([
            '/business',
            this.businessId,
            'catalogs',
            catalog.id,
          ]);
        },
        error: (error) => {
          console.error('Error creando catálogo:', error);

          this.errorMessage.set(
            'No pudimos crear el catálogo. Intentá nuevamente.'
          );

          this.submitting.set(false);
        },
      });
  }

  cancel(): void {
    this.router.navigate(['/business', this.businessId, 'catalogs']);
  }
}
