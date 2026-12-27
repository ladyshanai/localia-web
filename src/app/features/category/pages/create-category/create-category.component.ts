import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { CreateCategoryRequest } from '../../models/create-category-request';
import { CategoryService } from '../../services/category.service';

@Component({
  selector: 'app-create-category',
  imports: [ReactiveFormsModule],
  templateUrl: './create-category.component.html',
  styleUrl: './create-category.component.css',
})
export class CreateCategoryComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly categoryService = inject(CategoryService);

  businessId = 0;

  readonly submitting = signal(false);
  readonly submitError = signal<string | null>(null);

  readonly form = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(150)]],
    description: ['', Validators.maxLength(1000)],
  });

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const businessId = Number(params.get('businessId'));

      if (!Number.isInteger(businessId) || businessId <= 0) {
        this.businessId = 0;
        this.submitError.set('No pudimos identificar el negocio.');
        return;
      }

      this.businessId = businessId;
      this.submitError.set(null);
    });
  }

  submit(): void {
    if (!Number.isInteger(this.businessId) || this.businessId <= 0) {
      this.submitError.set('No pudimos identificar el negocio.');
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
    this.submitError.set(null);

    const { name, description } = this.form.getRawValue();
    const request: CreateCategoryRequest = { name, description };

    this.categoryService
      .createCategory(this.businessId, request)
      .subscribe({
        next: () => {
          this.router.navigate(['/business', this.businessId, 'menu']);
        },
        error: (err) => {
          console.error('Error creando categoría:', err);
          this.submitError.set(
            'No pudimos crear la categoría. Intentá nuevamente.'
          );
          this.submitting.set(false);
        },
      });
  }

  cancel(): void {
    this.router.navigate(['/business', this.businessId, 'menu']);
  }
}
