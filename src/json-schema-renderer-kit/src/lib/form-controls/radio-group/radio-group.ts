import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import {
  AbstractCustomFormControl,
  JsonSchema,
  JsonSchemaType,
  TranslatePipe,
} from '@macrdona/json-schema-renderer-core';
import { readOptionalString, readString, readStringArray } from '../../shared';

const DEFAULT_CHOICES: readonly string[] = ['Option 1', 'Option 2'];

@Component({
  selector: 'jsr-radio-group',
  imports: [TranslatePipe],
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
  protected readonly radioName = crypto.randomUUID();
  protected readonly helpId = computed(() => `${this.groupId()}-help`);
  protected readonly errorId = computed(() => `${this.groupId()}-error`);
  protected readonly label = computed(() =>
    readString(this.uiElement().options, 'label', this.uiElement().controlId),
  );
  protected readonly helpText = computed(() =>
    readOptionalString(this.uiElement().options, 'helpText'),
  );
  protected readonly choices = computed(() =>
    readStringArray(this.uiElement().options, 'choices', DEFAULT_CHOICES),
  );
  protected readonly isControlDisabled = computed(() => {
    this.controlSynced();
    return this.formDataApi.isDisabled(this.uiElement().controlId);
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

  protected isSelected(choice: string): boolean {
    return this.controlValue() === choice;
  }

  protected onChange(choice: string): void {
    this.formDataApi.updateValue(this.uiElement().controlId, choice);
  }

  protected onBlur(): void {
    const controlId = this.uiElement().controlId;
    this.formDataApi.markAsUntouched(controlId);
    this.formDataApi.markAsTouched(controlId);
  }
}
