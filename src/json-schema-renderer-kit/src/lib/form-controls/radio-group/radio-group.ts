import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import {
  AbstractCustomFormControl,
  JsonSchema,
  JsonSchemaType,
} from '@macrdona/json-schema-renderer-core';
import { readOptionalString, readString, readStringArray } from '../../shared';

const DEFAULT_CHOICES: readonly string[] = ['Option 1', 'Option 2'];

@Component({
  selector: 'jsr-radio-group',
  imports: [ReactiveFormsModule],
  templateUrl: './radio-group.html',
  styleUrl: './radio-group.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RadioGroup extends AbstractCustomFormControl {
  static readonly controlSelector = 'radio-group';

  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    properties: {
      label: { type: JsonSchemaType.String },
      helpText: { type: JsonSchemaType.String },
      choices: { type: JsonSchemaType.Array, items: { type: JsonSchemaType.String } },
    },
  };

  protected readonly groupId = computed(() => this.uiElement().controlId);
  protected readonly helpId = computed(() => `${this.groupId()}-help`);
  protected readonly label = computed(() =>
    readString(this.uiElement().options, 'label', this.uiElement().controlId),
  );
  protected readonly helpText = computed(() =>
    readOptionalString(this.uiElement().options, 'helpText'),
  );
  protected readonly choices = computed(() =>
    readStringArray(this.uiElement().options, 'choices', DEFAULT_CHOICES),
  );
  protected readonly form = computed(() => this.formDataApi.getForm());
}
