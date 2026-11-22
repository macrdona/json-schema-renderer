import { computed, Directive, effect } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractCustomFormControl,
  FormControlEventType,
  JsonSchemaType,
} from '@macrdona/json-schema-renderer-core';
import {
  assertCompatibleSchemaType,
  readOptionalTranslatable,
  readTranslatable,
} from '../../shared';
import { KitFormControlOption } from './kit-form-control-options';

@Directive()
export abstract class AbstractKitFormControl extends AbstractCustomFormControl {
  protected readonly compatibleSchemaTypes: readonly JsonSchemaType[] = [];
  protected readonly controlId = computed(() => this.uiElement().controlId);
  protected readonly helpId = computed(() => `${this.controlId()}-help`);
  protected readonly errorId = computed(() => `${this.controlId()}-error`);
  protected readonly label = computed(() =>
    readTranslatable(this.uiElement().options, KitFormControlOption.Label, this.controlId()),
  );
  protected readonly helpText = computed(() =>
    readOptionalTranslatable(this.uiElement().options, KitFormControlOption.HelpText),
  );
  protected readonly isControlDisabled = computed(() => {
    this.controlSynced();
    return this.formDataApi.isDisabled(this.controlId());
  });

  constructor() {
    super();

    effect(() => {
      this.validateSchemaTypeCompatibility(this.uiElement().controlId);
    });

    this.controlEvents$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((event) => {
      if (event.type !== FormControlEventType.FormSubmit) {
        return;
      }

      this.onFormSubmit();
    });
  }

  protected validateSchemaTypeCompatibility(controlId: string): void {
    assertCompatibleSchemaType(
      this.schemaApi.getPropertySchema(controlId),
      controlId,
      this.compatibleSchemaTypes,
    );
  }

  protected onFormSubmit(): void {
    this.markControlTouched(this.controlId());
  }

  protected markControlTouched(controlId: string, onlySelf = false): void {
    if (onlySelf) {
      this.formDataApi.markAsTouched(controlId, true);
      return;
    }

    this.formDataApi.markAsTouched(controlId);
  }

  protected markControlUntouched(controlId: string, onlySelf = false): void {
    if (onlySelf) {
      this.formDataApi.markAsUntouched(controlId, true);
      return;
    }

    this.formDataApi.markAsUntouched(controlId);
  }

  protected buildDescribedBy(isInvalid: boolean): string | null {
    const ids: string[] = [];
    if (this.helpText()) {
      ids.push(this.helpId());
    }
    if (isInvalid) {
      ids.push(this.errorId());
    }
    return ids.length > 0 ? ids.join(' ') : null;
  }
}
