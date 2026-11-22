import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { JsonSchema, JsonSchemaType, TranslatePipe } from '@macrdona/json-schema-renderer-core';
import { readEnum, readTranslatable, TranslatableOptionSchema } from '../../shared';
import { AbstractKitSimpleFormControl, KitFormControlOption } from '../abstract';
import { TEXT_INPUT_TYPES, TextInputType } from './text-input-type';

const EmptyString = '';
const TypeOption = 'type';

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
