import { OptionGroup } from '../../item/models/option-group';

const countSelected = (group: OptionGroup, selected: ReadonlySet<number>): number =>
  group.options.filter(({ id }) => selected.has(id)).length;

/** Marca o desmarca una opción sin pasarse del máximo. Si el máximo es 1, reemplaza la anterior. */
export function toggleOption(
  group: OptionGroup,
  selected: ReadonlySet<number>,
  optionId: number,
): Set<number> {
  const next = new Set(selected);

  if (next.has(optionId)) {
    // Una variante obligatoria se cambia por otra, no se saca.
    if (group.minSelections !== 1 || group.maxSelections !== 1) next.delete(optionId);
  } else if (group.maxSelections === 1) {
    group.options.forEach(({ id }) => next.delete(id));
    next.add(optionId);
  } else if (countSelected(group, next) < group.maxSelections) {
    next.add(optionId);
  }

  return next;
}

export function isFull(group: OptionGroup, selected: ReadonlySet<number>): boolean {
  return group.maxSelections > 1 && countSelected(group, selected) >= group.maxSelections;
}

export function isIncomplete(group: OptionGroup, selected: ReadonlySet<number>): boolean {
  return countSelected(group, selected) < group.minSelections;
}

/** Falta stock para llegar al mínimo: el producto no se puede pedir. */
export function canBeCompleted(group: OptionGroup): boolean {
  return group.options.filter(({ available }) => available).length >= group.minSelections;
}
