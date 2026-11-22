import { computed, Directive, effect } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractCustomFormControl,
  FormControlEventType,
  JsonSchemaType,
} from '@macrdona/json-schema-renderer-core';
import { JsonSchemaRendererKitError } from '../../errors';
import { readOptionalTranslatable, readTranslatable } from '../../shared';
import { primaryType } from '../../validators/validator-utils';
import { KitFormControlOption } from './kit-form-control-options';

const IncompatibleSchemaTypeMessage = (
  controlId: string,
  type: string | null,
  compatibleTypes: readonly JsonSchemaType[],
): string =>
  `Control "${controlId}" has schema type "${type ?? 'unknown'}" which is incompatible with [${compatibleTypes.join(', ')}].`;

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
    const compatibleTypes = this.compatibleSchemaTypes;
    if (compatibleTypes.length === 0) {
      return;
    }

    const schema = this.schemaApi.getPropertySchema(controlId);
    const type = primaryType(schema);
    if (type === null || !compatibleTypes.includes(type)) {
      throw new JsonSchemaRendererKitError(
        IncompatibleSchemaTypeMessage(controlId, type, compatibleTypes),
      );
    }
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
