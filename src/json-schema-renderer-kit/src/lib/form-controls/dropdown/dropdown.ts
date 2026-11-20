import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { JsonSchema, JsonSchemaType, TranslatePipe } from '@macrdona/json-schema-renderer-core';
import {
  ChoiceOptionSchema,
  readChoiceArray,
  readTranslatable,
  TranslatableOptionSchema,
  type KitChoice,
} from '../../shared';
import { isRequiredProperty } from '../../validators/validator-utils';
import { AbstractKitSimpleFormControl, KitFormControlOption } from '../abstract';

const EmptyString = '';
const DefaultRequiredPlaceholder = 'Choose an option';
const DefaultNoSelectionLabel = 'No Selection';
const EMPTY_CHOICES: readonly KitChoice[] = [];
const MIN_CHOICES = 1;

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
          placeholder: TranslatableOptionSchema,
        },
      },
    ],
  };

  protected readonly isPropertyRequired = computed(() =>
    isRequiredProperty(this.schemaApi.getDataSchema(), this.controlId()),
  );
  protected readonly emptyOptionLabel = computed(() =>
    readTranslatable(
      this.uiElement().options,
      KitFormControlOption.Placeholder,
      this.isPropertyRequired() ? DefaultRequiredPlaceholder : DefaultNoSelectionLabel,
    ),
  );
  protected readonly choices = computed(() =>
    readChoiceArray(this.uiElement().options, KitFormControlOption.Choices, EMPTY_CHOICES),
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
