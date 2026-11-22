import { JsonSchemaRendererCoreError } from './json-schema-renderer-core-error';
import { MissingControlError } from './missing-control-error';

describe('MissingControlErrorTests', () => {
  describe('constructor', () => {
    it('should prefix the message and expose the property id', () => {
      const error = new MissingControlError(
        'Control id "profile" was not found as a form control or form array.',
        'profile',
      );

      expect(error.message).toBe(
        '[json-schema-renderer] Control id "profile" was not found as a form control or form array.',
      );
      expect(error.propertyId).toBe('profile');
      expect(error.name).toBe('MissingControlError');
      expect(error).toBeInstanceOf(JsonSchemaRendererCoreError);
    });
  });
});
