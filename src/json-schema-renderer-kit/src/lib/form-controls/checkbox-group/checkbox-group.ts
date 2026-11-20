import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractCustomFormControl,
  CustomValidationError,
  FormControlEventType,
  JsonSchema,
  JsonSchemaType,
  TranslatePipe,
} from '@macrdona/json-schema-renderer-core';
import { readOptionalString, readString, readStringArray } from '../../shared';

const DEFAULT_CHOICES: readonly string[] = ['Option 1', 'Option 2'];
const CheckboxBlurred = true;
const CheckboxFocused = false;

@Component({
  selector: 'jsr-checkbox-group',
  imports: [TranslatePipe],
  templateUrl: './checkbox-group.html',
  styleUrl: './checkbox-group.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckboxGroup extends AbstractCustomFormControl {
  static readonly controlSelector = 'checkbox-group';

  private readonly checkboxBlurred = signal<boolean[]>([]);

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
  private readonly areAllCheckboxesBlurred = computed(() =>
    this.blurredStates().every((blurred) => blurred),
  );
  protected readonly groupErrors = computed(() => {
    this.controlSynced();
    return this.resolveGroupErrors();
  });
  protected readonly isGroupInvalid = computed(() => this.groupErrors().length > 0);
  protected readonly describedBy = computed(() => {
    const ids: string[] = [];
    if (this.helpText()) {
      ids.push(this.helpId());
    }
    if (this.isGroupInvalid()) {
      ids.push(this.errorId());
    }
    return ids.length > 0 ? ids.join(' ') : null;
  });

  constructor() {
    super();
    this.controlEvents$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((event) => {
      if (event.type !== FormControlEventType.FormSubmit) {
        return;
      }

      const controlId = this.uiElement().controlId;
      this.formDataApi.markAsUntouched(controlId);
      this.formDataApi.markAsTouched(controlId);
    });
  }

  protected isSelected(choice: string): boolean {
    return this.selected().includes(choice);
  }

  private arrayValues(): unknown[] {
    const value = this.controlValue();
    return Array.isArray(value) ? value : [];
  }

  protected onChange(choice: string, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    const controlId = this.uiElement().controlId;
    this.formDataApi.markAsDirty(controlId);

    if (checked) {
      if (!this.isSelected(choice)) {
        this.formDataApi.addArrayValue(controlId, choice);
      }
    } else {
      const index = this.arrayValues().indexOf(choice);
      if (index >= 0) {
        this.formDataApi.removeArrayValue(controlId, index);
      }
    }
  }

  protected onFocus(index: number): void {
    this.setCheckboxBlurred(index, CheckboxFocused);
  }

  protected onBlur(index: number): void {
    this.setCheckboxBlurred(index, CheckboxBlurred);
    if (!this.areAllCheckboxesBlurred()) {
      return;
    }

    const controlId = this.uiElement().controlId;
    this.formDataApi.markAsUntouched(controlId);
    this.formDataApi.markAsTouched(controlId);
  }

  private resolveGroupErrors(): CustomValidationError[] {
    if (!this.areAllCheckboxesBlurred()) {
      return [];
    }

    const controlId = this.uiElement().controlId;
    if (!this.formDataApi.isTouched(controlId)) {
      return [];
    }

    return this.controlErrors();
  }

  private blurredStates(): boolean[] {
    const count = this.choices().length;
    const current = this.checkboxBlurred();
    return Array.from({ length: count }, (_, index) => current[index] ?? CheckboxBlurred);
  }

  private setCheckboxBlurred(index: number, blurred: boolean): void {
    this.checkboxBlurred.set(
      this.blurredStates().map((entry, entryIndex) => (entryIndex === index ? blurred : entry)),
    );
  }
}
