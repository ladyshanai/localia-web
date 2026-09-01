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

  readonly businessId = Number(this.route.snapshot.paramMap.get('businessId'));
  readonly catalogId = Number(this.route.snapshot.paramMap.get('catalogId'));
  readonly categoryId = Number(this.route.snapshot.paramMap.get('categoryId'));

  readonly loading = signal(true);
  readonly submitting = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly submitError = signal<string | null>(null);

  readonly form = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(150)]],
    description: ['', Validators.maxLength(1000)],
  });

  ngOnInit(): void {
    if (
      Number.isNaN(this.businessId) || this.businessId <= 0 ||
      Number.isNaN(this.catalogId) || this.catalogId <= 0 ||
      Number.isNaN(this.categoryId) || this.categoryId <= 0
    ) {
      this.loadError.set('No pudimos identificar la categoría.');
      this.loading.set(false);
      return;
    }

    this.loadCategory();
  }

  loadCategory(): void {
    this.loading.set(true);
    this.loadError.set(null);

    this.categoryService
      .getCategory(this.businessId, this.catalogId, this.categoryId)
      .subscribe({
        next: (category) => {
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
