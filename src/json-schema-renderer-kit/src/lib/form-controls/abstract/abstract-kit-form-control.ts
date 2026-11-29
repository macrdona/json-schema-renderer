import { computed, Directive, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractCustomFormControl,
  ElementChangeApi,
  ElementChangeEvent,
  FormControlEventType,
  JsonSchemaType,
} from '@macrdona/json-schema-renderer-core';
import { filter } from 'rxjs';
import { ElementChange } from '../../constants';
import { ElementChangeStateEntry } from '../../domain/models';
import { ElementChangeStateService } from '../../domain/services';
import {
  assertCompatibleSchemaType,
  readOptionalTranslatable,
  readTranslatable,
} from '../../shared';
import { KitFormControlOption } from './kit-form-control-options';

const HiddenControlSubmitWarning = (controlId: string): string =>
  `Control "${controlId}" is hidden on form submit.`;

/**
 * Base class for the kit form controls. It extends the core custom form control with the shared kit behavior: the `label` and
 * `helpText` options, the identifiers used by `aria-describedby`, the disabled state, marking the control as touched on form submit,
 * and tracking element change events.
 *
 * A hidden change hides the control without destroying it and disables it through the form API so the value is kept out of submit
 * and validation. A disabled change disables the control without hiding it. Prefer hidden and disabled element changes over
 * disableControl and enableControl actions so the state is recorded and the control is disabled and enabled as expected. The
 * control is only enabled again when no hidden or disabled entries remain.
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
 * - `isHidden` (protected): a signal of whether the control has an active hidden element change
 * - `isDisabled` (protected): a signal of whether the control is disabled by a disabled or hidden element change, or by the form API
 *
 * Methods:
 * - `validateSchemaTypeCompatibility(controlId)` (protected): checks the property schema against `compatibleSchemaTypes`
 * - `onFormSubmit()` (protected): marks the control as touched when the form is submitted, and logs a warning when it is hidden
 * - `markControlTouched(controlId, onlySelf?)` (protected): marks a control as touched
 * - `markControlUntouched(controlId, onlySelf?)` (protected): marks a control as untouched
 * - `buildDescribedBy(isInvalid)` (protected): builds the value of the `aria-describedby` attribute
 * - `onElementChange(event)` (protected): records the element change event on this control's state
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
  protected readonly elementChangeApi = inject(ElementChangeApi);
  protected readonly elementChangeStateService = inject(ElementChangeStateService);
  protected readonly elementChangeEntries = signal<readonly ElementChangeStateEntry[]>([]);
  protected readonly isHidden = computed(() =>
    this.elementChangeStateService.has(this.elementChangeEntries(), ElementChange.Hidden),
  );
  readonly #hasDisableElementChange = computed(
    () =>
      this.elementChangeStateService.has(this.elementChangeEntries(), ElementChange.Disabled) ||
      this.elementChangeStateService.has(this.elementChangeEntries(), ElementChange.Hidden),
  );
  protected readonly isDisabled = computed(() => {
    this.controlSynced();
    return this.#hasDisableElementChange() || this.formDataApi.isDisabled(this.controlId());
  });

  constructor() {
    super();

    effect(() => {
      this.validateSchemaTypeCompatibility(this.uiElement().controlId);
    });

    effect(() => {
      const controlId = this.controlId();
      const disabled = this.#hasDisableElementChange();
      if (disabled) {
        if (!this.formDataApi.isDisabled(controlId)) {
          this.formDataApi.disable(controlId);
        }
        return;
      }

      if (this.formDataApi.isDisabled(controlId)) {
        this.formDataApi.enable(controlId);
      }
    });

    this.controlEvents$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((event) => {
      if (event.type !== FormControlEventType.FormSubmit) {
        return;
      }

      this.onFormSubmit();
    });

    this.elementChangeApi
      .changes()
      .pipe(
        filter((event) => event.controlId === this.controlId()),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((event) => {
        this.onElementChange(event);
      });
  }

  /**
   * Records an element change event on this control's state. Subclasses can override this method to react to specific changes, and
   * should call `super.onElementChange(event)` so the event is still tracked.
   *
   * @param event - the element change event targeting this control
   * @see ElementChangeApi
   */
  protected onElementChange(event: ElementChangeEvent): void {
    const entries = this.elementChangeStateService.apply(this.elementChangeEntries(), event);
    this.elementChangeEntries.set(entries);
    this.elementChangeStateService.emit(
      this.systemConfigurationApi.getInstanceId(),
      this.controlId(),
      entries,
    );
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
   * Handles a form submit event by marking the control as touched, so its validation errors are displayed. A warning is logged when
   * the control is hidden.
   * Subclasses can override this method to mark nested controls as touched as well.
   *
   * @throws {MissingControlError} when the control identifier does not refer to a form control or form array
   */
  protected onFormSubmit(): void {
    if (this.isHidden()) {
      this.logger.warn(HiddenControlSubmitWarning(this.controlId()));
    }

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
