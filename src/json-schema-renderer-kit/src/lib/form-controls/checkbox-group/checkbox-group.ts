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
  selector: 'jsr-checkbox-group',
  imports: [TranslatePipe],
  templateUrl: './checkbox-group.html',
  styleUrl: './checkbox-group.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckboxGroup extends AbstractCustomFormControl {
  static readonly controlSelector = 'checkbox-group';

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
  protected readonly selected = computed(() => {
    const value = this.controlValue();
    if (!Array.isArray(value)) {
      return [];
    }

    return value.filter((entry): entry is string => typeof entry === 'string');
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
    return this.selected().includes(choice);
  }

  protected onChange(choice: string, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    const controlId = this.uiElement().controlId;

    if (checked) {
      if (!this.isSelected(choice)) {
        this.formDataApi.addArrayValue(controlId, choice);
      }
    } else {
      const index = this.selected().indexOf(choice);
      if (index >= 0) {
        this.formDataApi.removeArrayValue(controlId, index);
      }
    }

    this.formDataApi.markAsTouched(controlId);
  }
}
