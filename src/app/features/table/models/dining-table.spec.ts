import { DiningTable, numberedNames, sortTables, tableUrl } from './dining-table';

const table = (name: string): DiningTable => ({ id: 1, name, code: 'abc_-9' });

describe('dining table', () => {
  it('sorts numbers naturally and ignores case', () => {
    const names = sortTables([table('Mesa 10'), table('patio'), table('Mesa 2'), table('Barra')]);
    expect(names.map(({ name }) => name)).toEqual(['Barra', 'Mesa 2', 'Mesa 10', 'patio']);
  });

  it('creates numbered names including both ends', () => {
    expect(numberedNames(' Mesa ', 9, 11)).toEqual(['Mesa 9', 'Mesa 10', 'Mesa 11']);
    expect(numberedNames('Mesa', 1, 1)).toEqual(['Mesa 1']);
  });

  it('builds the link from the code only', () => {
    expect(tableUrl(table('Mesa 1'))).toMatch(/^https?:\/\/[^/]+\/mesa\/abc_-9$/);
  });
});
