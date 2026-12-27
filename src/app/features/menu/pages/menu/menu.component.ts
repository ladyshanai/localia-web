import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';

import { environment } from '../../../../../environments/environment';
import { BusinessContextService } from '../../../../core/services/business-context.service';
import { Business } from '../../../business/models/business';
import { BusinessService } from '../../../business/services/business.service';
import { CategorySectionComponent } from '../../../category/components/category-section/category-section.component';
import { Category } from '../../../category/models/category';
import { CategoryService } from '../../../category/services/category.service';

@Component({
  selector: 'app-menu',
  imports: [CategorySectionComponent],
  templateUrl: './menu.component.html',
  styleUrl: './menu.component.css',
})
export class MenuComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly categoryService = inject(CategoryService);
  private readonly businessService = inject(BusinessService);
  protected readonly isOwner = inject(BusinessContextService).isOwner;

  readonly businessId = signal(0);
  readonly business = signal<Business | null>(null);
  readonly categories = signal<Category[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly publishing = signal(false);
  readonly publishError = signal<string | null>(null);

  readonly publicMenuUrl = computed(() => {
    const business = this.business();
    return business?.published
      ? `${environment.publicWebUrl.replace(/\/+$/, '')}/${business.slug}`
      : null;
  });

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      this.businessId.set(Number(params.get('businessId')));
      this.loadMenu();
    });
  }

  loadMenu(): void {
    const businessId = this.businessId();

    this.loading.set(true);
    this.loadError.set(null);
    this.publishError.set(null);

    forkJoin({
      business: this.businessService.getBusinessById(businessId),
      categories: this.categoryService.getCategories(businessId),
    }).subscribe({
      next: ({ business, categories }) => {
        if (this.businessId() !== businessId) return;

        this.business.set(business);
        this.categories.set(categories);
        this.loading.set(false);
      },
      error: (err) => {
        if (this.businessId() !== businessId) return;

        console.error('Error cargando el menú:', err);
        this.loadError.set('Intentá nuevamente.');
        this.loading.set(false);
      },
    });
  }

  publish(): void {
    const businessId = this.businessId();
    this.publishing.set(true);
    this.publishError.set(null);

    this.businessService.updatePublication(businessId, true).subscribe({
      next: (business) => {
        this.publishing.set(false);
        if (this.businessId() === businessId) this.business.set(business);
      },
      error: (error: HttpErrorResponse) => {
        this.publishing.set(false);
        if (this.businessId() !== businessId) return;
        this.publishError.set(error.error?.message ?? 'No pudimos publicar el negocio. Intentá de nuevo.');
      },
    });
  }

  goToCreateCategory(): void {
    this.router.navigate(['/business', this.businessId(), 'menu', 'categories', 'create']);
  }

  goToEditCategory(categoryId: number): void {
    this.router.navigate(['/business', this.businessId(), 'menu', 'categories', categoryId, 'edit']);
  }

  removeCategory(categoryId: number): void {
    this.categories.update((list) => list.filter((category) => category.id !== categoryId));
  }
}
