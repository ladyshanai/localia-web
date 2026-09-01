import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';

import { BusinessService } from '../../services/business.service';

@Component({
  selector: 'app-create-business',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './create-business.component.html',
  styleUrl: './create-business.component.css',
})
export class CreateBusinessComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly businessService = inject(BusinessService);
  private readonly router = inject(Router);

  submitting = false;
  errorMessage = '';

  form = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(150)]],
    description: ['', Validators.maxLength(1000)],
    businessType: ['', [Validators.required, Validators.maxLength(100)]],
    phone: ['', Validators.maxLength(30)],
    whatsapp: ['', Validators.maxLength(30)],
    address: ['', Validators.maxLength(300)],
    primaryColor: ['#4C591B', Validators.pattern(/^#[0-9A-Fa-f]{6}$/)],
    secondaryColor: ['#FFFFFF', Validators.pattern(/^#[0-9A-Fa-f]{6}$/)],
  });

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting = true;
    this.errorMessage = '';

    const request = this.form.getRawValue();

    this.businessService.createBusiness(request).subscribe({
      next: () => {
        this.router.navigate(['/dashboard']);
      },
      error: (error) => {
        console.error('Error creando negocio', error);
        this.errorMessage =
          'No pudimos crear el negocio. Intentá nuevamente.';
        this.submitting = false;
      },
    });
  }

  cancel(): void {
    this.router.navigate(['/dashboard']);
  }
}
