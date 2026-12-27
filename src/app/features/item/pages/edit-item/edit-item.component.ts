import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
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

import { Item } from '../../models/item';
import { UpdateItemRequest } from '../../models/update-item-request';
import { OptionGroupsEditorComponent } from '../../components/option-groups-editor/option-groups-editor.component';
import {
  OptionGroupForm,
  createOptionGroupForm,
  toOptionGroupRequests,
} from '../../components/option-groups-editor/option-groups-form';
import { ItemService } from '../../services/item.service';

const promotionalPriceLessThanPrice: ValidatorFn = (
  control: AbstractControl
): ValidationErrors | null => {
  const price = control.get('price')?.value;
  const promo = control.get('promotionalPrice')?.value;
  const promotionalPriceIsEmpty =
    promo === null || promo === undefined || promo === '';
  const priceIsEmpty = price === null || price === undefined || price === '';

  if (promotionalPriceIsEmpty || priceIsEmpty) {
    return null;
  }

  return Number(promo) < Number(price) ? null : { promoNotLessThanPrice: true };
};

@Component({
  selector: 'app-edit-item',
  imports: [ReactiveFormsModule, OptionGroupsEditorComponent],
  templateUrl: './edit-item.component.html',
  styleUrl: './edit-item.component.css',
})
export class EditItemComponent implements OnDestroy, OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly itemService = inject(ItemService);

  businessId = 0;
  categoryId = 0;
  itemId = 0;

  readonly loading = signal(true);
  readonly submitting = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly submitError = signal<string | null>(null);
  readonly imageError = signal<string | null>(null);
  readonly selectedImageFile = signal<File | null>(null);
  readonly imagePreviewUrl = signal<string | null>(null);
  readonly existingImageUrl = signal<string | null>(null);
  readonly displayedImageUrl = computed(
    () => this.imagePreviewUrl() ?? this.existingImageUrl()
  );

  readonly form = this.formBuilder.group(
    {
      name: this.formBuilder.nonNullable.control('', [
        Validators.required,
        Validators.maxLength(150),
      ]),
      description: this.formBuilder.nonNullable.control(''),
      price: this.formBuilder.control<number | null>(null, [
        Validators.required,
        Validators.min(0),
      ]),
      promotionalPrice: this.formBuilder.control<number | null>(
        null,
        Validators.min(0)
      ),
      unit: this.formBuilder.nonNullable.control('', Validators.maxLength(50)),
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
      const itemId = Number(params.get('itemId'));

      if (!Number.isInteger(businessId) || businessId <= 0 || !Number.isInteger(categoryId) || categoryId <= 0 || !Number.isInteger(itemId) || itemId <= 0) {
        this.businessId = 0;
        this.categoryId = 0;
        this.itemId = 0;
        this.loadError.set('No pudimos identificar el producto.');
        this.loading.set(false);
        this.submitError.set(null);
        return;
      }

      this.businessId = businessId;
      this.categoryId = categoryId;
      this.itemId = itemId;
      this.loadError.set(null);
      this.submitError.set(null);
      this.submitting.set(false);
      this.clearSelectedImage();
      this.existingImageUrl.set(null);
      this.form.controls.optionGroups.clear();
      this.form.reset({
        name: '',
        description: '',
        price: null,
        promotionalPrice: null,
        unit: '',
      });
      this.loadItem();
    });
  }

  loadItem(): void {
    this.loading.set(true);
    this.loadError.set(null);

    this.itemService
      .getItem(this.businessId, this.categoryId, this.itemId)
      .subscribe({
        next: (item) => {
          this.form.patchValue({
            name: item.name,
            description: item.description ?? '',
            price: item.price,
            promotionalPrice: item.promotionalPrice ?? null,
            unit: item.unit ?? '',
          });
          this.form.controls.optionGroups.clear();
          item.optionGroups.forEach((group) =>
            this.form.controls.optionGroups.push(createOptionGroupForm(group))
          );
          this.form.markAsPristine();
          this.existingImageUrl.set(item.imageUrl ?? null);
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
    const price = this.form.controls.price.value;
    if (this.form.invalid || price === null) {
      this.form.markAllAsTouched();
      this.submitError.set('Revisá los campos marcados.');
      return;
    }

    if (this.submitting()) {
      return;
    }

    this.submitting.set(true);
    this.submitError.set(null);

    const { name, description, promotionalPrice, unit } =
      this.form.getRawValue();

    const request: UpdateItemRequest = {
      name: name.trim(),
      description: description.trim(),
      price,
      ...(promotionalPrice != null ? { promotionalPrice } : {}),
      unit: unit.trim() || null,
      optionGroups: toOptionGroupRequests(this.form.controls.optionGroups),
    };

    this.itemService
      .updateItem(this.businessId, this.categoryId, this.itemId, request)
      .pipe(
        switchMap((item: Item) => {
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
          console.error('Error guardando cambios o imagen:', err);
          this.submitError.set(
            'No pudimos guardar los cambios o su imagen. Intentá nuevamente.'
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
