import { inject, Injectable } from '@angular/core';
import {
  FormSubmittedEvent,
  PristineChangeEvent,
  StatusChangeEvent,
  TouchedChangeEvent,
  ValueChangeEvent,
  type FormControlStatus,
} from '@angular/forms';
import { filter, map, merge, type Observable } from 'rxjs';
import { FormControlEventType } from '../../constants';
import { type CustomValidationError, type FormControlEvent } from '../../models';
import { FormService } from '../form-service/form-service';

/**
 * Public API used by consumers and custom form controls to read and update the data of the current form.
 *
 * Values are parsed against each property's schema before they are set, so consumers are expected to provide values that conform
 * to the property's schema definition. Control identifiers refer to form controls (primitive values) or form arrays (array values).
 * Object properties are not controls themselves; their nested properties are targeted with a dotted path (e.g. "address.street").
 */
@Injectable()
export class FormDataApi {
  readonly #formService = inject(FormService);

  /**
   * Checks whether a control identifier refers to a form control or form array.
   *
   * @param controlId - the identifier of the control (also known as the property identifier)
   * @returns whether the control is a form control or form array
   * @throws {InvalidPropertyIdError} when the control identifier is not a valid indexed property identifier
   * @throws {JsonSchemaRendererCoreError} when the form has not been initialized
   */
  hasControl(controlId: string): boolean {
    return this.#formService.hasControl(controlId);
  }

  /**
   * Checks whether a control identifier refers to a form control.
   *
   * @param controlId - the identifier of the control (also known as the property identifier)
   * @returns whether the control is a form control
   * @see hasControl
   * @throws {InvalidPropertyIdError} when the control identifier is not a valid indexed property identifier
   * @throws {JsonSchemaRendererCoreError} when the form has not been initialized
   */
  isFormControl(controlId: string): boolean {
    return this.#formService.isFormControl(controlId);
  }

  /**
   * Checks whether a control identifier refers to a form array containing only form controls (i.e. an array of primitive values).
   *
   * @param controlId - the identifier of the control (also known as the property identifier)
   * @returns whether the control is a form array of controls
   * @see hasControl
   * @throws {InvalidPropertyIdError} when the control identifier is not a valid indexed property identifier
   * @throws {JsonSchemaRendererCoreError} when the form has not been initialized
   */
  isFormArrayOfControls(controlId: string): boolean {
    return this.#formService.isFormArrayOfControls(controlId);
  }

  /**
   * Gets the value of a control, returning null for disabled controls and an empty array for disabled form arrays.
   *
   * @param controlId - the identifier of the control (also known as the property identifier)
   * @returns the control value, or null or an empty array if the control is disabled
   * @throws {InvalidPropertyIdError} when the control identifier is not a valid indexed property identifier
   * @throws {MissingControlError} when the control identifier does not refer to a form control or form array
   * @throws {JsonSchemaRendererCoreError} when the form has not been initialized
   */
  getValue(controlId: string): unknown {
    return this.#formService.getValue(controlId);
  }

  /**
   * Gets the validation errors of a control. For a form array, only the errors of the array itself are returned.
   *
   * @param controlId - the identifier of the control (also known as the property identifier)
   * @returns the validation errors, or an empty array if the control is valid
   * @throws {InvalidPropertyIdError} when the control identifier is not a valid indexed property identifier
   * @throws {MissingControlError} when the control identifier does not refer to a form control or form array
   * @throws {JsonSchemaRendererCoreError} when the form has not been initialized
   */
  getErrors(controlId: string): CustomValidationError[] {
    return this.#formService.getErrors(controlId);
  }

