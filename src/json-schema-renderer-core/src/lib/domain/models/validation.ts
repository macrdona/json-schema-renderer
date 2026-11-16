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

export type CustomValidatorFn = (
  value: unknown,
  context?: Readonly<Record<string, unknown>>,
) => CustomValidationError | null;

export type CustomValidatorToken = ((args: CustomValidatorArgs) => CustomValidatorFn) & {
  readonly validatorName: string;
};

export interface FormSubmitControlError {
  controlId: string;
  error: CustomValidationError;
}
