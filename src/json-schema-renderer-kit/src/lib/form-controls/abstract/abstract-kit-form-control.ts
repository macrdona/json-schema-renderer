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

/**
 * Base class for the kit form controls. It extends the core custom form control with the shared kit behavior: the `label` and
 * `helpText` options, the identifiers used by `aria-describedby`, the disabled state, and marking the control as touched on form submit.
 *
 * Subclasses declare the schema types they support in `compatibleSchemaTypes`. The property schema of the control is checked against
 * them every time the UI element changes, and a {@link JsonSchemaRendererKitError} is thrown when it is not compatible.
 *
 * Properties:
 * - `compatibleSchemaTypes` (protected): the schema types the control's property can have. Defaults to an empty array (no check).
 * - `controlId` (protected): a signal of the control identifier of the UI element
 * - `helpId` (protected): a signal of the identifier of the help text element
 * - `errorId` (protected): a signal of the identifier of the error message element
 * - `label` (protected): a signal of the `label` option, defaulting to the control identifier
 * - `helpText` (protected): a signal of the `helpText` option, or undefined when not provided
 * - `isControlDisabled` (protected): a signal of whether the control is disabled
 *
 * Methods:
 * - `validateSchemaTypeCompatibility(controlId)` (protected): checks the property schema against `compatibleSchemaTypes`
 * - `onFormSubmit()` (protected): marks the control as touched when the form is submitted
 * - `markControlTouched(controlId, onlySelf?)` (protected): marks a control as touched
 * - `markControlUntouched(controlId, onlySelf?)` (protected): marks a control as untouched
 * - `buildDescribedBy(isInvalid)` (protected): builds the value of the `aria-describedby` attribute
 *
 * Inherited:
 * - every input, property, and method of {@link AbstractCustomFormControl}
 */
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

  /**
   * Checks that the property schema of the control is one of the `compatibleSchemaTypes`. No check is made when no compatible types
   * are declared. Subclasses can override this method to add further checks (e.g. on array items).
   *
   * @param controlId - the identifier of the control
   * @throws {JsonSchemaRendererKitError} when the property schema type is not one of the compatible schema types
   * @throws {InvalidPropertyIdError} when the control identifier does not match a property in the data schema
   */
  protected validateSchemaTypeCompatibility(controlId: string): void {
    assertCompatibleSchemaType(
      this.schemaApi.getPropertySchema(controlId),
      controlId,
      this.compatibleSchemaTypes,
    );
  }

  /**
   * Handles a form submit event by marking the control as touched, so its validation errors are displayed.
   * Subclasses can override this method to mark nested controls as touched as well.
   *
   * @throws {MissingControlError} when the control identifier does not refer to a form control or form array
   */
  protected onFormSubmit(): void {
    this.markControlTouched(this.controlId());
  }

  /**
   * Marks a control as touched.
   *
   * @param controlId - the identifier of the control
   * @param onlySelf - when true, only this control is marked and its ancestors are left unchanged
   * @see markControlUntouched
   * @throws {MissingControlError} when the control identifier does not refer to a form control or form array
   */
  protected markControlTouched(controlId: string, onlySelf = false): void {
    if (onlySelf) {
      this.formDataApi.markAsTouched(controlId, true);
      return;
    }

    this.formDataApi.markAsTouched(controlId);
  }

  /**
   * Marks a control as untouched.
   *
   * @param controlId - the identifier of the control
   * @param onlySelf - when true, only this control is marked and its ancestors are left unchanged
   * @see markControlTouched
   * @throws {MissingControlError} when the control identifier does not refer to a form control or form array
   */
  protected markControlUntouched(controlId: string, onlySelf = false): void {
    if (onlySelf) {
      this.formDataApi.markAsUntouched(controlId, true);
      return;
    }

    this.formDataApi.markAsUntouched(controlId);
  }

  /**
   * Builds the value of the `aria-describedby` attribute from the help text and error message identifiers.
   *
   * @param isInvalid - whether the control is displaying validation errors
   * @returns the space separated identifiers, or null when there is no help text and the control is valid
   */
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
