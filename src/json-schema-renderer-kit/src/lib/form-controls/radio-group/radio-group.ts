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

/**
 * Form control that displays a group of radio buttons bound to a string property.
 *
 * Selector: `radio-group`
 * Compatible schema types: string
 *
 * Options:
 * - `choices` (required): the choices of the group, each with a `value` and a translatable `label`, with at least one choice
 * - `label`: the translatable label of the control. Defaults to the control identifier.
 * - `helpText`: the translatable help text displayed below the control
 *
 * Properties:
 * - `controlSelector` (public, static): the selector used in the UI schema, `radio-group`
 * - `optionsSchema` (public): the schema used to validate the element options
 * - `compatibleSchemaTypes` (protected): the schema types the control's property can have: string
 * - `radioName` (protected): the unique name shared by the radio buttons of the group
 * - `choices` (protected): a signal of the `choices` option
 *
 * Methods:
 * - `isSelected(choice)` (protected): checks whether a choice value is selected
 * - `onChange(choice)` (protected): marks the control as dirty and sets its value to the choice value
 *
 * Inherited:
 * - every input, property, and method of {@link AbstractKitSimpleFormControl}
 */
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
