import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import {
  JsonSchema,
  JsonSchemaType,
  TranslatePipe,
  TranslatableType,
} from '@macrdona/json-schema-renderer-core';
import {
  ChoiceOptionSchema,
  readChoiceArray,
  TranslatableOptionSchema,
  type KitChoice,
} from '../../shared';
import { AbstractKitSimpleFormControl, KitFormControlOption } from '../abstract';

const DefaultChoiceValue = {
  Option1: 'Option 1',
  Option2: 'Option 2',
} as const;
const DEFAULT_CHOICES: readonly KitChoice[] = [
  {
    value: DefaultChoiceValue.Option1,
    label: { type: TranslatableType.TranslationKey, translation: DefaultChoiceValue.Option1 },
  },
  {
    value: DefaultChoiceValue.Option2,
    label: { type: TranslatableType.TranslationKey, translation: DefaultChoiceValue.Option2 },
  },
];

@Component({
  selector: 'jsr-checkbox-group',
  imports: [TranslatePipe],
  templateUrl: './checkbox-group.html',
  styleUrl: './checkbox-group.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckboxGroup extends AbstractKitSimpleFormControl {
  static readonly controlSelector = 'checkbox-group';

  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    properties: {
      choices: {
        type: JsonSchemaType.Array,
        items: ChoiceOptionSchema,
      },
    },
    allOf: [
      {
        properties: {
          label: TranslatableOptionSchema,
          helpText: TranslatableOptionSchema,
        },
      },
    ],
  };

  protected readonly choices = computed(() =>
    readChoiceArray(this.uiElement().options, KitFormControlOption.Choices, DEFAULT_CHOICES),
  );
  protected readonly selected = computed(() => {
    const value = this.controlValue();
    if (!Array.isArray(value)) {
      return [];
    }

    return value.filter((entry): entry is string => typeof entry === 'string');
  });

  protected isSelected(choice: string): boolean {
    return this.selected().includes(choice);
  }

  protected onChange(choice: string, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    const controlId = this.controlId();
    this.formDataApi.markAsDirty(controlId);

    if (checked) {
      if (!this.isSelected(choice)) {
        this.formDataApi.addArrayValue(controlId, choice);
      }
      return;
    }

    const index = this.arrayValues().indexOf(choice);
    if (index >= 0) {
      this.formDataApi.removeArrayValue(controlId, index);
    }
  }

  private arrayValues(): unknown[] {
    const value = this.controlValue();
    return Array.isArray(value) ? value : [];
  }
}
