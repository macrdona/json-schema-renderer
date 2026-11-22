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

  hasControl(controlId: string): boolean {
    if (!this.schemaUtils.isValidIndexedPropertyId(controlId)) {
      throw new InvalidPropertyIdError(InvalidControlIdMessage(controlId), controlId);
    }
    const control = this.getForm().get(controlId);
    return control instanceof FormControl || control instanceof FormArray;
  }

  isFormControl(controlId: string): boolean {
    if (!this.hasControl(controlId)) {
      return false;
    }

    return this.getForm().get(controlId) instanceof FormControl;
  }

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

  getValue(controlId: string): unknown {
    const control = this.getControl(controlId);
    if (control.disabled) {
      return control instanceof FormArray ? [] : null;
    }

    return control.value;
  }

  valueChanges(controlId: string): Observable<unknown> {
    return this.getControl(controlId).valueChanges as Observable<unknown>;
  }

  statusChanges(controlId: string): Observable<FormControlStatus> {
    return this.getControl(controlId).statusChanges;
  }

  events(controlId: string): Observable<unknown> {
    return this.getControl(controlId).events as Observable<unknown>;
  }

  formSubmittedEvents(): Observable<FormSubmittedEvent> {
    return this.formSubmittedSubject.asObservable();
  }

  isInvalid(controlId: string): boolean {
    return this.getControl(controlId).invalid;
  }

  isTouched(controlId: string): boolean {
    return this.getControl(controlId).touched;
  }

  isDirty(controlId: string): boolean {
    return this.getControl(controlId).dirty;
  }

  isDisabled(controlId: string): boolean {
    return this.getControl(controlId).disabled;
  }

  getStatus(controlId: string): FormControlStatus {
    return this.getControl(controlId).status;
  }

  getForm(): FormGroup {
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

  updateValue(controlId: string, value: unknown): void {
    const rootSchema = this.getRootDataSchema();
    const control = this.getFormControl(controlId);
    const parsed = this.parsePropertyValue(rootSchema, controlId, value);
    control.setValue(parsed);
  }

  clearValue(controlId: string): void {
    const control = this.getControl(controlId);
    if (control instanceof FormArray) {
      control.clear();
      return;
    }

    control.setValue(null);
  }

  disable(controlId: string, onlySelf = false): void {
    this.getControl(controlId).disable({ onlySelf });
  }

  enable(controlId: string, onlySelf = false): void {
    this.getControl(controlId).enable({ onlySelf });
  }

  markAsDirty(controlId: string, onlySelf = false): void {
    this.getControl(controlId).markAsDirty({ onlySelf });
  }

  markAsPristine(controlId: string, onlySelf = false): void {
    this.getControl(controlId).markAsPristine({ onlySelf });
  }

  markAsTouched(controlId: string, onlySelf = false): void {
    this.getControl(controlId).markAsTouched({ onlySelf });
  }

  markAsUntouched(controlId: string, onlySelf = false): void {
    this.getControl(controlId).markAsUntouched({ onlySelf });
  }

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

  getErrors(controlId: string): CustomValidationError[] {
    return this.readCustomErrors(this.getControl(controlId).errors);
  }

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

  private updateControlValueAndValidity(control: FormControl | FormArray): void {
    const existingErrors = this.readCustomErrors(control.errors);
    control.updateValueAndValidity({
      onlySelf: true,
      emitEvent: false,
    });
    this.restoreCustomErrors(control, existingErrors);
  }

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
