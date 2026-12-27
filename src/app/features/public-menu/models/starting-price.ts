import { OptionGroup } from '../../item/models/option-group';

export interface StartingPrice {
  /** Lo mínimo que suman las opciones obligatorias. */
  additional: number;
  /** Si el precio final depende de lo que se elija en las opciones obligatorias. */
  varies: boolean;
}

export function getStartingPrice(groups: OptionGroup[]): StartingPrice {
  let additional = 0;
  let varies = false;

  for (const group of groups.filter((candidate) => candidate.minSelections > 0)) {
    const available = group.options.filter((option) => option.available);
    const prices = (available.length >= group.minSelections ? available : group.options)
      .map((option) => option.additionalPrice)
      .sort((a, b) => a - b);

    additional += prices.slice(0, group.minSelections).reduce((sum, price) => sum + price, 0);
    varies ||= prices[0] !== prices[prices.length - 1];
  }

  return { additional, varies };
}
