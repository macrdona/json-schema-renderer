import { JsonSchema, JsonSchemaType } from '@macrdona/json-schema-renderer-core';
import { describe, expect, test } from 'vitest';
import { isRequiredProperty, resolveParentPropertySchema } from './validator-utils';

function createItemSchema(): JsonSchema {
  return {
    type: JsonSchemaType.Object,
    required: ['name'],
    properties: {
      name: { type: JsonSchemaType.String },
      quantity: { type: JsonSchemaType.Integer },
    },
  };
}

function createRootSchema(): JsonSchema {
  return {
    type: JsonSchemaType.Object,
    required: ['tags', 'items'],
    properties: {
      tags: {
        type: JsonSchemaType.Array,
        items: { type: JsonSchemaType.String },
      },
      items: {
        type: JsonSchemaType.Array,
        items: createItemSchema(),
      },
      profile: {
        type: JsonSchemaType.Object,
        required: ['city'],
        properties: {
          city: { type: JsonSchemaType.String },
        },
      },
    },
  };
}

describe('ValidatorUtilsTests', () => {
  describe('resolveParentPropertySchema', () => {
    it('should return the root schema for a top-level property', () => {
      const rootSchema = createRootSchema();

      const result = resolveParentPropertySchema(rootSchema, 'tags');

      expect(result).toEqual(rootSchema);
    });

    it('should return the nested object schema for an object property', () => {
      const rootSchema = createRootSchema();

      const result = resolveParentPropertySchema(rootSchema, 'profile.city');

      expect(result).toEqual({
        type: JsonSchemaType.Object,
        required: ['city'],
        properties: {
          city: { type: JsonSchemaType.String },
        },
      });
    });

    test.each([{ propertyId: 'items.name' }, { propertyId: 'items.0.name' }])(
      'should return the array item schema for "$propertyId"',
      ({ propertyId }) => {
        const itemSchema = createItemSchema();
        const rootSchema = createRootSchema();

        const result = resolveParentPropertySchema(rootSchema, propertyId);

        expect(result).toEqual(itemSchema);
      },
    );

    test.each([{ propertyId: 'tags' }, { propertyId: 'tags.0' }])(
      'should return the root schema for "$propertyId"',
      ({ propertyId }) => {
        const rootSchema = createRootSchema();

        const result = resolveParentPropertySchema(rootSchema, propertyId);

        expect(result).toEqual(rootSchema);
      },
    );

    test.each([
      { propertyId: '' },
      { propertyId: 'missing.name' },
      { propertyId: 'items.0.missing.nested' },
      { propertyId: 'profile.' },
      { propertyId: '.profile' },
      { propertyId: '0.name' },
      { propertyId: 'items.01.name' },
    ])('should return null when "$propertyId" cannot be resolved', ({ propertyId }) => {
      const rootSchema = createRootSchema();

      const result = resolveParentPropertySchema(rootSchema, propertyId);

      expect(result).toBeNull();
    });
  });

  describe('isRequiredProperty', () => {
    test.each([{ propertyId: 'items.name' }, { propertyId: 'items.0.name' }])(
      'should treat "$propertyId" as required when the item schema lists the field',
      ({ propertyId }) => {
        const rootSchema = createRootSchema();

        const result = isRequiredProperty(rootSchema, propertyId);

        expect(result).toBe(true);
      },
    );

    test.each([{ propertyId: 'items.quantity' }, { propertyId: 'items.0.quantity' }])(
      'should treat "$propertyId" as optional when the item schema omits the field',
      ({ propertyId }) => {
        const rootSchema = createRootSchema();

        const result = isRequiredProperty(rootSchema, propertyId);

        expect(result).toBe(false);
      },
    );

    test.each([{ propertyId: 'tags' }, { propertyId: 'tags.0' }])(
      'should treat "$propertyId" as required when the array is listed as required',
      ({ propertyId }) => {
        const rootSchema = createRootSchema();

        const result = isRequiredProperty(rootSchema, propertyId);

        expect(result).toBe(true);
      },
    );

    it('should not treat an indexed primitive array item as required when the array is optional', () => {
      const optionalTagsSchema: JsonSchema = {
        type: JsonSchemaType.Object,
        properties: {
          tags: {
            type: JsonSchemaType.Array,
            items: { type: JsonSchemaType.String },
          },
        },
      };

      const result = isRequiredProperty(optionalTagsSchema, 'tags.0');

      expect(result).toBe(false);
    });

    it('should treat a nested object field as required from the parent required list', () => {
      const rootSchema = createRootSchema();

      const result = isRequiredProperty(rootSchema, 'profile.city');

      expect(result).toBe(true);
    });

    test.each([
      { propertyId: '' },
      { propertyId: 'missing.name' },
      { propertyId: 'profile.' },
      { propertyId: '0.name' },
      { propertyId: 'items.01.name' },
    ])('should return false when "$propertyId" cannot be resolved', ({ propertyId }) => {
      const rootSchema = createRootSchema();

      const result = isRequiredProperty(rootSchema, propertyId);

      expect(result).toBe(false);
    });
  });
});
