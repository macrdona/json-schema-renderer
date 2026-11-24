import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { JsonSchema, JsonSchemaType, TranslatePipe } from '@macrdona/json-schema-renderer-core';
import { readEnum, readTranslatable, TranslatableOptionSchema } from '../../shared';
import { AbstractKitSimpleFormControl, KitFormControlOption } from '../abstract';
import { TEXT_INPUT_TYPES, TextInputType } from './text-input-type';

const EmptyString = '';
const TypeOption = 'type';

/**
 * Form control that displays a text input bound to a string, number, or integer property. Clearing the input clears the value,
 * and number inputs only update the value when the input holds a valid number.
 *
 * Selector: `text-input`
 * Compatible schema types: string, number, integer
 *
 * Options:
 * - `label`: the translatable label of the control. Defaults to the control identifier.
 * - `helpText`: the translatable help text displayed below the control
 * - `placeholder`: the translatable placeholder of the input
 * - `type`: one of text, number, email, tel, or url. Defaults to text.
 *
 * Properties:
 * - `controlSelector` (public, static): the selector used in the UI schema, `text-input`
 * - `optionsSchema` (public): the schema used to validate the element options
 * - `compatibleSchemaTypes` (protected): the schema types the control's property can have: string, number, integer
 * - `placeholder` (protected): a signal of the `placeholder` option
 * - `inputType` (protected): a signal of the `type` option
 * - `isNumberInput` (protected): a signal of whether the input type is number
 * - `displayValue` (protected): a signal of the control value as a string
 *
 * Methods:
 * - `onInput(event)` (protected): marks the control as dirty and sets or clears its value
 *
 * Inherited:
 * - every input, property, and method of {@link AbstractKitSimpleFormControl}
 */
@Component({
  selector: 'jsr-text-input',
  imports: [TranslatePipe],
  templateUrl: './text-input.html',
  styleUrl: './text-input.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TextInput extends AbstractKitSimpleFormControl {
  static readonly controlSelector = 'text-input';

  protected override readonly compatibleSchemaTypes = [
    JsonSchemaType.String,
    JsonSchemaType.Number,
    JsonSchemaType.Integer,
  ];

  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    properties: {
      type: { type: JsonSchemaType.String },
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
    readTranslatable(this.uiElement().options, KitFormControlOption.Placeholder, EmptyString),
  );
  protected readonly inputType = computed(() =>
    readEnum(this.uiElement().options, TypeOption, TEXT_INPUT_TYPES, TextInputType.Text),
  );
  protected readonly isNumberInput = computed(() => this.inputType() === TextInputType.Number);
  protected readonly displayValue = computed(() => {
    const value = this.controlValue();
    return value === null || value === undefined ? EmptyString : String(value);
  });

  protected onInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const controlId = this.controlId();
    if (input.value.length === 0) {
      this.formDataApi.markAsDirty(controlId);
      this.formDataApi.clearValue(controlId);
      return;
    }

    if (this.isNumberInput()) {
      if (!Number.isFinite(input.valueAsNumber)) {
        return;
      }

      this.formDataApi.markAsDirty(controlId);
      this.formDataApi.updateValue(controlId, input.valueAsNumber);
      return;
    }

    this.formDataApi.markAsDirty(controlId);
    this.formDataApi.updateValue(controlId, input.value);
  }
}
