import { type ErrorObject } from 'ajv';
import { JsonSchemaRendererError } from './json-schema-renderer-error';

const ROOT_INSTANCE_PATH = '(root)';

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
        return `${schemaName} ${instancePath} ${error.message ?? 'is invalid'}`;
      })
      .join('\n');
  }
}
