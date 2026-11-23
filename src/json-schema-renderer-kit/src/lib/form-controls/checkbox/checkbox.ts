import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { JsonSchema, JsonSchemaType, TranslatePipe } from '@macrdona/json-schema-renderer-core';
import { TranslatableOptionSchema } from '../../shared';
import { AbstractKitSimpleFormControl } from '../abstract';

/**
 * Form control that displays a single checkbox bound to a boolean property.
 *
 * Selector: `checkbox`
 * Compatible schema types: boolean
 *
 * Options:
 * - `label`: the translatable label of the control. Defaults to the control identifier.
 * - `helpText`: the translatable help text displayed below the control
 *
 * Properties:
 * - `controlSelector` (public, static): the selector used in the UI schema, `checkbox`
 * - `optionsSchema` (public): the schema used to validate the element options
 * - `compatibleSchemaTypes` (protected): the schema types the control's property can have: boolean
 * - `isChecked` (protected): a signal of whether the control value is true
 *
 * Methods:
 * - `onChange(event)` (protected): marks the control as dirty and sets its value to the checked state
 *
 * Inherited:
 * - every input, property, and method of {@link AbstractKitSimpleFormControl}
 */
@Component({
  selector: 'jsr-checkbox',
  imports: [TranslatePipe],
  templateUrl: './checkbox.html',
  styleUrl: './checkbox.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Checkbox extends AbstractKitSimpleFormControl {
  static readonly controlSelector = 'checkbox';

  protected override readonly compatibleSchemaTypes = [JsonSchemaType.Boolean];

  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    allOf: [
      {
        properties: {
          label: TranslatableOptionSchema,
          helpText: TranslatableOptionSchema,
        },
      },
    ],
  };

  protected readonly isChecked = computed(() => this.controlValue() === true);

  protected onChange(event: Event): void {
    const controlId = this.controlId();
    this.formDataApi.markAsDirty(controlId);
    this.formDataApi.updateValue(controlId, (event.target as HTMLInputElement).checked);
  }
}
