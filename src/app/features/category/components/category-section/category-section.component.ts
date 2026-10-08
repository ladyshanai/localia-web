import { CurrencyPipe } from '@angular/common';
import { Component, effect, computed, inject, input, output, signal } from '@angular/core';
import { Router } from '@angular/router';

import { Category } from '../../models/category';
import { Item } from '../../../item/models/item';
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
  private readonly router = inject(Router);

  readonly category = input.required<Category>();
  readonly businessId = input.required<number>();
  readonly catalogId = input.required<number>();
  readonly currency = input.required<string>();
  readonly editCategory = output<number>();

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
    const catalogId = this.catalogId();
    const categoryId = this.category().id;

    this.loadItems(businessId, catalogId, categoryId);
  });

  loadItems(
    businessId = this.businessId(),
    catalogId = this.catalogId(),
    categoryId = this.category().id
  ): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.items.set([]);

    this.itemService.getItems(businessId, catalogId, categoryId).subscribe({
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

  goToCreateItem(): void {
    this.router.navigate([
      '/business',
      this.businessId(),
      'catalogs',
      this.catalogId(),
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
      'catalogs',
      this.catalogId(),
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
        this.catalogId(),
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
      .updateFeatured(this.businessId(), this.catalogId(), this.category().id, item.id, newFeatured)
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
      .deleteItem(this.businessId(), this.catalogId(), this.category().id, item.id)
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
