import { Component, OnInit, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { UpdateItemRequest } from '../../models/update-item-request';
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
  selector: 'app-edit-item',
  imports: [ReactiveFormsModule],
  templateUrl: './edit-item.component.html',
  styleUrl: './edit-item.component.css',
})
export class EditItemComponent implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly itemService = inject(ItemService);

  readonly businessId = Number(this.route.snapshot.paramMap.get('businessId'));
  readonly catalogId = Number(this.route.snapshot.paramMap.get('catalogId'));
  readonly categoryId = Number(this.route.snapshot.paramMap.get('categoryId'));
  readonly itemId = Number(this.route.snapshot.paramMap.get('itemId'));

  readonly loading = signal(true);
  readonly submitting = signal(false);
  readonly loadError = signal<string | null>(null);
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

  ngOnInit(): void {
    if (
      Number.isNaN(this.businessId) || this.businessId <= 0 ||
      Number.isNaN(this.catalogId) || this.catalogId <= 0 ||
      Number.isNaN(this.categoryId) || this.categoryId <= 0 ||
      Number.isNaN(this.itemId) || this.itemId <= 0
    ) {
      this.loadError.set('No pudimos identificar el producto.');
      this.loading.set(false);
      return;
    }

    this.loadItem();
  }

  loadItem(): void {
    this.loading.set(true);
    this.loadError.set(null);

    this.itemService
      .getItem(this.businessId, this.catalogId, this.categoryId, this.itemId)
      .subscribe({
        next: (item) => {
          this.form.patchValue({
            name: item.name,
            description: item.description ?? '',
            price: item.price,
            promotionalPrice: item.promotionalPrice ?? undefined,
            unit: item.unit ?? '',
            imageUrl: item.imageUrl ?? '',
          });
          this.loading.set(false);
        },
        error: (err) => {
          console.error('Error cargando producto:', err);
          this.loadError.set('No pudimos cargar el producto. Intentá nuevamente.');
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

    const { name, description, price, promotionalPrice, unit, imageUrl } =
      this.form.getRawValue();

    const request: UpdateItemRequest = {
      name,
      ...(description ? { description } : {}),
      price,
      ...(promotionalPrice != null ? { promotionalPrice } : {}),
      ...(unit ? { unit } : {}),
      ...(imageUrl ? { imageUrl } : {}),
    };

    this.itemService
      .updateItem(this.businessId, this.catalogId, this.categoryId, this.itemId, request)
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
          console.error('Error actualizando producto:', err);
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
