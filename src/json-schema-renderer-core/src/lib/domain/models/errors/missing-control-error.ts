import { JsonSchemaRendererCoreError } from './json-schema-renderer-core-error';

export class MissingControlError extends JsonSchemaRendererCoreError {
  readonly propertyId: string;

  constructor(message: string, propertyId: string) {
    super(message);
    this.name = 'MissingControlError';
    this.propertyId = propertyId;
  }
}
