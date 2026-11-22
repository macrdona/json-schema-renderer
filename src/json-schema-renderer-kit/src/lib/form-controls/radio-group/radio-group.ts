import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { JsonSchema, JsonSchemaType, TranslatePipe } from '@macrdona/json-schema-renderer-core';
import {
  ChoiceOptionSchema,
  readChoiceArray,
  TranslatableOptionSchema,
  type KitChoice,
} from '../../shared';
import { AbstractKitSimpleFormControl, KitFormControlOption } from '../abstract';

const EMPTY_CHOICES: readonly KitChoice[] = [];
const MIN_CHOICES = 1;

@Component({
  selector: 'jsr-radio-group',
  imports: [TranslatePipe],
  templateUrl: './radio-group.html',
  styleUrl: './radio-group.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RadioGroup extends AbstractKitSimpleFormControl {
  static readonly controlSelector = 'radio-group';

  protected override readonly compatibleSchemaTypes = [JsonSchemaType.String];

  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    required: [KitFormControlOption.Choices],
    properties: {
      choices: {
        type: JsonSchemaType.Array,
        minItems: MIN_CHOICES,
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
    readChoiceArray(this.uiElement().options, KitFormControlOption.Choices, EMPTY_CHOICES),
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
