import { inject, Injectable } from '@angular/core';
import {
  FormArray,
  FormControl,
  FormGroup,
  FormSubmittedEvent,
  type AbstractControl,
  type FormControlStatus,
  type ValidationErrors,
  type ValidatorFn,
} from '@angular/forms';
import { Observable, Subject } from 'rxjs';
import { FormSubmitStatus, FormValidationErrorKey } from '../../constants';
import {
  CustomValidationError,
  ExternalValidationError,
  FormSubmitControlError,
  FormSubmitResult,
  CustomValidatorToken,
  InvalidPropertyIdError,
  JsonSchema,
  JsonSchemaParserError,
  JsonSchemaPropertyError,
  JsonSchemaRendererCoreError,
  JsonSchemaType,
  JsonSchemaTypeError,
  MissingControlError,
} from '../../models';
import { CUSTOM_VALIDATORS_TOKENS } from '../../tokens';
import { LoggerService } from '../logger-service/logger-service';
import { SchemaService } from '../schema-service/schema-service';
import { SchemaUtils } from '../schema-utils/schema-utils';
import { SystemConfigurationService } from '../system-configuration-service/system-configuration-service';

const ObjectParseMessage = 'Unable to parse value as object.';
const ArrayParseMessage = 'Unable to parse value as array.';
const UnsupportedArrayItemsMessage = 'Array items type must be primitive or object.';
const UninitializedMessage = 'Form data has not been initialized.';
const AlreadyInitializedMessage = 'Form data has already been initialized.';
const InvalidControlIdMessage = (controlId: string): string =>
  `Control id "${controlId}" is invalid.`;
const ArrayItemObjectDepthMessage = (propertyKey: string): string =>
  `Array item property "${propertyKey}" exceeds the supported object depth.`;
const ArrayItemItemsSchemaMessage = (propertyKey: string): string =>
  `Array item property "${propertyKey}" must declare a single items schema.`;
const ArrayItemPrimitiveMessage = (propertyKey: string): string =>
  `Array item property "${propertyKey}" must be an array of primitive types.`;
const ArrayIndexMessage = (controlId: string, index: number): string =>
  `Form array "${controlId}" does not contain index ${index}.`;
const NotFormControlMessage = (controlId: string): string =>
  `Control id "${controlId}" is not a form control.`;
const NotFormArrayMessage = (controlId: string): string =>
  `Control id "${controlId}" is not a form array.`;
const MissingControlMessage = (controlId: string): string =>
  `Control id "${controlId}" was not found as a form control or form array.`;
const ExternalErrorOmittedWarning = (controlId: string): string =>
  `External validation error for control id "${controlId}" was omitted because no matching form control or form array was found.`;
const ExternalErrorInvalidIdWarning = (controlId: string): string =>
  `External validation error for control id "${controlId}" was omitted because the control id is invalid.`;
const PropertyPathSeparator = '.';
const EmptyString = '';

/**
 * This is a per-instance service that manages a form's controls, validation, and submission, by abstracting the underlying form implementation behind a consistent API.
 * 
 * It provides data consistency by parsing data values against each property's schema when creating and updating form controls and form array elements. It is expected consumers
 * provide valid data values that conform to the property's schema definitions as the parse methods will throw exceptions for invalid data.
 *
 * All validation errors, whether by internal validators or external errors, are exposed by the {@link getErrors} method, which returns the errors for a form control or
 * a form array based on the given `controlId`. Errors of form array elements are reported on the element controls and are collected on {@link submit}.
 *
 * Architecture:
 * This service mainly deals with form controls and form arrays, not form groups. Form groups are used internally to organize controls and arrays. It is expected consumers define
 * components that `bind` to form controls or form arrays (not elements of form arrays). The UI schema does not allow indexed properties to be specified as a `controlId`
 * (see `src/json-schema-renderer-core/src/lib/domain/meta-schemas/ui-schema.meta.json`), which means by definition, it cannot target individual elements of form arrays.
 *
 * When a form control element is initialized, it validates the `controlId` is an instance of a form control or form array (via {@link hasControl}).
 */
