import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  AbstractCustomFormControl,
  JsonSchema,
  JsonSchemaType,
} from '@macrdona/json-schema-renderer-core';
import { readOptionalString, readString } from '../../shared';

@Component({
  selector: 'jsr-text-input',
  imports: [ReactiveFormsModule],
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
    readString(this.uiElement().options, 'placeholder', ''),
  );
  protected readonly control = computed(
    () => this.formDataApi.getForm().get(this.uiElement().controlId) as FormControl,
  );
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
}
