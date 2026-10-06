import {
  Component,
  OnDestroy,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, of, switchMap } from 'rxjs';

import { Business } from '../../models/business';
import { BusinessService } from '../../services/business.service';

@Component({
  selector: 'app-edit-business',
  imports: [ReactiveFormsModule],
  templateUrl: './edit-business.component.html',
  styleUrl: './edit-business.component.css',
})
export class EditBusinessComponent implements OnDestroy, OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly businessService = inject(BusinessService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly businessId = Number(this.route.snapshot.paramMap.get('businessId'));

  readonly loading = signal(true);
  readonly submitting = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly submitError = signal<string | null>(null);
  readonly logoError = signal<string | null>(null);
  readonly coverError = signal<string | null>(null);
  readonly selectedLogoFile = signal<File | null>(null);
  readonly selectedCoverFile = signal<File | null>(null);
  readonly logoPreviewUrl = signal<string | null>(null);
  readonly coverPreviewUrl = signal<string | null>(null);
  readonly existingLogoUrl = signal<string | null>(null);
  readonly existingCoverImageUrl = signal<string | null>(null);
  readonly displayedLogoUrl = computed(
    () => this.logoPreviewUrl() ?? this.existingLogoUrl()
  );
  readonly displayedCoverUrl = computed(
    () => this.coverPreviewUrl() ?? this.existingCoverImageUrl()
  );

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

  ngOnDestroy(): void {
    this.revokeImagePreview('logo');
    this.revokeImagePreview('cover');
  }

  loadBusiness(): void {
    this.loading.set(true);
    this.loadError.set(null);

    this.businessService.getBusinessById(this.businessId).subscribe({
      next: (business) => {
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

        this.existingLogoUrl.set(business.logoUrl ?? null);
        this.existingCoverImageUrl.set(business.coverImageUrl ?? null);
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
    const logoFile = this.selectedLogoFile();
    const coverFile = this.selectedCoverFile();

    this.businessService
      .updateBusiness(this.businessId, this.form.getRawValue())
      .pipe(
        switchMap(() => this.uploadSelectedImages(logoFile, coverFile)),
        switchMap(() => this.businessService.getBusinessById(this.businessId))
      )
      .subscribe({
        next: (business) => {
          this.existingLogoUrl.set(business.logoUrl ?? null);
          this.existingCoverImageUrl.set(business.coverImageUrl ?? null);
          this.clearSelectedImage('logo');
          this.clearSelectedImage('cover');
          this.router.navigate(['/business', this.businessId]);
        },
        error: (error) => {
          console.error('Error guardando negocio o imágenes:', error);
          this.submitError.set(
            'No pudimos guardar los cambios o subir las imágenes. Intentá nuevamente.'
          );
          this.submitting.set(false);
        },
      });
  }

  onImageSelected(event: Event, type: 'logo' | 'cover'): void {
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
      this.clearSelectedImage(type);
      this.imageError(type).set('Seleccioná una imagen JPG, PNG o WEBP.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      this.clearSelectedImage(type);
      this.imageError(type).set('La imagen no puede superar los 5 MB.');
      return;
    }

    this.imageError(type).set(null);
    this.setSelectedImage(type, file);
  }

  clearSelectedImage(type: 'logo' | 'cover'): void {
    this.revokeImagePreview(type);
    this.selectedImageFile(type).set(null);
    this.imageError(type).set(null);
  }

  private uploadSelectedImages(
    logoFile: File | null,
    coverFile: File | null
  ): Observable<Business | null> {
    let logoUpload: Observable<Business | null> = of(null);
    if (logoFile) {
      logoUpload = this.businessService.uploadLogo(this.businessId, logoFile);
    }

    return logoUpload.pipe(
      switchMap(() => {
        if (!coverFile) {
          return of(null);
        }

        return this.businessService.uploadCover(this.businessId, coverFile);
      })
    );
  }

  private setSelectedImage(type: 'logo' | 'cover', file: File): void {
    this.revokeImagePreview(type);
    this.selectedImageFile(type).set(file);
    this.imagePreviewUrl(type).set(URL.createObjectURL(file));
  }

  private revokeImagePreview(type: 'logo' | 'cover'): void {
    const previewUrl = this.imagePreviewUrl(type)();
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      this.imagePreviewUrl(type).set(null);
    }
  }

  private selectedImageFile(type: 'logo' | 'cover') {
    return type === 'logo' ? this.selectedLogoFile : this.selectedCoverFile;
  }

  private imagePreviewUrl(type: 'logo' | 'cover') {
    return type === 'logo' ? this.logoPreviewUrl : this.coverPreviewUrl;
  }

  private imageError(type: 'logo' | 'cover') {
    return type === 'logo' ? this.logoError : this.coverError;
  }

  cancel(): void {
    this.router.navigate(['/business', this.businessId]);
  }
}
