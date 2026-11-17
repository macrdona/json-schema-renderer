import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  AbstractCustomFormControl,
  JsonSchema,
  JsonSchemaType,
  TranslatePipe,
} from '@macrdona/json-schema-renderer-core';
import { readOptionalString, readString, readStringArray } from '../../shared';

const DEFAULT_CHOICES: readonly string[] = ['Option 1', 'Option 2'];

@Component({
  selector: 'jsr-dropdown',
  imports: [ReactiveFormsModule, TranslatePipe],
  templateUrl: './dropdown.html',
  styleUrl: './dropdown.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dropdown extends AbstractCustomFormControl {
  static readonly controlSelector = 'dropdown';

  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    properties: {
      label: { type: JsonSchemaType.String },
      helpText: { type: JsonSchemaType.String },
      placeholder: { type: JsonSchemaType.String },
      choices: { type: JsonSchemaType.Array, items: { type: JsonSchemaType.String } },
    },
  };

  protected readonly selectId = computed(() => this.uiElement().controlId);
  protected readonly helpId = computed(() => `${this.selectId()}-help`);
  protected readonly errorId = computed(() => `${this.selectId()}-error`);
  protected readonly label = computed(() =>
    readString(this.uiElement().options, 'label', this.uiElement().controlId),
  );
  protected readonly helpText = computed(() =>
    readOptionalString(this.uiElement().options, 'helpText'),
  );
  protected readonly placeholder = computed(() =>
    readString(this.uiElement().options, 'placeholder', 'Choose an option'),
  );
  protected readonly choices = computed(() =>
    readStringArray(this.uiElement().options, 'choices', DEFAULT_CHOICES),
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
