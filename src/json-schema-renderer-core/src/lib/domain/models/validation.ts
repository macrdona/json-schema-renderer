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

export interface CustomValidatorArgs {
  schema: JsonSchema;
  rootSchema: JsonSchema;
  propertyId: string;
}

export type CustomValidatorFn = (value: unknown) => CustomValidationError | null;

export interface CustomValidatorToken {
  readonly validatorName: string;
  readonly func: (args: CustomValidatorArgs) => CustomValidatorFn;
}

export interface FormSubmitControlError {
  controlId: string;
  error: CustomValidationError;
}
