import { CurrencyPipe } from '@angular/common';
import { Component, effect, computed, inject, input, output, signal } from '@angular/core';
import { Router } from '@angular/router';

import { Category } from '../../models/category';
import { Item } from '../../../item/models/item';
import { BusinessContextService } from '../../../../core/services/business-context.service';
import { CategoryService } from '../../services/category.service';
import { ItemService } from '../../../item/services/item.service';
import { ConfirmDialogComponent } from '../../../../shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-category-section',
  imports: [CurrencyPipe, ConfirmDialogComponent],
  templateUrl: './category-section.component.html',
  styleUrl: './category-section.component.css',
})
export class CategorySectionComponent {
  private readonly itemService = inject(ItemService);
  private readonly categoryService = inject(CategoryService);
  private readonly router = inject(Router);
  protected readonly isOwner = inject(BusinessContextService).isOwner;

  readonly category = input.required<Category>();
  readonly businessId = input.required<number>();
  readonly editCategory = output<number>();
  readonly categoryDeleted = output<number>();

  readonly confirmingCategoryDelete = signal(false);
  readonly categoryDeleteLoading = signal(false);
  readonly categoryDeleteError = signal<string | null>(null);

  readonly items = signal<Item[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);

  readonly hasItems = computed(() => this.items().length > 0);

  readonly pendingDeleteItem = signal<Item | null>(null);
  readonly deleteLoading = signal(false);
  readonly deleteError = signal<string | null>(null);

  /** IDs de items con una petición de availability en vuelo */
  readonly availabilityLoading = signal<Set<number>>(new Set());
  readonly availabilityError = signal<string | null>(null);
  readonly featuredLoading = signal<Set<number>>(new Set());
  readonly featuredError = signal<string | null>(null);

  private readonly reloadEffect = effect(() => {
    const businessId = this.businessId();
    const categoryId = this.category().id;

    this.loadItems(businessId, categoryId);
  });

  loadItems(
    businessId = this.businessId(),
    categoryId = this.category().id
  ): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.items.set([]);

    this.itemService.getItems(businessId, categoryId).subscribe({
      next: (items) => {
        this.items.set(items ?? []);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error cargando items:', err);
        this.loadError.set('No pudimos cargar los productos.');
        this.loading.set(false);
      },
    });
  }

  onEditCategory(): void {
    this.editCategory.emit(this.category().id);
  }

  openCategoryDeleteDialog(): void {
    this.categoryDeleteError.set(null);
    this.confirmingCategoryDelete.set(true);
  }

  cancelCategoryDelete(): void {
    if (this.categoryDeleteLoading()) return;
    this.confirmingCategoryDelete.set(false);
    this.categoryDeleteError.set(null);
  }

  confirmCategoryDelete(): void {
    if (this.categoryDeleteLoading()) return;

    const categoryId = this.category().id;
    this.categoryDeleteLoading.set(true);
    this.categoryDeleteError.set(null);

    this.categoryService.deleteCategory(this.businessId(), categoryId).subscribe({
      next: () => this.categoryDeleted.emit(categoryId),
      error: (err) => {
        console.error('Error eliminando categoría:', err);
        this.categoryDeleteError.set('No pudimos eliminar la categoría. Intentá de nuevo.');
        this.categoryDeleteLoading.set(false);
      },
    });
  }

  goToCreateItem(): void {
    this.router.navigate([
      '/business',
      this.businessId(),
      'menu',
      'categories',
      this.category().id,
      'items',
      'create',
    ]);
  }

  goToEditItem(itemId: number): void {
    this.router.navigate([
      '/business',
      this.businessId(),
      'menu',
      'categories',
      this.category().id,
      'items',
      itemId,
      'edit',
    ]);
  }

  isAvailabilityLoading(itemId: number): boolean {
    return this.availabilityLoading().has(itemId);
  }

  toggleAvailability(item: Item): void {
    if (this.isAvailabilityLoading(item.id)) return;

    const newAvailable = !item.available;

    this.availabilityLoading.update((set) => new Set(set).add(item.id));
    this.availabilityError.set(null);

    this.itemService
      .updateAvailability(
        this.businessId(),
        this.category().id,
        item.id,
        newAvailable
      )
      .subscribe({
        next: (updated) => {
          this.items.update((list) =>
            list.map((i) => (i.id === updated.id ? updated : i))
          );
          this.availabilityLoading.update((set) => {
            const next = new Set(set);
            next.delete(item.id);
            return next;
          });
        },
        error: (err) => {
          console.error('Error actualizando disponibilidad:', err);
          this.availabilityError.set(
            'No pudimos cambiar la disponibilidad. Intentá de nuevo.'
          );
          this.availabilityLoading.update((set) => {
            const next = new Set(set);
            next.delete(item.id);
            return next;
          });
        },
      });
  }

  isFeaturedLoading(itemId: number): boolean {
    return this.featuredLoading().has(itemId);
  }

  toggleFeatured(item: Item): void {
    if (this.isFeaturedLoading(item.id)) return;

    const newFeatured = !item.featured;

    this.featuredLoading.update((set) => new Set(set).add(item.id));
    this.featuredError.set(null);

    this.itemService
      .updateFeatured(this.businessId(), this.category().id, item.id, newFeatured)
      .subscribe({
        next: (updated) => {
          this.items.update((current) =>
            current.map((i) => (i.id === updated.id ? updated : i))
          );
          this.featuredLoading.update((set) => {
            const next = new Set(set);
            next.delete(item.id);
            return next;
          });
        },
        error: (err) => {
          console.error('Error actualizando destacado:', err);
          this.featuredError.set('No pudimos actualizar el destacado. Intentá de nuevo.');
          this.featuredLoading.update((set) => {
            const next = new Set(set);
            next.delete(item.id);
            return next;
          });
        },
      });
  }

  openDeleteDialog(item: Item): void {
    this.deleteError.set(null);
    this.pendingDeleteItem.set(item);
  }

  cancelDelete(): void {
    if (this.deleteLoading()) return;
    this.pendingDeleteItem.set(null);
    this.deleteError.set(null);
  }

  confirmDelete(): void {
    const item = this.pendingDeleteItem();
    if (!item || this.deleteLoading()) return;

    this.deleteLoading.set(true);
    this.deleteError.set(null);

    this.itemService
      .deleteItem(this.businessId(), this.category().id, item.id)
      .subscribe({
        next: () => {
          this.items.update((list) => list.filter((i) => i.id !== item.id));
          this.deleteLoading.set(false);
          this.pendingDeleteItem.set(null);
        },
        error: (err) => {
          console.error('Error eliminando item:', err);
          this.deleteError.set('No pudimos eliminar el producto. Intentá de nuevo.');
          this.deleteLoading.set(false);
        },
      });
  }
}
