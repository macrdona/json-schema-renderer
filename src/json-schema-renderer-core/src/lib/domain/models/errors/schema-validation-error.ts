import { type ErrorObject } from 'ajv';
import { JsonSchemaRendererError } from './json-schema-renderer-error';

const ROOT_INSTANCE_PATH = '(root)';
const InvalidValueMessage = 'is invalid';
const ValidationErrorMessage = (
  schemaName: string,
  instancePath: string,
  message: string,
): string => `${schemaName} ${instancePath} ${message}`;

export class SchemaValidationError extends JsonSchemaRendererError {
  constructor(schemaName: string, errors: ErrorObject[]) {
    super(SchemaValidationError.format(schemaName, errors));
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
