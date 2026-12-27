import { CurrencyPipe } from '@angular/common';
import { Component, computed, input, output, signal } from '@angular/core';

import { OptionGroup } from '../../../item/models/option-group';
import { PublicItem } from '../../../public-menu/models/public-menu';
import { CartLine, MAX_QUANTITY } from '../../models/cart';
import { canBeCompleted, isFull, isIncomplete, toggleOption } from '../../models/selection';

/** Elección de opciones, cantidad y comentario de un producto. */
@Component({
  selector: 'app-item-order-form',
  imports: [CurrencyPipe],
  templateUrl: './item-order-form.component.html',
  styleUrl: './item-order-form.component.css',
})
export class ItemOrderFormComponent {
  readonly item = input.required<PublicItem>();
  readonly add = output<CartLine>();

  protected readonly maxQuantity = MAX_QUANTITY;
  protected readonly selected = signal<ReadonlySet<number>>(new Set());
  protected readonly quantity = signal(1);
  protected readonly note = signal('');
  protected readonly submitted = signal(false);

  protected readonly orderable = computed(
    () => this.item().available && this.item().optionGroups.every(canBeCompleted),
  );
  /** Solo orienta mientras se elige: el precio que vale es el del backend, en el carrito. */
  protected readonly estimatedTotal = computed(() => {
    const { price, promotionalPrice, optionGroups } = this.item();
    const extras = optionGroups
      .flatMap(({ options }) => options)
      .filter(({ id }) => this.selected().has(id))
      .reduce((sum, { additionalPrice }) => sum + additionalPrice, 0);
    return ((promotionalPrice ?? price) + extras) * this.quantity();
  });

  protected toggle(group: OptionGroup, optionId: number, input: HTMLInputElement): void {
    this.selected.update((selected) => toggleOption(group, selected, optionId));
    input.checked = this.selected().has(optionId);
  }

  protected isDisabled(group: OptionGroup, optionId: number, available: boolean): boolean {
    return !available || (isFull(group, this.selected()) && !this.selected().has(optionId));
  }

  protected showMissing(group: OptionGroup): boolean {
    return this.submitted() && isIncomplete(group, this.selected());
  }

  protected isSingleChoice({ minSelections, maxSelections }: OptionGroup): boolean {
    return minSelections === 1 && maxSelections === 1;
  }

  protected describeSelection({ minSelections: min, maxSelections: max }: OptionGroup): string {
    if (min === 0) return `Opcional, hasta ${max}`;
    if (min === max) return `Elegí ${min}`;
    return `Elegí entre ${min} y ${max}`;
  }

  protected submit(): void {
    const { id, name, optionGroups } = this.item();
    this.submitted.set(true);

    const missing = optionGroups.find((group) => isIncomplete(group, this.selected()));
    if (missing) {
      document.getElementById(`group-${missing.id}`)?.scrollIntoView({ block: 'center' });
      return;
    }

    const options = optionGroups
      .flatMap((group) => group.options)
      .filter((option) => this.selected().has(option.id));

    this.add.emit({
      itemId: id,
      name,
      optionIds: options.map((option) => option.id),
      optionNames: options.map((option) => option.name),
      quantity: this.quantity(),
      note: this.note().trim(),
    });
  }
}
