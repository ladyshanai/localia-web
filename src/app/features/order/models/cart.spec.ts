import { CartLine, addLine } from './cart';
import { canBeCompleted, isFull, isIncomplete, toggleOption } from './selection';

const line = (changes: Partial<CartLine> = {}): CartLine => ({
  itemId: 1,
  name: 'Muzzarella',
  optionIds: [1, 2],
  optionNames: [],
  quantity: 1,
  note: '',
  ...changes,
});

const group = (minSelections: number, maxSelections: number, available = 3) => ({
  id: 1,
  name: 'Grupo',
  minSelections,
  maxSelections,
  options: [1, 2, 3].map((id) => ({
    id,
    name: `${id}`,
    additionalPrice: 0,
    available: id <= available,
  })),
});

describe('addLine', () => {
  it('junta lo mismo, sin importar el orden de las opciones', () => {
    const lines = addLine([line({ quantity: 2 })], line({ optionIds: [2, 1], quantity: 3 }));
    expect(lines.map(({ quantity }) => quantity)).toEqual([5]);
  });

  it('separa distintas opciones, comentarios o productos', () => {
    let lines = [line()];
    lines = addLine(lines, line({ optionIds: [1] }));
    lines = addLine(lines, line({ note: 'Sin sal' }));
    lines = addLine(lines, line({ itemId: 2 }));
    expect(lines).toHaveLength(4);
  });

  it('no pasa de 99 unidades', () => {
    expect(addLine([line({ quantity: 98 })], line({ quantity: 5 }))[0].quantity).toBe(99);
  });
});

describe('selección de opciones', () => {
  it('reemplaza la variante y no permite sacarla', () => {
    const size = group(1, 1);
    expect([...toggleOption(size, new Set([1, 9]), 2)]).toEqual([9, 2]);
    expect([...toggleOption(size, new Set([1]), 1)]).toEqual([1]);
  });

  it('permite sacar un extra y frena en el máximo', () => {
    const extras = group(0, 2);
    expect([...toggleOption(extras, new Set([1]), 1)]).toEqual([]);
    expect([...toggleOption(extras, new Set([1, 2]), 3)]).toEqual([1, 2]);
    expect(isFull(extras, new Set([1, 2]))).toBe(true);
    expect(isFull(extras, new Set([1]))).toBe(false);
  });

  it('detecta lo que falta y lo que no se puede completar', () => {
    expect(isIncomplete(group(2, 3), new Set([1]))).toBe(true);
    expect(isIncomplete(group(2, 3), new Set([1, 3]))).toBe(false);
    expect(canBeCompleted(group(2, 3, 1))).toBe(false);
    expect(canBeCompleted(group(1, 1, 1))).toBe(true);
  });
});