@Injectable()
export class FormService {
  private readonly schemaService = inject(SchemaService);
  private readonly schemaUtils = inject(SchemaUtils);
  private readonly systemConfigurationService = inject(SystemConfigurationService);
  private readonly logger = inject(LoggerService);
  private readonly validators = inject(CUSTOM_VALIDATORS_TOKENS, { optional: true }) as
    readonly CustomValidatorToken[] | null;

  private form: FormGroup | null = null;
  private readonly formSubmittedSubject = new Subject<FormSubmittedEvent>();

  // #region Form details

  /**
   * Checks whether a control identifier refers to a form control or form array. Form groups are not considered controls.
   *
   * @param controlId - the identifier of the control (also known as the property identifier)
   * @returns whether the control is a form control or form array
   * @throws {InvalidPropertyIdError} when the control identifier is not a valid indexed property identifier
   * @throws {JsonSchemaRendererCoreError} when the form has not been initialized
   */
  hasControl(controlId: string): boolean {
    if (!this.schemaUtils.isValidIndexedPropertyId(controlId)) {
      throw new InvalidPropertyIdError(InvalidControlIdMessage(controlId), controlId);
    }
    const control = this.getForm().get(controlId);
    return control instanceof FormControl || control instanceof FormArray;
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
    if (!this.hasControl(controlId)) {
      return false;
    }

    return this.getForm().get(controlId) instanceof FormControl;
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
    if (!this.hasControl(controlId)) {
      return false;
    }

    const control = this.getForm().get(controlId);
    if (!(control instanceof FormArray)) {
      return false;
    }

    return control.controls.every((entry) => entry instanceof FormControl);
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
    const control = this.getControl(controlId);
    if (control.disabled) {
      return control instanceof FormArray ? [] : null;
    }

    return control.value;
  }

  /**
   * Gets the value changes of a control.
   *
   * @param controlId - the identifier of the control (also known as the property identifier)
   * @returns an observable of the control value changes
   * @throws {InvalidPropertyIdError} when the control identifier is not a valid indexed property identifier
   * @throws {MissingControlError} when the control identifier does not refer to a form control or form array
   * @throws {JsonSchemaRendererCoreError} when the form has not been initialized
   */
  valueChanges(controlId: string): Observable<unknown> {
    return this.getControl(controlId).valueChanges as Observable<unknown>;
  }

  /**
   * Gets the status changes of a control.
   *
   * @param controlId - the identifier of the control (also known as the property identifier)
   * @returns an observable of the control status changes
   * @throws {InvalidPropertyIdError} when the control identifier is not a valid indexed property identifier
   * @throws {MissingControlError} when the control identifier does not refer to a form control or form array
   * @throws {JsonSchemaRendererCoreError} when the form has not been initialized
   */
  statusChanges(controlId: string): Observable<FormControlStatus> {
    return this.getControl(controlId).statusChanges;
  }

  /**
   * Gets the events of a control (value, status, touched, and pristine changes).
   *
   * @param controlId - the identifier of the control (also known as the property identifier)
   * @returns an observable of the control events
   * @throws {InvalidPropertyIdError} when the control identifier is not a valid indexed property identifier
   * @throws {MissingControlError} when the control identifier does not refer to a form control or form array
   * @throws {JsonSchemaRendererCoreError} when the form has not been initialized
   */
  events(controlId: string): Observable<unknown> {
    return this.getControl(controlId).events as Observable<unknown>;
  }

  /**
   * Gets the form submitted events, emitted every time {@link submit} is called.
   *
   * @returns an observable of the form submitted events
   * @see submit
   */
  formSubmittedEvents(): Observable<FormSubmittedEvent> {
    return this.formSubmittedSubject.asObservable();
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
    return this.getControl(controlId).invalid;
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
    return this.getControl(controlId).touched;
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
    return this.getControl(controlId).dirty;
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
    return this.getControl(controlId).disabled;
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
    return this.getControl(controlId).status;
  }

  private getForm(): FormGroup {
    this.ensureInitialized();
    return this.form as FormGroup;
  }

  private getControl(controlId: string): FormControl | FormArray {
    if (!this.hasControl(controlId)) {
      throw new MissingControlError(MissingControlMessage(controlId), controlId);
    }

    return this.getForm().get(controlId) as FormControl | FormArray;
  }

  private getFormControl(controlId: string): FormControl {
    const control = this.getControl(controlId);
    if (control instanceof FormControl) {
      return control;
    }

    throw new MissingControlError(NotFormControlMessage(controlId), controlId);
  }

