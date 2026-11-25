import { type JsonSchema } from './json-schema';
import { type Translatable } from './translatable';

export class CustomValidationError {
  constructor(
    readonly type: string,
    readonly message: Translatable,
  ) {}
}

export interface ExternalValidationError {
  controlId: string;
  error: CustomValidationError;
}

export interface ExternalValidationErrors {
  errors: ExternalValidationError[];
}

/**
 * Arguments passed to a custom validator factory ({@link CustomValidatorToken.func}) when a form control or form array
 * is created.
 */
export interface CustomValidatorArgs {
  /** The dereferenced schema of the property being validated. */
  schema: JsonSchema;
  /** The dereferenced root data schema of the form. */
  rootSchema: JsonSchema;
  /** The property identifier of the control, without array index segments. */
  propertyId: string;
}

/**
 * Validates a control value. Custom validator factories receive {@link CustomValidatorArgs} (`schema`, `rootSchema`,
 * and `propertyId`) and return this function.
 *
 * @param value - the current form control or form array value
 * @returns a {@link CustomValidationError} when the value is invalid, or null when it is valid
 */
export type CustomValidatorFn = (value: unknown) => CustomValidationError | null;

export interface CustomValidatorToken {
  readonly validatorName: string;
  /**
   * Creates a {@link CustomValidatorFn} for a property from {@link CustomValidatorArgs}.
   *
   * @param args - the schema, root schema, and property identifier of the control being validated
   * @returns the validator applied to the control value
   */
  readonly func: (args: CustomValidatorArgs) => CustomValidatorFn;
}

export interface FormSubmitControlError {
  controlId: string;
  error: CustomValidationError;
}
