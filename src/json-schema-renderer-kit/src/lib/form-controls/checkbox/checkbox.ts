import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractCustomFormControl,
  FormControlEventType,
  JsonSchema,
  JsonSchemaType,
  TranslatePipe,
} from '@macrdona/json-schema-renderer-core';
import { readOptionalString, readString } from '../../shared';

const ControlBlurred = true;
const ControlFocused = false;

@Component({
  selector: 'jsr-checkbox',
  imports: [TranslatePipe],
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
  protected readonly errorId = computed(() => `${this.inputId()}-error`);
  protected readonly label = computed(() =>
    readString(this.uiElement().options, 'label', this.uiElement().controlId),
  );
  protected readonly helpText = computed(() =>
    readOptionalString(this.uiElement().options, 'helpText'),
  );
  protected readonly isChecked = computed(() => this.controlValue() === true);
  private readonly isBlurred = signal(ControlBlurred);
  protected readonly isInvalid = computed(() => {
    this.controlSynced();
    return (
      this.isBlurred() &&
      this.formDataApi.isTouched(this.uiElement().controlId) &&
      this.controlErrors().length > 0
    );
  });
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

  protected onFocus(): void {
    this.isBlurred.set(ControlFocused);
  }

  protected onChange(event: Event): void {
    const controlId = this.uiElement().controlId;
    this.formDataApi.markAsDirty(controlId);
    this.formDataApi.updateValue(controlId, (event.target as HTMLInputElement).checked);
  }

  protected onBlur(): void {
    this.isBlurred.set(ControlBlurred);
    const controlId = this.uiElement().controlId;
    this.formDataApi.markAsUntouched(controlId);
    this.formDataApi.markAsTouched(controlId);
  }
}
