import { JsonSchemaRendererError } from './json-schema-renderer-error';

describe('JsonSchemaRendererErrorTests', () => {
  describe('constructor', () => {
    test.each([
      { message: 'boom', expected: '[json-schema-renderer] boom' },
      { message: '', expected: '[json-schema-renderer] ' },
      { message: 'multi\nline', expected: '[json-schema-renderer] multi\nline' },
    ])(
      'should prefix the message with the library signature for "$message"',
      ({ message, expected }) => {
        const error = new JsonSchemaRendererError(message);

        expect(error.message).toBe(expected);
      },
    );

    it('should set the error name', () => {
      const error = new JsonSchemaRendererError('boom');

      expect(error.name).toBe('JsonSchemaRendererError');
    });

    it('should be an instance of Error and JsonSchemaRendererError', () => {
      const error = new JsonSchemaRendererError('boom');

      expect(error).toBeInstanceOf(Error);
      expect(error).toBeInstanceOf(JsonSchemaRendererError);
    });

    it('should be catchable with the prefixed message', () => {
      const act = (): never => {
        throw new JsonSchemaRendererError('boom');
      };

      expect(act).toThrow('[json-schema-renderer] boom');
    });
  });
});
