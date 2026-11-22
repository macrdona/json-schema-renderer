import { type ErrorObject } from 'ajv';
import { JsonSchemaRendererCoreError } from './json-schema-renderer-core-error';
import { SchemaValidationError } from './schema-validation-error';

describe('SchemaValidationErrorTests', () => {
  describe('constructor', () => {
    it('should format AJV errors into a user-facing message', () => {
      const errors = [
        {
          instancePath: '/controlId',
          message: 'must match pattern',
        },
        {
          instancePath: '',
          message: 'must have required property',
        },
      ] as ErrorObject[];

      const error = new SchemaValidationError('uiSchema', errors);

      expect(error.message).toBe(
        '[json-schema-renderer] uiSchema /controlId must match pattern\nuiSchema (root) must have required property',
      );
      expect(error.name).toBe('SchemaValidationError');
      expect(error).toBeInstanceOf(JsonSchemaRendererCoreError);
    });

    it('should use a fallback message when AJV omits one', () => {
      const errors = [{ instancePath: '/type', message: undefined }] as ErrorObject[];

      const error = new SchemaValidationError('jsonSchema', errors);

      expect(error.message).toBe('[json-schema-renderer] jsonSchema /type is invalid');
    });

    it('should accept a plain message', () => {
      const error = new SchemaValidationError('Failed to compile schema validators.');

      expect(error.message).toBe('[json-schema-renderer] Failed to compile schema validators.');
      expect(error.name).toBe('SchemaValidationError');
    });
  });
});