  /**
   * Gets the events of a control, mapped to {@link FormControlEvent} objects. It includes value, status, touched, and pristine changes
   * of the control, as well as form submit events.
   *
   * @param controlId - the identifier of the control (also known as the property identifier)
   * @returns an observable of the control events
   * @throws {InvalidPropertyIdError} when the control identifier is not a valid indexed property identifier
   * @throws {MissingControlError} when the control identifier does not refer to a form control or form array
   * @throws {JsonSchemaRendererCoreError} when the form has not been initialized
   */
  events(controlId: string): Observable<FormControlEvent> {
    return merge(this.#formService.events(controlId), this.#formService.formSubmittedEvents()).pipe(
      map((event) => this.#toFormControlEvent(event)),
      filter((event): event is FormControlEvent => event !== null),
    );
  }

  /**
   * Updates a form control's value after parsing it against the property schema.
   *
   * @param controlId - the identifier of the control (also known as the property identifier)
   * @param value - the value to parse and set
   * @see updateArrayValue
   * @throws {InvalidPropertyIdError} when the control identifier is not a valid indexed property identifier
   * @throws {MissingControlError} when the control identifier does not refer to a form control
   * @throws {JsonSchemaRendererCoreError} when the form or the schemas have not been initialized
   * @throws {JsonSchemaParserError} when the value cannot be parsed against the property schema
   * @throws {JsonSchemaTypeError} when the property schema has a missing or invalid type
   * @throws {JsonSchemaPropertyError} when an array schema does not declare a single items schema
   * @throws {JsonSchemaRefResolutionError} when a $ref in the property schema cannot be resolved or is circular
   */
  updateValue(controlId: string, value: unknown): void {
    this.#formService.updateValue(controlId, value);
  }

  /**
   * Clears a form control's value (sets it to null) or removes all items from a form array.
   *
   * @param controlId - the identifier of the control (also known as the property identifier)
   * @throws {InvalidPropertyIdError} when the control identifier is not a valid indexed property identifier
   * @throws {MissingControlError} when the control identifier does not refer to a form control or form array
   * @throws {JsonSchemaRendererCoreError} when the form has not been initialized
   */
  clearValue(controlId: string): void {
    this.#formService.clearValue(controlId);
  }

  /**
   * Disables a form control or form array. Disabled controls are excluded from the submitted form data.
   *
   * @param controlId - the identifier of the control (also known as the property identifier)
   * @param onlySelf - when true, the ancestors' value and validity are not updated
   * @throws {InvalidPropertyIdError} when the control identifier is not a valid indexed property identifier
   * @throws {MissingControlError} when the control identifier does not refer to a form control or form array
   * @throws {JsonSchemaRendererCoreError} when the form has not been initialized
   */
  disable(controlId: string, onlySelf = false): void {
    this.#formService.disable(controlId, onlySelf);
  }

  /**
   * Enables a form control or form array.
   *
   * @param controlId - the identifier of the control (also known as the property identifier)
   * @param onlySelf - when true, the ancestors' value and validity are not updated
   * @throws {InvalidPropertyIdError} when the control identifier is not a valid indexed property identifier
   * @throws {MissingControlError} when the control identifier does not refer to a form control or form array
   * @throws {JsonSchemaRendererCoreError} when the form has not been initialized
   */
  enable(controlId: string, onlySelf = false): void {
    this.#formService.enable(controlId, onlySelf);
  }

  /**
   * Marks a form control or form array as dirty.
   *
   * @param controlId - the identifier of the control (also known as the property identifier)
   * @param onlySelf - when true, only this control is marked and its ancestors are left unchanged
   * @throws {InvalidPropertyIdError} when the control identifier is not a valid indexed property identifier
   * @throws {MissingControlError} when the control identifier does not refer to a form control or form array
   * @throws {JsonSchemaRendererCoreError} when the form has not been initialized
   */
  markAsDirty(controlId: string, onlySelf = false): void {
    this.#formService.markAsDirty(controlId, onlySelf);
  }

  /**
   * Marks a form control or form array as pristine.
   *
   * @param controlId - the identifier of the control (also known as the property identifier)
   * @param onlySelf - when true, only this control is marked and its ancestors are left unchanged
   * @throws {InvalidPropertyIdError} when the control identifier is not a valid indexed property identifier
   * @throws {MissingControlError} when the control identifier does not refer to a form control or form array
   * @throws {JsonSchemaRendererCoreError} when the form has not been initialized
   */
  markAsPristine(controlId: string, onlySelf = false): void {
    this.#formService.markAsPristine(controlId, onlySelf);
  }

  /**
   * Marks a form control or form array as touched.
   *
   * @param controlId - the identifier of the control (also known as the property identifier)
   * @param onlySelf - when true, only this control is marked and its ancestors are left unchanged
   * @throws {InvalidPropertyIdError} when the control identifier is not a valid indexed property identifier
   * @throws {MissingControlError} when the control identifier does not refer to a form control or form array
   * @throws {JsonSchemaRendererCoreError} when the form has not been initialized
   */
  markAsTouched(controlId: string, onlySelf = false): void {
    this.#formService.markAsTouched(controlId, onlySelf);
  }

  /**
   * Marks a form control or form array as untouched.
   *
   * @param controlId - the identifier of the control (also known as the property identifier)
   * @param onlySelf - when true, only this control is marked and its ancestors are left unchanged
   * @throws {InvalidPropertyIdError} when the control identifier is not a valid indexed property identifier
   * @throws {MissingControlError} when the control identifier does not refer to a form control or form array
   * @throws {JsonSchemaRendererCoreError} when the form has not been initialized
   */
  markAsUntouched(controlId: string, onlySelf = false): void {
    this.#formService.markAsUntouched(controlId, onlySelf);
  }

  /**
   * Checks whether a control is invalid.
   *
   * @param controlId - the identifier of the control (also known as the property identifier)
   * @returns whether the control is invalid
   * @throws {InvalidPropertyIdError} when the control identifier is not a valid indexed property identifier
   * @throws {MissingControlError} when the control identifier does not refer to a form control or form array
   * @throws {JsonSchemaRendererCoreError} when the form has not been initialized
   */
  isInvalid(controlId: string): boolean {
    return this.#formService.isInvalid(controlId);
  }

  /**
   * Checks whether a control is touched.
   *
   * @param controlId - the identifier of the control (also known as the property identifier)
   * @returns whether the control is touched
   * @throws {InvalidPropertyIdError} when the control identifier is not a valid indexed property identifier
   * @throws {MissingControlError} when the control identifier does not refer to a form control or form array
   * @throws {JsonSchemaRendererCoreError} when the form has not been initialized
   */
  isTouched(controlId: string): boolean {
    return this.#formService.isTouched(controlId);
  }

  /**
   * Checks whether a control is dirty.
   *
   * @param controlId - the identifier of the control (also known as the property identifier)
   * @returns whether the control is dirty
   * @throws {InvalidPropertyIdError} when the control identifier is not a valid indexed property identifier
   * @throws {MissingControlError} when the control identifier does not refer to a form control or form array
   * @throws {JsonSchemaRendererCoreError} when the form has not been initialized
   */
  isDirty(controlId: string): boolean {
    return this.#formService.isDirty(controlId);
  }

  /**
   * Checks whether a control is disabled.
   *
   * @param controlId - the identifier of the control (also known as the property identifier)
   * @returns whether the control is disabled
   * @throws {InvalidPropertyIdError} when the control identifier is not a valid indexed property identifier
   * @throws {MissingControlError} when the control identifier does not refer to a form control or form array
   * @throws {JsonSchemaRendererCoreError} when the form has not been initialized
   */
  isDisabled(controlId: string): boolean {
    return this.#formService.isDisabled(controlId);
  }

  /**
   * Gets the status of a control.
   *
   * @param controlId - the identifier of the control (also known as the property identifier)
   * @returns the control status
   * @throws {InvalidPropertyIdError} when the control identifier is not a valid indexed property identifier
   * @throws {MissingControlError} when the control identifier does not refer to a form control or form array
   * @throws {JsonSchemaRendererCoreError} when the form has not been initialized
   */
  getStatus(controlId: string): FormControlStatus {
    return this.#formService.getStatus(controlId);
  }

  /**
   * Replaces an item in a form array after parsing it against the array items schema.
   *
   * @param controlId - the identifier of the form array (also known as the property identifier)
   * @param index - the index of the item to replace
   * @param value - the value to parse and set
   * @see addArrayValue
   * @see removeArrayValue
   * @throws {InvalidPropertyIdError} when the control identifier is not a valid indexed property identifier
   * @throws {MissingControlError} when the control identifier does not refer to a form array, or the index is out of range
   * @throws {JsonSchemaRendererCoreError} when the form or the schemas have not been initialized
   * @throws {JsonSchemaParserError} when the value cannot be parsed against the property schema
   * @throws {JsonSchemaTypeError} when the property schema has a missing or invalid type
   * @throws {JsonSchemaPropertyError} when an array schema does not declare a single items schema
   * @throws {JsonSchemaRefResolutionError} when a $ref in the property schema cannot be resolved or is circular
   */
  updateArrayValue(controlId: string, index: number, value: unknown): void {
    this.#formService.updateArrayValue(controlId, index, value);
  }

  /**
   * Appends an item to the end of a form array after parsing it against the array items schema.
   *
   * @param controlId - the identifier of the form array (also known as the property identifier)
   * @param value - the value to parse and add
   * @see updateArrayValue
   * @see removeArrayValue
   * @throws {InvalidPropertyIdError} when the control identifier is not a valid indexed property identifier
   * @throws {MissingControlError} when the control identifier does not refer to a form array
   * @throws {JsonSchemaRendererCoreError} when the form or the schemas have not been initialized
   * @throws {JsonSchemaParserError} when the value cannot be parsed against the property schema
   * @throws {JsonSchemaTypeError} when the property schema has a missing or invalid type
   * @throws {JsonSchemaPropertyError} when an array schema does not declare a single items schema
   * @throws {JsonSchemaRefResolutionError} when a $ref in the property schema cannot be resolved or is circular
   */
  addArrayValue(controlId: string, value: unknown): void {
    this.#formService.addArrayValue(controlId, value);
  }

  /**
   * Removes an item from a form array.
   *
   * @param controlId - the identifier of the form array (also known as the property identifier)
   * @param index - the index of the item to remove
   * @see addArrayValue
   * @see updateArrayValue
   * @throws {InvalidPropertyIdError} when the control identifier is not a valid indexed property identifier
   * @throws {MissingControlError} when the control identifier does not refer to a form array, or the index is out of range
   * @throws {JsonSchemaRendererCoreError} when the form has not been initialized
   */
  removeArrayValue(controlId: string, index: number): void {
    this.#formService.removeArrayValue(controlId, index);
  }

  #toFormControlEvent(event: unknown): FormControlEvent | null {
    if (event instanceof ValueChangeEvent) {
      return { type: FormControlEventType.ValueChange, value: event.value };
    }

    if (event instanceof StatusChangeEvent) {
      return { type: FormControlEventType.StatusChange, status: event.status };
    }

    if (event instanceof TouchedChangeEvent) {
      return { type: FormControlEventType.TouchedChange, touched: event.touched };
    }

    if (event instanceof PristineChangeEvent) {
      return { type: FormControlEventType.PristineChange, pristine: event.pristine };
    }

    if (event instanceof FormSubmittedEvent) {
      return { type: FormControlEventType.FormSubmit };
    }

    return null;
  }
}
