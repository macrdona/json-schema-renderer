import { JsonSchemaPropertyError } from './json-schema-property-error';

export class JsonSchemaRefResolutionError extends JsonSchemaPropertyError {
  readonly $ref: string;

  constructor(message: string, propertyId: string, ref: string) {
    super(message, propertyId);
    this.name = 'JsonSchemaRefResolutionError';
    this.$ref = ref;
  }
}
