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
  selector: 'jsr-radio-group',
  imports: [TranslatePipe],
  templateUrl: './radio-group.html',
  styleUrl: './radio-group.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RadioGroup extends AbstractKitSimpleFormControl {
  static readonly controlSelector = 'radio-group';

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

  protected readonly radioName = crypto.randomUUID();
  protected readonly choices = computed(() =>
    readChoiceArray(this.uiElement().options, KitFormControlOption.Choices, DEFAULT_CHOICES),
  );

  protected isSelected(choice: string): boolean {
    return this.controlValue() === choice;
  }

  protected onChange(choice: string): void {
    const controlId = this.controlId();
    this.formDataApi.markAsDirty(controlId);
    this.formDataApi.updateValue(controlId, choice);
  }
}
