import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { JsonSchema, JsonSchemaType, TranslatePipe } from '@macrdona/json-schema-renderer-core';
import { TranslatableOptionSchema } from '../../shared';
import { AbstractKitSimpleFormControl } from '../abstract';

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
