import { getStartingPrice } from './starting-price';

const group = (minSelections: number, prices: number[], unavailable: number[] = []) => ({
  id: 1,
  name: 'Grupo',
  minSelections,
  maxSelections: prices.length,
  options: prices.map((additionalPrice, id) => ({
    id,
    name: `Opción ${id}`,
    additionalPrice,
    available: !unavailable.includes(id),
  })),
});

describe('getStartingPrice', () => {
  it('ignora los extras opcionales', () => {
    expect(getStartingPrice([group(0, [100, 200])])).toEqual({ additional: 0, varies: false });
  });

  it('suma las opciones obligatorias más baratas', () => {
    expect(getStartingPrice([group(1, [500, 0]), group(2, [30, 10, 20])])).toEqual({
      additional: 30,
      varies: true,
    });
  });

  it('no cuenta las opciones agotadas', () => {
    expect(getStartingPrice([group(1, [0, 400], [0])])).toEqual({ additional: 400, varies: false });
  });
});
