import { JsonSchemaPropertyError } from './json-schema-property-error';
import { JsonSchemaRefResolutionError } from './json-schema-ref-resolution-error';

describe('JsonSchemaRefResolutionErrorTests', () => {
  describe('constructor', () => {
    it('should prefix the message and expose the property id and $ref', () => {
      const error = new JsonSchemaRefResolutionError(
        'Unable to resolve $ref: #/definitions/missing',
        'name',
        '#/definitions/missing',
      );

      expect(error.message).toBe(
        '[json-schema-renderer] Unable to resolve $ref: #/definitions/missing',
      );
      expect(error.propertyId).toBe('name');
      expect(error.$ref).toBe('#/definitions/missing');
      expect(error.name).toBe('JsonSchemaRefResolutionError');
      expect(error).toBeInstanceOf(JsonSchemaPropertyError);
    });
  });
});
