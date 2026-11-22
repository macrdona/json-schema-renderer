import { JsonSchemaRendererCoreError } from './json-schema-renderer-core-error';

describe('JsonSchemaRendererCoreErrorTests', () => {
  describe('constructor', () => {
    test.each([
      { message: 'boom', expected: '[json-schema-renderer] boom' },
      { message: '', expected: '[json-schema-renderer] ' },
      { message: 'multi\nline', expected: '[json-schema-renderer] multi\nline' },
    ])(
      'should prefix the message with the library signature for "$message"',
      ({ message, expected }) => {
        const error = new JsonSchemaRendererCoreError(message);

        expect(error.message).toBe(expected);
      },
    );

    it('should set the error name', () => {
      const error = new JsonSchemaRendererCoreError('boom');

      expect(error.name).toBe('JsonSchemaRendererCoreError');
    });

    it('should be an instance of Error and JsonSchemaRendererCoreError', () => {
      const error = new JsonSchemaRendererCoreError('boom');

      expect(error).toBeInstanceOf(Error);
      expect(error).toBeInstanceOf(JsonSchemaRendererCoreError);
    });

    it('should be catchable with the prefixed message', () => {
      const act = (): never => {
        throw new JsonSchemaRendererCoreError('boom');
      };

      expect(act).toThrow('[json-schema-renderer] boom');
    });
  });
});