  private getFormArray(controlId: string): FormArray {
    const control = this.getControl(controlId);
    if (control instanceof FormArray) {
      return control;
    }

    throw new MissingControlError(NotFormArrayMessage(controlId), controlId);
  }

  private ensureInitialized(): void {
    if (this.form === null) {
      throw new JsonSchemaRendererCoreError(UninitializedMessage);
    }
  }

  // #endregion

  // #region Form actions

  /**
   * Updates a form control's value after parsing it against the property schema. When the control is an element of a
   * form array of primitives, the value is parsed against the array items schema.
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
    const rootSchema = this.getRootDataSchema();
    const control = this.getFormControl(controlId);
    const parsed = this.parsePropertyValue(rootSchema, controlId, value);
    control.setValue(parsed);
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
    const control = this.getControl(controlId);
    if (control instanceof FormArray) {
      control.clear();
      return;
    }

    control.setValue(null);
  }

  /**
   * Disables a form control or form array.
   *
   * @param controlId - the identifier of the control (also known as the property identifier)
   * @param onlySelf - when true, the ancestors' value and validity are not updated
   * @throws {InvalidPropertyIdError} when the control identifier is not a valid indexed property identifier
   * @throws {MissingControlError} when the control identifier does not refer to a form control or form array
   * @throws {JsonSchemaRendererCoreError} when the form has not been initialized
   */
  disable(controlId: string, onlySelf = false): void {
    this.getControl(controlId).disable({ onlySelf });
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
    this.getControl(controlId).enable({ onlySelf });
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
    this.getControl(controlId).markAsDirty({ onlySelf });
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
    this.getControl(controlId).markAsPristine({ onlySelf });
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
    this.getControl(controlId).markAsTouched({ onlySelf });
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
    this.getControl(controlId).markAsUntouched({ onlySelf });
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
    const rootSchema = this.getRootDataSchema();
    const array = this.getFormArray(controlId);
    this.assertIndex(array, controlId, index);
    const replacement = this.createArrayItem(
      rootSchema,
      this.arrayItemSchema(rootSchema, controlId),
      value,
      this.joinIndexedPropertyId(controlId, index),
    );
    array.setControl(index, replacement);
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
    const rootSchema = this.getRootDataSchema();
    const array = this.getFormArray(controlId);
    const control = this.createArrayItem(
      rootSchema,
      this.arrayItemSchema(rootSchema, controlId),
      value,
      this.joinIndexedPropertyId(controlId, array.length),
    );
    array.push(control);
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
    const array = this.getFormArray(controlId);
    this.assertIndex(array, controlId, index);
    array.removeAt(index);
  }

  private parsePropertyValue(rootSchema: JsonSchema, propertyId: string, value: unknown): unknown {
    let schema = this.propertySchema(propertyId);
    if (this.schemaUtils.getPropertyType(schema, propertyId) === JsonSchemaType.Array) {
      schema = this.schemaUtils.resolveItemsSchema(rootSchema, schema, propertyId);
    }

    return this.schemaUtils.parseValue(rootSchema, schema, value, propertyId);
  }

  private arrayItemSchema(rootSchema: JsonSchema, controlId: string): JsonSchema {
    return this.schemaUtils.resolveItemsSchema(
      rootSchema,
      this.propertySchema(controlId),
      controlId,
    );
  }

  private assertIndex(array: FormArray, controlId: string, index: number): void {
    if (!Number.isInteger(index) || index < 0 || index >= array.length) {
      throw new MissingControlError(ArrayIndexMessage(controlId, index), controlId);
    }
  }

  private propertySchema(propertyId: string): JsonSchema {
    return this.schemaService.getPropertySchema(
      this.systemConfigurationService.getInstanceId(),
      propertyId,
    );
  }

  // #endregion

  // #region Form building

