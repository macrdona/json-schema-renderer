import { JsonSchemaRendererCoreError } from './json-schema-renderer-core-error';

export class InvalidPropertyIdError extends JsonSchemaRendererCoreError {
  readonly propertyId: string;

  constructor(message: string, propertyId: string) {
    super(message);
    this.name = 'InvalidPropertyIdError';
    this.propertyId = propertyId;
  }
}
