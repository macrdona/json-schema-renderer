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
  readTranslatable,
  TranslatableOptionSchema,
  type KitChoice,
} from '../../shared';
import { AbstractKitSimpleFormControl, KitFormControlOption } from '../abstract';

const EmptyString = '';
const DefaultPlaceholder = 'Choose an option';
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
  selector: 'jsr-dropdown',
  imports: [TranslatePipe],
  templateUrl: './dropdown.html',
  styleUrl: './dropdown.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dropdown extends AbstractKitSimpleFormControl {
  static readonly controlSelector = 'dropdown';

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
          placeholder: TranslatableOptionSchema,
        },
      },
    ],
  };

  protected readonly placeholder = computed(() =>
    readTranslatable(
      this.uiElement().options,
      KitFormControlOption.Placeholder,
      DefaultPlaceholder,
    ),
  );
  protected readonly choices = computed(() =>
    readChoiceArray(this.uiElement().options, KitFormControlOption.Choices, DEFAULT_CHOICES),
  );
  protected readonly selectedValue = computed(() => {
    const value = this.controlValue();
    return typeof value === 'string' ? value : EmptyString;
  });

  protected onChange(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    const controlId = this.controlId();
    this.formDataApi.markAsDirty(controlId);
    if (value.length === 0) {
      this.formDataApi.clearValue(controlId);
      return;
    }

    this.formDataApi.updateValue(controlId, value);
  }
}
