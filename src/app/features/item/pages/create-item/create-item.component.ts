import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormArray,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { of, switchMap } from 'rxjs';

import { CreateItemRequest } from '../../models/create-item-request';
import { OptionGroupsEditorComponent } from '../../components/option-groups-editor/option-groups-editor.component';
import {
  OptionGroupForm,
  toOptionGroupRequests,
} from '../../components/option-groups-editor/option-groups-form';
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
  imports: [ReactiveFormsModule, OptionGroupsEditorComponent],
  templateUrl: './create-item.component.html',
  styleUrl: './create-item.component.css',
})
export class CreateItemComponent implements OnDestroy, OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly itemService = inject(ItemService);

  businessId = 0;
  categoryId = 0;

  readonly submitting = signal(false);
  readonly submitError = signal<string | null>(null);
  readonly imageError = signal<string | null>(null);
  readonly selectedImageFile = signal<File | null>(null);
  readonly imagePreviewUrl = signal<string | null>(null);

  readonly form = this.formBuilder.nonNullable.group(
    {
      name: ['', [Validators.required, Validators.maxLength(150)]],
      description: [''],
      price: [null as unknown as number, [Validators.required, Validators.min(0)]],
      promotionalPrice: [null as unknown as number, Validators.min(0)],
      unit: ['', Validators.maxLength(50)],
      optionGroups: new FormArray<OptionGroupForm>([]),
    },
    { validators: promotionalPriceLessThanPrice }
  );

  ngOnDestroy(): void {
    this.revokeImagePreview();
  }

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const businessId = Number(params.get('businessId'));
      const categoryId = Number(params.get('categoryId'));

      if (!Number.isInteger(businessId) || businessId <= 0 || !Number.isInteger(categoryId) || categoryId <= 0) {
        this.businessId = 0;
        this.categoryId = 0;
        this.submitError.set('No pudimos identificar la categoría.');
        return;
      }

      this.businessId = businessId;
      this.categoryId = categoryId;
      this.submitError.set(null);
    });
  }

  submit(): void {
    if (!Number.isInteger(this.businessId) || this.businessId <= 0 || !Number.isInteger(this.categoryId) || this.categoryId <= 0) {
      this.submitError.set('No pudimos identificar la categoría.');
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.submitError.set('Revisá los campos marcados.');
      return;
    }

    if (this.submitting()) {
      return;
    }

    this.submitting.set(true);
    this.submitError.set(null);

    const { name, description, price, promotionalPrice, unit } =
      this.form.getRawValue();

    const request: CreateItemRequest = {
      name,
      ...(description ? { description } : {}),
      price,
      ...(promotionalPrice != null ? { promotionalPrice } : {}),
      unit: unit.trim() || null,
      optionGroups: toOptionGroupRequests(this.form.controls.optionGroups),
    };

    this.itemService
      .createItem(this.businessId, this.categoryId, request)
      .pipe(
        switchMap((item) => {
          const file = this.selectedImageFile();
          return file
            ? this.itemService.uploadImage(
                this.businessId,
                this.categoryId,
                item.id,
                file
              )
            : of(item);
        })
      )
      .subscribe({
        next: () => {
          this.router.navigate(['/business', this.businessId, 'menu']);
        },
        error: (err) => {
          console.error('Error guardando producto o imagen:', err);
          this.submitError.set(
            'No pudimos guardar el producto o su imagen. Intentá nuevamente.'
          );
          this.submitting.set(false);
        },
      });
  }

  onImageSelected(event: Event): void {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) {
      return;
    }

    const file = input.files?.[0] ?? null;
    input.value = '';

    if (!file) {
      return;
    }

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      this.clearSelectedImage();
      this.imageError.set('Seleccioná una imagen JPG, PNG o WEBP.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      this.clearSelectedImage();
      this.imageError.set('La imagen no puede superar los 5 MB.');
      return;
    }

    this.imageError.set(null);
    this.setSelectedImage(file);
  }

  clearSelectedImage(): void {
    this.setSelectedImage(null);
    this.imageError.set(null);
  }

  private setSelectedImage(file: File | null): void {
    this.revokeImagePreview();
    this.selectedImageFile.set(file);
    this.imagePreviewUrl.set(file ? URL.createObjectURL(file) : null);
  }

  private revokeImagePreview(): void {
    const previewUrl = this.imagePreviewUrl();
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      this.imagePreviewUrl.set(null);
    }
  }

  cancel(): void {
    this.router.navigate(['/business', this.businessId, 'menu']);
  }
}
