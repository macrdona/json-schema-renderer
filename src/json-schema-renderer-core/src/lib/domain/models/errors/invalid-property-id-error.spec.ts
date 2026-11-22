import { InvalidPropertyIdError } from './invalid-property-id-error';
import { JsonSchemaRendererCoreError } from './json-schema-renderer-core-error';

describe('InvalidPropertyIdErrorTests', () => {
  describe('constructor', () => {
    it('should prefix the message and expose the property id', () => {
      const error = new InvalidPropertyIdError('Property id "bad id" is invalid.', 'bad id');

      expect(error.message).toBe('[json-schema-renderer] Property id "bad id" is invalid.');
      expect(error.propertyId).toBe('bad id');
      expect(error.name).toBe('InvalidPropertyIdError');
      expect(error).toBeInstanceOf(JsonSchemaRendererCoreError);
    });
  });
});
