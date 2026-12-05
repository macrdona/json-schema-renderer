import { ChangeDetectionStrategy, Component } from '@angular/core';
import { JsonSchema, JsonSchemaType, TranslatePipe } from '@macrdona/json-schema-renderer-core';
import {
  AbstractKitChoiceFormControl,
  CHOICE_SOURCES,
  KitFormControlOption,
  TranslatableOptionSchema,
} from '@macrdona/json-schema-renderer-kit';

/**
 * Form control that displays a group of radio buttons bound to a string property.
 *
 * Selector: `radio-group`
 * Compatible schema types: string
 *
 * Options:
 * - `label`: the translatable label of the control. Defaults to the control identifier.
 * - `helpText`: the translatable help text displayed below the control
 * - `choicesSource`: `async` (the default) loads choices from a registered async data source on {@link DataSourceApi}; `enum` pairs
 *   the property schema `enum` values with `enumNames` labels.
 *
 * Properties:
 * - `controlSelector` (public, static): the selector used in the UI schema, `radio-group`
 * - `optionsSchema` (public): the schema used to validate the element options
 * - `compatibleSchemaTypes` (protected): the schema types the control's property can have: string
 * - `radioName` (protected): the unique name shared by the radio buttons of the group
 * - `choices` (protected): a signal of the resolved choices
 *
 * Methods:
 * - `isSelected(choice)` (protected): checks whether a choice value is selected
 * - `onChange(choice)` (protected): marks the control as dirty and sets its value to the choice value
 *
 * Inherited:
 * - every input, property, and method of {@link AbstractKitChoiceFormControl}
 */
@Component({
  selector: 'jsr-radio-group',
  imports: [TranslatePipe],
  templateUrl: './radio-group.html',
  styleUrl: './radio-group.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[hidden]': 'isHidden()',
  },
})
export class RadioGroup extends AbstractKitChoiceFormControl {
  static readonly controlSelector = 'radio-group';

  protected override readonly compatibleSchemaTypes = [JsonSchemaType.String];

  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    properties: {
      [KitFormControlOption.Label]: TranslatableOptionSchema,
      [KitFormControlOption.HelpText]: TranslatableOptionSchema,
      [KitFormControlOption.ChoicesSource]: {
        type: JsonSchemaType.String,
        enum: [...CHOICE_SOURCES],
      },
    },
  };

  protected readonly radioName = crypto.randomUUID();

  protected isSelected(choice: string): boolean {
    return this.controlValue() === choice;
  }

  protected onChange(choice: string): void {
    const controlId = this.controlId();
    this.formDataApi.markAsDirty(controlId);
    this.formDataApi.updateValue(controlId, choice);
  }
}
