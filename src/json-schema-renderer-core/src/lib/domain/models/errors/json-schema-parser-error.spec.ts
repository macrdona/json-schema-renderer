import { JsonSchemaParserError } from './json-schema-parser-error';
import { JsonSchemaPropertyError } from './json-schema-property-error';

describe('JsonSchemaParserErrorTests', () => {
  describe('constructor', () => {
    it('should prefix the message and expose the property id and type', () => {
      const error = new JsonSchemaParserError(
        'Unable to parse value as string.',
        'firstName',
        'string',
      );

      expect(error.message).toBe('[json-schema-renderer] Unable to parse value as string.');
      expect(error.propertyId).toBe('firstName');
      expect(error.type).toBe('string');
      expect(error.name).toBe('JsonSchemaParserError');
      expect(error).toBeInstanceOf(JsonSchemaPropertyError);
    });
  });
});
