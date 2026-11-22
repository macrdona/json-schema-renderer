import { JsonSchemaRendererCoreError } from './json-schema-renderer-core-error';

export class JsonSchemaPropertyError extends JsonSchemaRendererCoreError {
  readonly propertyId: string;

  constructor(message: string, propertyId: string) {
    super(message);
    this.name = 'JsonSchemaPropertyError';
    this.propertyId = propertyId;
  }
}
