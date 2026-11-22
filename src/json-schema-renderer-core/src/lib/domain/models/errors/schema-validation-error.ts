import { type ErrorObject } from 'ajv';
import { JsonSchemaRendererCoreError } from './json-schema-renderer-core-error';

const ROOT_INSTANCE_PATH = '(root)';
const InvalidValueMessage = 'is invalid';
const ValidationErrorMessage = (
  schemaName: string,
  instancePath: string,
  message: string,
): string => `${schemaName} ${instancePath} ${message}`;

export class SchemaValidationError extends JsonSchemaRendererCoreError {
  constructor(message: string);
  constructor(schemaName: string, errors: ErrorObject[]);
  constructor(schemaNameOrMessage: string, errors?: ErrorObject[]) {
    super(
      errors === undefined
        ? schemaNameOrMessage
        : SchemaValidationError.format(schemaNameOrMessage, errors),
    );
    this.name = 'SchemaValidationError';
  }

  private static format(schemaName: string, errors: ErrorObject[]): string {
    return errors
      .map((error) => {
        const instancePath =
          error.instancePath.length > 0 ? error.instancePath : ROOT_INSTANCE_PATH;
        return ValidationErrorMessage(
          schemaName,
          instancePath,
          error.message ?? InvalidValueMessage,
        );
      })
      .join('\n');
  }
}
