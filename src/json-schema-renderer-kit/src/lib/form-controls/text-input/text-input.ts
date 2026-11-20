import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import {
  AbstractCustomFormControl,
  JsonSchema,
  JsonSchemaType,
  TranslatePipe,
} from '@macrdona/json-schema-renderer-core';
import { readEnum, readOptionalString, readString } from '../../shared';
import { TEXT_INPUT_TYPES, TextInputType } from './text-input-type';

const EmptyString = '';

@Component({
  selector: 'jsr-text-input',
  imports: [TranslatePipe],
  templateUrl: './text-input.html',
  styleUrl: './text-input.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TextInput extends AbstractCustomFormControl {
  static readonly controlSelector = 'text-input';

  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    properties: {
      label: { type: JsonSchemaType.String },
      helpText: { type: JsonSchemaType.String },
      placeholder: { type: JsonSchemaType.String },
      type: { type: JsonSchemaType.String },
    },
  };

  protected readonly inputId = computed(() => this.uiElement().controlId);
  protected readonly helpId = computed(() => `${this.inputId()}-help`);
  protected readonly errorId = computed(() => `${this.inputId()}-error`);
  protected readonly label = computed(() =>
    readString(this.uiElement().options, 'label', this.uiElement().controlId),
  );
  protected readonly helpText = computed(() =>
    readOptionalString(this.uiElement().options, 'helpText'),
  );
  protected readonly placeholder = computed(() =>
    readString(this.uiElement().options, 'placeholder', EmptyString),
  );
  protected readonly inputType = computed(() =>
    readEnum(this.uiElement().options, 'type', TEXT_INPUT_TYPES, TextInputType.Text),
  );
  protected readonly isNumberInput = computed(() => this.inputType() === TextInputType.Number);
  protected readonly isControlDisabled = computed(() => {
    this.controlSynced();
    return this.formDataApi.isDisabled(this.uiElement().controlId);
  });
  protected readonly displayValue = computed(() => {
    const value = this.controlValue();
    return value === null || value === undefined ? EmptyString : String(value);
  });
  protected readonly describedBy = computed(() => {
    const ids: string[] = [];
    if (this.helpText()) {
      ids.push(this.helpId());
    }
    if (this.isInvalid()) {
      ids.push(this.errorId());
    }
    return ids.length > 0 ? ids.join(' ') : null;
  });

  protected onInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const controlId = this.uiElement().controlId;
    if (input.value.length === 0) {
      this.formDataApi.clearValue(controlId);
      return;
    }

    if (this.isNumberInput()) {
      if (!Number.isFinite(input.valueAsNumber)) {
        return;
      }

      this.formDataApi.updateValue(controlId, input.valueAsNumber);
      return;
    }

    this.formDataApi.updateValue(controlId, input.value);
  }

  protected onBlur(): void {
    const controlId = this.uiElement().controlId;
    this.formDataApi.markAsUntouched(controlId);
    this.formDataApi.markAsTouched(controlId);
  }
}