  /**
   * Initializes the form from the provided data and the root data schema. Every property in the schema gets a control:
   * objects become form groups, arrays become form arrays, and all other types become form controls. Missing values are
   * initialized as null (or an empty array for arrays). Validators are attached when form data validation is enabled.
   *
   * @param data - the initial form data
   * @throws {JsonSchemaRendererCoreError} when the form has already been initialized, or the schemas or system configuration have not been initialized
   * @throws {JsonSchemaParserError} when the data or root schema is not an object, or a value cannot be parsed against its property schema
   * @throws {JsonSchemaTypeError} when a property schema has a missing or invalid type, or an array has array or jsonb items
   * @throws {JsonSchemaPropertyError} when an array schema does not declare a single items schema, or an array of objects contains nested objects or arrays of non-primitive items
   * @throws {JsonSchemaRefResolutionError} when a $ref in the schema cannot be resolved or is circular
   */
  initialize(data: Record<string, unknown> | null | undefined): void {
    if (this.form !== null) {
      throw new JsonSchemaRendererCoreError(AlreadyInitializedMessage);
    }

    const source = data ?? {};
    if (!this.isPlainObject(source)) {
      throw new JsonSchemaParserError(ObjectParseMessage, EmptyString, JsonSchemaType.Object);
    }

    const rootSchema = this.getRootDataSchema();
    const resolved = this.schemaUtils.resolveSchema(rootSchema, rootSchema);
    if (this.schemaUtils.getPropertyType(resolved) !== JsonSchemaType.Object) {
      throw new JsonSchemaParserError(ObjectParseMessage, EmptyString, JsonSchemaType.Object);
    }

    this.form = this.buildGroup(rootSchema, resolved, source, EmptyString);
  }

  private buildGroup(
    rootSchema: JsonSchema,
    schema: JsonSchema,
    value: unknown,
    propertyIdPrefix: string,
  ): FormGroup {
    const data = this.readObjectValue(rootSchema, schema, value, propertyIdPrefix);
    const controls: Record<string, FormControl | FormGroup | FormArray> = {};

    for (const [key, propertySchema] of Object.entries(schema.properties ?? {})) {
      const childValue = Object.prototype.hasOwnProperty.call(data, key) ? data[key] : undefined;
      const propertyId = this.joinPropertyId(propertyIdPrefix, key);
      controls[key] = this.buildProperty(rootSchema, propertySchema, childValue, propertyId);
    }

    return new FormGroup(controls);
  }

  private buildProperty(
    rootSchema: JsonSchema,
    schema: JsonSchema,
    value: unknown,
    propertyId: string,
  ): FormControl | FormGroup | FormArray {
    const resolved = this.schemaUtils.resolveSchema(rootSchema, schema, propertyId);
    const type = this.schemaUtils.getPropertyType(resolved, propertyId);

    if (type === JsonSchemaType.Object) {
      return this.buildGroup(rootSchema, resolved, value, propertyId);
    }

    if (type === JsonSchemaType.Array) {
      return this.buildArray(rootSchema, resolved, value, propertyId);
    }

    const parsed =
      value === undefined
        ? null
        : this.schemaUtils.parseValue(rootSchema, resolved, value, propertyId);
    return new FormControl(parsed, {
      validators: this.createValidators(rootSchema, resolved, propertyId),
    });
  }

  private buildArray(
    rootSchema: JsonSchema,
    schema: JsonSchema,
    value: unknown,
    propertyId: string,
  ): FormArray {
    const entries = this.readArrayValue(rootSchema, schema, value, propertyId);
    const itemSchema = this.schemaUtils.resolveItemsSchema(rootSchema, schema, propertyId);
    const itemType = this.schemaUtils.getPropertyType(itemSchema, propertyId);

    if (itemType === JsonSchemaType.Object) {
      this.assertArrayItemIsValid(rootSchema, itemSchema, propertyId);
    } else if (itemType === JsonSchemaType.Array || itemType === JsonSchemaType.Jsonb) {
      throw new JsonSchemaTypeError(UnsupportedArrayItemsMessage, propertyId, itemType);
    }

    return new FormArray(
      entries.map((entry, index) =>
        this.createArrayItem(
          rootSchema,
          itemSchema,
          entry,
          this.joinIndexedPropertyId(propertyId, index),
        ),
      ),
      { validators: this.createValidators(rootSchema, schema, propertyId) },
    );
  }

