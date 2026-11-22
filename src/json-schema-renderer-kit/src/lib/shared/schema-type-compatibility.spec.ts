import { JsonSchemaType } from '@macrdona/json-schema-renderer-core';
import { JsonSchemaRendererKitError } from '../errors';
import {
  assertCompatibleSchemaType,
  IncompatibleSchemaTypeMessage,
} from './schema-type-compatibility';

describe('SchemaTypeCompatibilityTests', () => {
  describe('assertCompatibleSchemaType', () => {
    it('should no-op when no compatible types are configured', () => {
      expect(() =>
        assertCompatibleSchemaType({ type: JsonSchemaType.String }, 'name', []),
      ).not.toThrow();
    });

    it('should accept a compatible schema type', () => {
      expect(() =>
        assertCompatibleSchemaType({ type: JsonSchemaType.String }, 'name', [
          JsonSchemaType.String,
          JsonSchemaType.Number,
        ]),
      ).not.toThrow();
    });

    it('should throw when the schema type is incompatible', () => {
      expect(() =>
        assertCompatibleSchemaType({ type: JsonSchemaType.Boolean }, 'name', [
          JsonSchemaType.String,
        ]),
      ).toThrow(JsonSchemaRendererKitError);
      expect(() =>
        assertCompatibleSchemaType({ type: JsonSchemaType.Boolean }, 'name', [
          JsonSchemaType.String,
        ]),
      ).toThrow(
        `[json-schema-renderer-kit] ${IncompatibleSchemaTypeMessage('name', JsonSchemaType.Boolean, [JsonSchemaType.String])}`,
      );
    });

    it('should throw when the schema type cannot be resolved', () => {
      expect(() => assertCompatibleSchemaType({}, 'name', [JsonSchemaType.String])).toThrow(
        JsonSchemaRendererKitError,
      );
      expect(() => assertCompatibleSchemaType({}, 'name', [JsonSchemaType.String])).toThrow(
        `[json-schema-renderer-kit] ${IncompatibleSchemaTypeMessage('name', String(undefined), [JsonSchemaType.String])}`,
      );
    });

    it('should include multi-type unions in the error message', () => {
      const schema = { type: [JsonSchemaType.String, JsonSchemaType.Number] };

      expect(() => assertCompatibleSchemaType(schema, 'name', [JsonSchemaType.Boolean])).toThrow(
        `[json-schema-renderer-kit] ${IncompatibleSchemaTypeMessage('name', String(schema.type), [JsonSchemaType.Boolean])}`,
      );
    });
  });
});
