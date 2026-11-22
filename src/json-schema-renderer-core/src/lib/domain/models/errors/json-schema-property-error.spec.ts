import { JsonSchemaPropertyError } from './json-schema-property-error';
import { JsonSchemaRendererCoreError } from './json-schema-renderer-core-error';

describe('JsonSchemaPropertyErrorTests', () => {
  describe('constructor', () => {
    it('should prefix the message and expose the property id', () => {
      const error = new JsonSchemaPropertyError(
        'Array schema items must be a single schema.',
        'items',
      );

      expect(error.message).toBe(
        '[json-schema-renderer] Array schema items must be a single schema.',
      );
      expect(error.propertyId).toBe('items');
      expect(error.name).toBe('JsonSchemaPropertyError');
      expect(error).toBeInstanceOf(JsonSchemaRendererCoreError);
    });
  });
});
