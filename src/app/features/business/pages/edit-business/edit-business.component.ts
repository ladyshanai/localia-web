import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { BusinessService } from '../../services/business.service';

@Component({
  selector: 'app-edit-business',
  imports: [ReactiveFormsModule],
  templateUrl: './edit-business.component.html',
  styleUrl: './edit-business.component.css',
})
export class EditBusinessComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly businessService = inject(BusinessService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly businessId = Number(this.route.snapshot.paramMap.get('businessId'));

  readonly loading = signal(true);
  readonly submitting = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly submitError = signal<string | null>(null);

  readonly form = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(150)]],
    description: ['', Validators.maxLength(1000)],
    businessType: ['', [Validators.required, Validators.maxLength(100)]],
    phone: ['', Validators.maxLength(30)],
    whatsapp: ['', Validators.maxLength(30)],
    address: ['', Validators.maxLength(300)],
    primaryColor: ['', Validators.pattern(/^#[0-9A-Fa-f]{6}$/)],
    secondaryColor: ['', Validators.pattern(/^#[0-9A-Fa-f]{6}$/)],
  });

  ngOnInit(): void {
    if (Number.isNaN(this.businessId) || this.businessId <= 0) {
      this.loadError.set('No pudimos identificar el negocio.');
      this.loading.set(false);
      return;
    }

    this.loadBusiness();
  }

  loadBusiness(): void {
    this.loading.set(true);
    this.loadError.set(null);

    this.businessService.getBusinessById(this.businessId).subscribe({
      next: (business) => {
        console.log('Business cargado:', business);

        this.form.patchValue({
          name: business.name,
          description: business.description ?? '',
          businessType: business.businessType,
          phone: business.phone ?? '',
          whatsapp: business.whatsapp ?? '',
          address: business.address ?? '',
          primaryColor: business.primaryColor ?? '#4C591B',
          secondaryColor: business.secondaryColor ?? '#FFFFFF',
        });

        this.loading.set(false);
      },
      error: (error) => {
        console.error('Error cargando negocio:', error);
        this.loadError.set('No pudimos cargar los datos del negocio.');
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

    this.businessService
      .updateBusiness(this.businessId, this.form.getRawValue())
      .subscribe({
        next: () => {
          this.router.navigate(['/business', this.businessId]);
        },
        error: (error) => {
          console.error('Error actualizando negocio:', error);
          this.submitError.set('No pudimos actualizar el negocio. Intentá nuevamente.');
          this.submitting.set(false);
        },
      });
  }

  cancel(): void {
    this.router.navigate(['/business', this.businessId]);
  }
}

