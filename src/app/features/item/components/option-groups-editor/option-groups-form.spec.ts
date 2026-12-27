import { FormArray } from '@angular/forms';

import {
  createOptionForm,
  createOptionGroupForm,
  toOptionGroupRequests,
} from './option-groups-form';

const option = (id: number) => ({ id, name: `Opción ${id}`, additionalPrice: 10, available: true });

describe('option-groups-form', () => {
  it('conserva los ids y completa los valores vacíos', () => {
    const group = createOptionGroupForm({
      id: 5,
      name: ' Agregados ',
      minSelections: 0,
      maxSelections: 2,
      options: [option(1), option(2)],
    });
    const added = createOptionForm();
    added.controls.name.setValue('Nueva');
    group.controls.options.push(added);

    expect(toOptionGroupRequests(new FormArray([group]))).toEqual([
      {
        id: 5,
        name: 'Agregados',
        minSelections: 0,
        maxSelections: 3,
        options: [
          option(1),
          option(2),
          { name: 'Nueva', additionalPrice: 0, available: true },
        ],
      },
    ]);
  });

  it('valida mínimo, máximo y cantidad de opciones', () => {
    const group = createOptionGroupForm({
      name: 'Tamaño',
      minSelections: 1,
      maxSelections: 1,
      options: [option(1), option(2)],
    });
    expect(group.valid).toBe(true);

    group.controls.maxSelections.setValue(3);
    expect(group.hasError('maxOverOptions')).toBe(true);

    group.controls.maxSelections.setValue(1);
    group.controls.minSelections.setValue(2);
    expect(group.hasError('minOverMax')).toBe(true);

    group.controls.minSelections.setValue(0.5);
    expect(group.controls.minSelections.valid).toBe(false);

    group.controls.options.clear();
    expect(group.hasError('noOptions')).toBe(true);
  });
});
