export const MAX_QUANTITY = 99;
export const MAX_LINES = 50;

export interface CartLine {
  itemId: number;
  name: string;
  optionIds: number[];
  optionNames: string[];
  quantity: number;
  note: string;
}

const sameChoice = (a: CartLine, b: CartLine): boolean =>
  a.itemId === b.itemId &&
  a.note === b.note &&
  a.optionIds.length === b.optionIds.length &&
  a.optionIds.every((id) => b.optionIds.includes(id));

/** Lo mismo pedido dos veces queda en una sola línea. */
export function addLine(lines: CartLine[], added: CartLine): CartLine[] {
  const index = lines.findIndex((line) => sameChoice(line, added));
  if (index < 0) return [...lines, added];

  return lines.map((line, position) =>
    position === index
      ? { ...line, quantity: Math.min(MAX_QUANTITY, line.quantity + added.quantity) }
      : line,
  );
}
