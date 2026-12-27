import { Component, input } from '@angular/core';
import { FormArray, ReactiveFormsModule } from '@angular/forms';

import {
  OptionGroupForm,
  createOptionForm,
  createOptionGroupForm,
} from './option-groups-form';

@Component({
  selector: 'app-option-groups-editor',
  imports: [ReactiveFormsModule],
  templateUrl: './option-groups-editor.component.html',
  styleUrl: './option-groups-editor.component.css',
})
export class OptionGroupsEditorComponent {
  readonly groups = input.required<FormArray<OptionGroupForm>>();

  addVariant(): void {
    this.addGroup(1, 1, 2);
  }

  addExtras(): void {
    this.addGroup(0, null, 1);
  }

  removeGroup(index: number): void {
    this.groups().removeAt(index);
    this.groups().markAsDirty();
  }

  addOption(group: OptionGroupForm): void {
    group.controls.options.push(createOptionForm());
    group.markAsDirty();
  }

  removeOption(group: OptionGroupForm, index: number): void {
    group.controls.options.removeAt(index);
    group.markAsDirty();
  }

  describeSelection(group: OptionGroupForm): string {
    const { minSelections, maxSelections, options } = group.getRawValue();
    const min = minSelections ?? 0;
    const max = maxSelections ?? options.length;

    if (min === 0) {
      return max === 1 ? 'Opcional: puede elegir una.' : `Opcional: puede elegir hasta ${max}.`;
    }
    if (min === max) {
      return min === 1 ? 'Obligatorio: elige una.' : `Obligatorio: elige ${min}.`;
    }
    return `Obligatorio: elige entre ${min} y ${max}.`;
  }

  private addGroup(min: number, max: number | null, optionCount: number): void {
    const group = createOptionGroupForm({
      name: '',
      minSelections: min,
      maxSelections: max,
      options: [],
    });

    for (let i = 0; i < optionCount; i++) {
      group.controls.options.push(createOptionForm());
    }

    this.groups().push(group);
    this.groups().markAsDirty();
  }
}
