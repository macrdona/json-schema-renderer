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
const DefaultNoSelectionLabel = 'No Selection';
const EMPTY_CHOICES: readonly KitChoice[] = [];
const MIN_CHOICES = 1;

/**
 * Form control that displays a select element bound to a string property. Selecting the empty option clears the value.
 *
 * Selector: `dropdown`
 * Compatible schema types: string
 *
 * Options:
 * - `choices` (required): the choices of the dropdown, each with a `value` and a translatable `label`, with at least one choice
 * - `label`: the translatable label of the control. Defaults to the control identifier.
 * - `helpText`: the translatable help text displayed below the control
 * - `placeholder`: the translatable label of the empty option. Defaults to "No Selection".
 *
 * Properties:
 * - `controlSelector` (public, static): the selector used in the UI schema, `dropdown`
 * - `optionsSchema` (public): the schema used to validate the element options
 * - `compatibleSchemaTypes` (protected): the schema types the control's property can have: string
 * - `isPropertyRequired` (protected): a signal of whether the property is required by the data schema
 * - `emptyOptionLabel` (protected): a signal of the `placeholder` option, used as the label of the empty option
 * - `choices` (protected): a signal of the `choices` option
 * - `selectedValue` (protected): a signal of the selected value, or an empty string when nothing is selected
 *
 * Methods:
 * - `onChange(event)` (protected): marks the control as dirty and sets or clears its value
 *
 * Inherited:
 * - every input, property, and method of {@link AbstractKitSimpleFormControl}
 */
@Component({
  selector: 'jsr-dropdown',
  imports: [TranslatePipe],
  templateUrl: './dropdown.html',
  styleUrl: './dropdown.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dropdown extends AbstractKitSimpleFormControl {
  static readonly controlSelector = 'dropdown';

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
      DefaultNoSelectionLabel,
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
