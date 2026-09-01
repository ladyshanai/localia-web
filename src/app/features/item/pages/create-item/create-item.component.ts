import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { CreateItemRequest } from '../../models/create-item-request';
import { ItemService } from '../../services/item.service';

const promotionalPriceLessThanPrice: ValidatorFn = (
  control: AbstractControl
): ValidationErrors | null => {
  const price = control.get('price')?.value;
  const promo = control.get('promotionalPrice')?.value;
  if (promo !== null && promo !== '' && price !== null && price !== '') {
    return Number(promo) < Number(price) ? null : { promoNotLessThanPrice: true };
  }
  return null;
};

@Component({
  selector: 'app-create-item',
  imports: [ReactiveFormsModule],
  templateUrl: './create-item.component.html',
  styleUrl: './create-item.component.css',
})
export class CreateItemComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly itemService = inject(ItemService);

  readonly businessId = Number(this.route.snapshot.paramMap.get('businessId'));
  readonly catalogId = Number(this.route.snapshot.paramMap.get('catalogId'));
  readonly categoryId = Number(this.route.snapshot.paramMap.get('categoryId'));

  readonly submitting = signal(false);
  readonly submitError = signal<string | null>(null);

  readonly form = this.formBuilder.nonNullable.group(
    {
      name: ['', [Validators.required, Validators.maxLength(150)]],
      description: [''],
      price: [null as unknown as number, [Validators.required, Validators.min(0)]],
      promotionalPrice: [null as unknown as number, Validators.min(0)],
      unit: ['', Validators.maxLength(50)],
      imageUrl: ['', Validators.maxLength(1000)],
    },
    { validators: promotionalPriceLessThanPrice }
  );

  submit(): void {
    if (
      Number.isNaN(this.businessId) || this.businessId <= 0 ||
      Number.isNaN(this.catalogId) || this.catalogId <= 0 ||
      Number.isNaN(this.categoryId) || this.categoryId <= 0
    ) {
      this.submitError.set('No pudimos identificar la categoría.');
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

    const { name, description, price, promotionalPrice, unit, imageUrl } =
      this.form.getRawValue();

    const request: CreateItemRequest = {
      name,
      ...(description ? { description } : {}),
      price,
      ...(promotionalPrice != null ? { promotionalPrice } : {}),
      ...(unit ? { unit } : {}),
      ...(imageUrl ? { imageUrl } : {}),
    };

    this.itemService
      .createItem(this.businessId, this.catalogId, this.categoryId, request)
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
          console.error('Error creando producto:', err);
          this.submitError.set(
            'No pudimos crear el producto. Intentá nuevamente.'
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
