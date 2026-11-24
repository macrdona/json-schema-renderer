import { computed, Directive, signal } from '@angular/core';
import { AbstractKitFormControl } from './abstract-kit-form-control';
import { ControlBlurred, ControlFocused } from './kit-form-control-options';

/**
 * Base class for the kit form controls bound to a single input (e.g. a text input or a dropdown). Validation errors are only displayed
 * once the control is touched and has lost focus, and are hidden again while the user edits the control.
 *
 * Properties:
 * - `isInvalid` (protected): a signal of whether the validation errors are displayed (touched, blurred, and invalid)
 * - `describedBy` (protected): a signal of the value of the `aria-describedby` attribute
 *
 * Methods:
 * - `onFocus()` (protected): handles the focus event of the input
 * - `onBlur()` (protected): handles the blur event of the input
 *
 * Inherited:
 * - every input, property, and method of {@link AbstractKitFormControl}
 */
@Directive()
export abstract class AbstractKitSimpleFormControl extends AbstractKitFormControl {
  private readonly isBlurred = signal(ControlBlurred);

  protected readonly isInvalid = computed(() => {
    this.controlSynced();
    return (
      this.isBlurred() &&
      this.formDataApi.isTouched(this.controlId()) &&
      this.controlErrors().length > 0
    );
  });

  protected readonly describedBy = computed(() => this.buildDescribedBy(this.isInvalid()));

  /**
   * Handles the focus event of the input by marking the control as untouched, which hides its validation errors while it is edited.
   *
   * @see onBlur
   * @throws {MissingControlError} when the control identifier does not refer to a form control or form array
   */
  protected onFocus(): void {
    this.markControlUntouched(this.controlId());
    this.isBlurred.set(ControlFocused);
  }

  /**
   * Handles the blur event of the input by marking the control as touched, which displays its validation errors.
   *
   * @see onFocus
   * @throws {MissingControlError} when the control identifier does not refer to a form control or form array
   */
  protected onBlur(): void {
    this.isBlurred.set(ControlBlurred);
    this.markControlTouched(this.controlId());
  }
}
