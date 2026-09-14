import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { UpdateCategoryRequest } from '../../models/update-category-request';
import { CategoryService } from '../../services/category.service';

@Component({
  selector: 'app-edit-category',
  imports: [ReactiveFormsModule],
  templateUrl: './edit-category.component.html',
  styleUrl: './edit-category.component.css',
})
export class EditCategoryComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly categoryService = inject(CategoryService);

  businessId = 0;
  catalogId = 0;
  categoryId = 0;

  readonly loading = signal(true);
  readonly submitting = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly submitError = signal<string | null>(null);

  readonly form = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(150)]],
    description: ['', Validators.maxLength(1000)],
  });

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const businessId = Number(params.get('businessId'));
      const catalogId = Number(params.get('catalogId'));
      const categoryId = Number(params.get('categoryId'));

      if (!Number.isInteger(businessId) || businessId <= 0 || !Number.isInteger(catalogId) || catalogId <= 0 || !Number.isInteger(categoryId) || categoryId <= 0) {
        this.businessId = 0;
        this.catalogId = 0;
        this.categoryId = 0;
        this.loadError.set('No pudimos identificar la categoría.');
        this.loading.set(false);
        this.submitError.set(null);
        return;
      }

      this.businessId = businessId;
      this.catalogId = catalogId;
      this.categoryId = categoryId;
      this.loadError.set(null);
      this.submitError.set(null);
      this.submitting.set(false);
      this.loadCategory();
    });
  }

  loadCategory(): void {
    this.loading.set(true);
    this.loadError.set(null);

    this.categoryService
      .getCategory(this.businessId, this.catalogId, this.categoryId)
      .subscribe({
        next: (category) => {
          this.form.reset({
            name: '',
            description: '',
          });

          this.form.patchValue({
            name: category.name,
            description: category.description ?? '',
          });

          this.loading.set(false);
        },
        error: (err) => {
          console.error('Error cargando categoría:', err);
          this.loadError.set('No pudimos cargar la categoría. Intentá nuevamente.');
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

    const { name, description } = this.form.getRawValue();
    const request: UpdateCategoryRequest = { name, description };

    this.categoryService
      .updateCategory(this.businessId, this.catalogId, this.categoryId, request)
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
          console.error('Error actualizando categoría:', err);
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
