import { JsonSchemaRendererKitError } from './json-schema-renderer-kit-error';

describe('JsonSchemaRendererKitErrorTests', () => {
  describe('constructor', () => {
    test.each([
      { message: 'boom', expected: '[json-schema-renderer-kit] boom' },
      { message: '', expected: '[json-schema-renderer-kit] ' },
      { message: 'multi\nline', expected: '[json-schema-renderer-kit] multi\nline' },
    ])(
      'should prefix the message with the library signature for "$message"',
      ({ message, expected }) => {
        const error = new JsonSchemaRendererKitError(message);

        expect(error.message).toBe(expected);
      },
    );

    it('should set the error name', () => {
      const error = new JsonSchemaRendererKitError('boom');

      expect(error.name).toBe('JsonSchemaRendererKitError');
    });

    it('should be an instance of Error and JsonSchemaRendererKitError', () => {
      const error = new JsonSchemaRendererKitError('boom');

      expect(error).toBeInstanceOf(Error);
      expect(error).toBeInstanceOf(JsonSchemaRendererKitError);
    });

    it('should be catchable with the prefixed message', () => {
      const act = (): never => {
        throw new JsonSchemaRendererKitError('boom');
      };

      expect(act).toThrow(JsonSchemaRendererKitError);
      expect(act).toThrow('[json-schema-renderer-kit] boom');
    });
  });
});