  private createArrayItem(
    rootSchema: JsonSchema,
    itemSchema: JsonSchema,
    value: unknown,
    itemPropertyId: string,
  ): FormControl | FormGroup {
    const resolved = this.schemaUtils.resolveSchema(rootSchema, itemSchema, itemPropertyId);
    const type = this.schemaUtils.getPropertyType(resolved, itemPropertyId);

    if (type === JsonSchemaType.Object) {
      return this.buildGroup(rootSchema, resolved, value, itemPropertyId);
    }

    return new FormControl(
      this.schemaUtils.parseValue(rootSchema, resolved, value, itemPropertyId),
      {
        validators: this.createValidators(rootSchema, resolved, itemPropertyId),
      },
    );
  }

  /**
   * Validates that array item properties do not contain nested objects or arrays of objects.
   *
   * @param rootSchema - the root schema as provided in the form or view definition
   * @param itemSchema - the schema definition of the array items
   * @param arrayPropertyId - the property identifier of the array
   */
  private assertArrayItemIsValid(
    rootSchema: JsonSchema,
    itemSchema: JsonSchema,
    arrayPropertyId: string,
  ): void {
    for (const [key, propertySchema] of Object.entries(itemSchema.properties ?? {})) {
      const propertyId = this.joinPropertyId(arrayPropertyId, key);
      const resolved = this.schemaUtils.resolveSchema(rootSchema, propertySchema, propertyId);
      const type = this.schemaUtils.getPropertyType(resolved, propertyId);

      if (type === JsonSchemaType.Object) {
        throw new JsonSchemaPropertyError(ArrayItemObjectDepthMessage(propertyId), propertyId);
      }

      if (type !== JsonSchemaType.Array) {
        continue;
      }

      const items = resolved.items;
      if (items === undefined || Array.isArray(items)) {
        throw new JsonSchemaPropertyError(ArrayItemItemsSchemaMessage(propertyId), propertyId);
      }

      const resolvedItems = this.schemaUtils.resolveSchema(rootSchema, items, propertyId);
      const itemType = this.schemaUtils.getPropertyType(resolvedItems, propertyId);
      if (
        itemType === JsonSchemaType.Object ||
        itemType === JsonSchemaType.Array ||
        itemType === JsonSchemaType.Jsonb
      ) {
        throw new JsonSchemaTypeError(ArrayItemPrimitiveMessage(propertyId), propertyId, itemType);
      }
    }
  }

  private readObjectValue(
    rootSchema: JsonSchema,
    schema: JsonSchema,
    value: unknown,
    propertyId = EmptyString,
  ): Record<string, unknown> {
    if (value === undefined) {
      return {};
    }

    if (value === null) {
      this.schemaUtils.parseValue(rootSchema, schema, null, propertyId);
      return {};
    }

    if (!this.isPlainObject(value)) {
      throw new JsonSchemaParserError(ObjectParseMessage, propertyId, JsonSchemaType.Object);
    }

    return value;
  }

  private readArrayValue(
    rootSchema: JsonSchema,
    schema: JsonSchema,
    value: unknown,
    propertyId = EmptyString,
  ): unknown[] {
    if (value === undefined) {
      return [];
    }

    if (value === null) {
      this.schemaUtils.parseValue(rootSchema, schema, null, propertyId);
      return [];
    }

    if (!Array.isArray(value)) {
      throw new JsonSchemaParserError(ArrayParseMessage, propertyId, JsonSchemaType.Array);
    }

    return value;
  }
  
  /**
   * Resolves the validators for a property based on the injected custom validators.
   * The index segments in `propertyId` are stripped before passing it to the custom validators to avoid having stale indexes when array elements are added or removed.
   * 
   * @param rootSchema - the root schema as provided in the form or view definition
   * @param schema - the schema definition to create validators for
   * @param propertyId - the property identifier of the property
   * @returns an array of validators to attach to the form control or form array
   */
  private createValidators(
    rootSchema: JsonSchema,
    schema: JsonSchema,
    propertyId: string,
  ): ValidatorFn[] {
    if (!this.systemConfigurationService.getEnableFormDataValidation()) {
      return [];
    }

    const validators = this.validators ?? [];
    if (validators.length === 0) {
      return [];
    }

    const validatorPropertyId = this.schemaUtils.stripIndexSegments(propertyId);
    const customValidators = validators.map((validator) =>
      validator.func({
        schema,
        rootSchema,
        propertyId: validatorPropertyId,
      }),
    );

    return [
      (control: AbstractControl): ValidationErrors | null => {
        const customValidationErrors: CustomValidationError[] = [];
        for (const customValidator of customValidators) {
          const error = customValidator(control.value);
          if (error !== null) {
            customValidationErrors.push(error);
          }
        }

        return this.toCustomValidationErrors(customValidationErrors);
      },
    ];
  }

