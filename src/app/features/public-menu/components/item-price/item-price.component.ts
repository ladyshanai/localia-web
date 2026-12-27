import { CurrencyPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';

import { PublicItem } from '../../models/public-menu';
import { getStartingPrice } from '../../models/starting-price';

@Component({
  selector: 'app-item-price',
  imports: [CurrencyPipe],
  templateUrl: './item-price.component.html',
  styleUrl: './item-price.component.css',
})
export class ItemPriceComponent {
  readonly item = input.required<PublicItem>();

  readonly startingPrice = computed(() => getStartingPrice(this.item().optionGroups));
  readonly originalPrice = computed(() => this.item().price + this.startingPrice().additional);
  readonly promotionalPrice = computed(() => {
    const promotional = this.item().promotionalPrice;
    return promotional === null ? null : promotional + this.startingPrice().additional;
  });
}
