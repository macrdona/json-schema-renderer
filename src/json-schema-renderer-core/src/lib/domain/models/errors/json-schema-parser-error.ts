import { JsonSchemaPropertyError } from './json-schema-property-error';

export class JsonSchemaParserError extends JsonSchemaPropertyError {
  readonly type: unknown;

  constructor(message: string, propertyId: string, type: unknown) {
    super(message, propertyId);
    this.name = 'JsonSchemaParserError';
    this.type = type;
  }
}
