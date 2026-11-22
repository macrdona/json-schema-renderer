import { JsonSchemaPropertyError } from './json-schema-property-error';
import { JsonSchemaTypeError } from './json-schema-type-error';

describe('JsonSchemaTypeErrorTests', () => {
  describe('constructor', () => {
    it('should prefix the message and expose the property id and type', () => {
      const error = new JsonSchemaTypeError('Property type cannot be null.', 'status', 'null');

      expect(error.message).toBe('[json-schema-renderer] Property type cannot be null.');
      expect(error.propertyId).toBe('status');
      expect(error.type).toBe('null');
      expect(error.name).toBe('JsonSchemaTypeError');
      expect(error).toBeInstanceOf(JsonSchemaPropertyError);
    });
  });
});
