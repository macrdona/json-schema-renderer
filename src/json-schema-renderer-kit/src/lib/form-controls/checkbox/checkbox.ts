import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import {
  AbstractCustomFormControl,
  JsonSchema,
  JsonSchemaType,
} from '@macrdona/json-schema-renderer-core';
import { readOptionalString, readString } from '../../shared';

@Component({
  selector: 'jsr-checkbox',
  templateUrl: './checkbox.html',
  styleUrl: './checkbox.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Checkbox extends AbstractCustomFormControl {
  static readonly controlSelector = 'checkbox';

  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    properties: {
      label: { type: JsonSchemaType.String },
      helpText: { type: JsonSchemaType.String },
    },
  };

  protected readonly inputId = computed(() => this.uiElement().controlId);
  protected readonly helpId = computed(() => `${this.inputId()}-help`);
  protected readonly label = computed(() =>
    readString(this.uiElement().options, 'label', this.uiElement().controlId),
  );
  protected readonly helpText = computed(() =>
    readOptionalString(this.uiElement().options, 'helpText'),
  );
}
