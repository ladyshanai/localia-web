import {
  AbstractControl,
  FormArray,
  FormControl,
  FormGroup,
  ValidationErrors,
  Validators,
} from '@angular/forms';

import { ItemOption, OptionGroup, OptionGroupRequest } from '../../models/option-group';

export type OptionForm = FormGroup<{
  id: FormControl<number | null>;
  name: FormControl<string>;
  additionalPrice: FormControl<number | null>;
  available: FormControl<boolean>;
}>;

export type OptionGroupForm = FormGroup<{
  id: FormControl<number | null>;
  name: FormControl<string>;
  minSelections: FormControl<number | null>;
  /** Vacío significa "todas las opciones". */
  maxSelections: FormControl<number | null>;
  options: FormArray<OptionForm>;
}>;

const wholeNumber = Validators.pattern(/^\d+$/);

function notBlank(control: AbstractControl<string>): ValidationErrors | null {
  return control.value.trim() ? null : { required: true };
}

function validSelections(control: AbstractControl): ValidationErrors | null {
  const { minSelections, maxSelections, options } = (control as OptionGroupForm).getRawValue();
  const min = minSelections ?? 0;
  const max = maxSelections ?? options.length;

  if (options.length === 0) return { noOptions: true };
  if (max > options.length) return { maxOverOptions: true };
  if (min > max) return { minOverMax: true };
  return null;
}

export function createOptionForm(option?: ItemOption): OptionForm {
  return new FormGroup({
    id: new FormControl(option?.id ?? null),
    name: new FormControl(option?.name ?? '', {
      nonNullable: true,
      validators: [notBlank, Validators.maxLength(100)],
    }),
    additionalPrice: new FormControl(option?.additionalPrice ?? null, Validators.min(0)),
    available: new FormControl(option?.available ?? true, { nonNullable: true }),
  });
}

export function createOptionGroupForm(
  group: Omit<OptionGroup, 'id' | 'maxSelections'> & { id?: number; maxSelections: number | null },
): OptionGroupForm {
  const allAllowed = group.options.length > 1 && group.maxSelections === group.options.length;

  return new FormGroup(
    {
      id: new FormControl(group.id ?? null),
      name: new FormControl(group.name, {
        nonNullable: true,
        validators: [notBlank, Validators.maxLength(100)],
      }),
      minSelections: new FormControl<number | null>(group.minSelections, [
        Validators.min(0),
        wholeNumber,
      ]),
      maxSelections: new FormControl<number | null>(allAllowed ? null : group.maxSelections, [
        Validators.min(1),
        wholeNumber,
      ]),
      options: new FormArray(group.options.map((option) => createOptionForm(option))),
    },
    { validators: validSelections },
  );
}

export function toOptionGroupRequests(groups: FormArray<OptionGroupForm>): OptionGroupRequest[] {
  return groups.getRawValue().map((group) => ({
    ...(group.id === null ? {} : { id: group.id }),
    name: group.name.trim(),
    minSelections: group.minSelections ?? 0,
    maxSelections: group.maxSelections ?? group.options.length,
    options: group.options.map((option) => ({
      ...(option.id === null ? {} : { id: option.id }),
      name: option.name.trim(),
      additionalPrice: option.additionalPrice ?? 0,
      available: option.available,
    })),
  }));
}
