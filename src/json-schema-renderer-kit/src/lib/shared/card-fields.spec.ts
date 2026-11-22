import { JsonSchemaType, TranslatableType } from '@macrdona/json-schema-renderer-core';
import { JsonSchemaRendererKitError } from '../errors';
import { assertCardFieldsSchema, requireCardFields, resolveObjectProperties } from './card-fields';
import type { CardFieldOption } from './option-readers';

describe('CardFieldsTests', () => {
  const translationKey = (translation: string) => ({
    type: TranslatableType.TranslationKey,
    translation,
  });

  const field = (propertyId: string, label: string): CardFieldOption => ({
    propertyId,
    label: translationKey(label),
  });

  describe('resolveObjectProperties', () => {
    it('should return object properties when the schema is an object', () => {
      const properties = {
        name: { type: JsonSchemaType.String },
        age: { type: JsonSchemaType.Integer },
      };

      expect(resolveObjectProperties({ type: JsonSchemaType.Object, properties }, {})).toEqual(
        properties,
      );
    });

    it('should return undefined for non-object schemas', () => {
      expect(resolveObjectProperties({ type: JsonSchemaType.String }, {})).toBeUndefined();
    });
  });

  describe('requireCardFields', () => {
    const schema = {
      type: JsonSchemaType.Object,
      properties: {
        name: { type: JsonSchemaType.String },
        age: { type: JsonSchemaType.Integer },
      },
    };

    it('should resolve fields from the schema and options', () => {
      const result = requireCardFields(
        schema,
        schema,
        [field('name', 'Name'), field('age', 'Age')],
        'read-only-card',
      );

      expect(result).toEqual([
        {
          propertyId: 'name',
          label: translationKey('Name'),
          monospace: false,
          multiline: false,
          span: null,
          schema: { type: JsonSchemaType.String },
        },
        {
          propertyId: 'age',
          label: translationKey('Age'),
          monospace: false,
          multiline: false,
          span: null,
          schema: { type: JsonSchemaType.Integer },
        },
      ]);
    });

    it('should throw when the control schema is not an object', () => {
      expect(() =>
        requireCardFields(
          { type: JsonSchemaType.String },
          {},
          [field('name', 'Name')],
          'read-only-card',
        ),
      ).toThrow(JsonSchemaRendererKitError);
      expect(() =>
        requireCardFields(
          { type: JsonSchemaType.String },
          {},
          [field('name', 'Name')],
          'read-only-card',
        ),
      ).toThrow(
        '[json-schema-renderer-kit] read-only-card requires at least one field defined on the object properties in the schema.',
      );
    });

    it('should throw when option fields are empty', () => {
      expect(() => requireCardFields(schema, schema, [], 'read-only-card')).toThrow(
        JsonSchemaRendererKitError,
      );
    });

    it('should throw when a field is missing from the schema', () => {
      expect(() =>
        requireCardFields(schema, schema, [field('missing', 'Missing')], 'read-only-card'),
      ).toThrow(JsonSchemaRendererKitError);
    });
  });

  describe('assertCardFieldsSchema', () => {
    it('should accept primitive field types', () => {
      const schema = {
        type: JsonSchemaType.Object,
        properties: {
          name: { type: JsonSchemaType.String },
          age: { type: JsonSchemaType.Integer },
        },
      };

      expect(() =>
        assertCardFieldsSchema(schema, schema, 'read-only-card', ['name', 'age']),
      ).not.toThrow();
    });

    it('should throw when a field has an unsupported type', () => {
      const schema = {
        type: JsonSchemaType.Object,
        properties: {
          tags: { type: JsonSchemaType.Array },
        },
      };

      expect(() => assertCardFieldsSchema(schema, schema, 'read-only-card', ['tags'])).toThrow(
        JsonSchemaRendererKitError,
      );
      expect(() => assertCardFieldsSchema(schema, schema, 'read-only-card', ['tags'])).toThrow(
        '[json-schema-renderer-kit] read-only-card field "tags" has unsupported type "array". Only string, number, integer, and boolean fields are supported.',
      );
    });

    it('should only validate the listed property ids', () => {
      const schema = {
        type: JsonSchemaType.Object,
        properties: {
          name: { type: JsonSchemaType.String },
          tags: { type: JsonSchemaType.Array },
        },
      };

      expect(() =>
        assertCardFieldsSchema(schema, schema, 'read-only-card', ['name']),
      ).not.toThrow();
    });
  });
});