  private getRootDataSchema(): JsonSchema {
    return this.schemaService.getDataSchema(this.systemConfigurationService.getInstanceId());
  }

  private joinPropertyId(prefix: string, key: string): string {
    return prefix.length === 0 ? key : `${prefix}${PropertyPathSeparator}${key}`;
  }

  private isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }

  // #endregion

  // #region Form errors

  /**
   * Returns the custom validation errors for the specified control, including errors applied by {@link applyExternalErrors}.
   *
   * @param controlId - the identifier of the control (also known as the property identifier)
   * @returns the custom validation errors, or an empty array if the control is valid
   * @throws {InvalidPropertyIdError} when the control identifier is not a valid indexed property identifier
   * @throws {MissingControlError} when the control identifier does not refer to a form control or form array
   * @throws {JsonSchemaRendererCoreError} when the form has not been initialized
   */
  getErrors(controlId: string): CustomValidationError[] {
    return this.readCustomErrors(this.getControl(controlId).errors);
  }

  /**
   * Applies external validation errors (e.g. errors returned by a server) to the form controls identified by their control identifiers.
   * Indexed control identifiers are supported to target form array elements. Errors with an invalid control identifier, or one that
   * does not match a form control or form array, are omitted and logged as warnings.
   *
   * @param errors - the external validation errors to apply to the form controls
   * @see getErrors
   * @throws {JsonSchemaRendererCoreError} when the form has not been initialized
   */
  applyExternalErrors(errors: readonly ExternalValidationError[]): void {
    const errorsByControl = new Map<FormControl | FormArray, CustomValidationError[]>();

    for (const entry of errors) {
      if (!this.schemaUtils.isValidIndexedPropertyId(entry.controlId)) {
        this.logger.warn(ExternalErrorInvalidIdWarning(entry.controlId));
        continue;
      }

      const control = this.findExternalErrorControl(entry.controlId);
      if (control === null) {
        this.logger.warn(ExternalErrorOmittedWarning(entry.controlId));
        continue;
      }

      errorsByControl.set(control, [...(errorsByControl.get(control) ?? []), entry.error]);
    }

    for (const [control, controlErrors] of errorsByControl) {
      this.setCustomErrors(control, controlErrors);
    }
  }

  private findExternalErrorControl(controlId: string): FormControl | FormArray | null {
    const control = this.getForm().get(controlId);
    return control instanceof FormControl || control instanceof FormArray ? control : null;
  }

  /**
   * Collects custom validation errors from a control and or a form array / form group and its descendants.
   * @param control - the control to inspect
   * @param path - the control ID path used to identify errors
   * @returns the collected validation errors
   */
  private collectErrors(control: AbstractControl, path: string): FormSubmitControlError[] {
    const errors: FormSubmitControlError[] = [];

    if (control instanceof FormControl || control instanceof FormArray) {
      for (const error of this.readCustomErrors(control.errors)) {
        errors.push({ controlId: path, error });
      }
    }

    if (control instanceof FormGroup) {
      for (const [key, child] of Object.entries(control.controls)) {
        errors.push(...this.collectErrors(child, this.joinPropertyId(path, key)));
      }
      return errors;
    }

    if (control instanceof FormArray) {
      control.controls.forEach((child, index) => {
        errors.push(...this.collectErrors(child, this.joinIndexedPropertyId(path, index)));
      });
    }

    return errors;
  }

  private readCustomErrors(errors: ValidationErrors | null): CustomValidationError[] {
    if (errors === null) {
      return [];
    }

    const value = errors[FormValidationErrorKey.CustomValidationErrors];
    if (!Array.isArray(value)) {
      return [];
    }

    return value.filter(
      (entry): entry is CustomValidationError => entry instanceof CustomValidationError,
    );
  }

  private joinIndexedPropertyId(prefix: string, index: number): string {
    return prefix.length === 0 ? String(index) : `${prefix}${PropertyPathSeparator}${index}`;
  }

  // #endregion

  // #region Form submission

  /**
   * Submits the form after updating the validity of the entire control tree, and emits a form submitted event.
   * When the form is valid and form data cleanup is enabled, empty values (null, undefined, and empty strings) are removed from the data.
   *
   * @returns the submission result with either the validation errors of every invalid control or the form data
   * @see formSubmittedEvents
   * @throws {JsonSchemaRendererCoreError} when the form or the system configuration has not been initialized
   */
  submit(): FormSubmitResult {
    const form = this.getForm();
    this.updateTreeValueAndValidity(form);
    this.formSubmittedSubject.next(new FormSubmittedEvent(form));

    if (form.invalid) {
      return {
        status: FormSubmitStatus.Invalid,
        errors: this.collectErrors(form, EmptyString),
      };
    }

    const data = form.value as Record<string, unknown>;
    if (this.systemConfigurationService.getEnableFormDataCleanup()) {
      return {
        status: FormSubmitStatus.Valid,
        data: this.cleanupValue(data) as Record<string, unknown>,
      };
    }

    return {
      status: FormSubmitStatus.Valid,
      data,
    };
  }

  /**
   * Updates the value and validity of the entire control tree, from the leaves up.
   *
   * @param control - the control to update
   */
  private updateTreeValueAndValidity(control: AbstractControl): void {
    if (control instanceof FormGroup) {
      Object.values(control.controls).forEach((child) => this.updateTreeValueAndValidity(child));
      control.updateValueAndValidity({
        onlySelf: true,
        emitEvent: false,
      });
      return;
    }

    if (control instanceof FormArray) {
      control.controls.forEach((child) => this.updateTreeValueAndValidity(child));
      this.updateControlValueAndValidity(control);
      return;
    }

    if (control instanceof FormControl) {
      this.updateControlValueAndValidity(control);
    }
  }

  /**
   * Updates the value and validity of a control while preserving its custom validation errors.
   *
   * @param control - the control to update
   */
  private updateControlValueAndValidity(control: FormControl | FormArray): void {
    const existingErrors = this.readCustomErrors(control.errors);
    control.updateValueAndValidity({
      onlySelf: true,
      emitEvent: false,
    });
    this.restoreCustomErrors(control, existingErrors);
  }

  /**
   * Restores custom validation errors that were removed during a control update.
   *
   * @param control - the control to restore errors on
   * @param existingErrors - the custom validation errors to restore
   */
  private restoreCustomErrors(
    control: FormControl | FormArray,
    existingErrors: CustomValidationError[],
  ): void {
    if (existingErrors.length === 0) {
      return;
    }

    const nextErrors = this.readCustomErrors(control.errors);
    const merged = [...nextErrors];
    for (const error of existingErrors) {
      if (!merged.some((entry) => entry.type === error.type)) {
        merged.push(error);
      }
    }

    if (merged.length === nextErrors.length) {
      return;
    }

    this.setCustomErrors(control, merged);
  }

  private setCustomErrors(control: FormControl | FormArray, errors: CustomValidationError[]): void {
    control.setErrors(this.toCustomValidationErrors(errors));
  }

  private toCustomValidationErrors(errors: CustomValidationError[]): ValidationErrors | null {
    if (errors.length === 0) {
      return null;
    }

    return { [FormValidationErrorKey.CustomValidationErrors]: errors };
  }

  /**
   * Removes empty values (null, undefined, and empty strings) from arrays and plain objects recursively.
   *
   * @param value - the value to clean up
   * @returns the cleaned value, or undefined if the value is empty
   */
  private cleanupValue(value: unknown): unknown {
    if (this.isEmptyValue(value)) {
      return undefined;
    }

    if (Array.isArray(value)) {
      return value
        .map((entry) => this.cleanupValue(entry))
        .filter((entry) => !this.isEmptyValue(entry));
    }

    if (!this.isPlainObject(value)) {
      return value;
    }

    const result: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      const cleaned = this.cleanupValue(entry);
      if (!this.isEmptyValue(cleaned)) {
        result[key] = cleaned;
      }
    }

    return result;
  }

  private isEmptyValue(value: unknown): boolean {
    return value === null || value === undefined || value === EmptyString;
  }

  // #endregion
}
