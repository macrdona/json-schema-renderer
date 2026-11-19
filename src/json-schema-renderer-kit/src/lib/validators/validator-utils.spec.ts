import { JsonSchema, JsonSchemaType } from '@macrdona/json-schema-renderer-core';
import { describe, expect, test } from 'vitest';
import { isRequiredProperty, resolveParentPropertySchema } from './validator-utils';

describe('ValidatorUtilsTests', () => {
  const itemSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    required: ['name'],
    properties: {
      name: { type: JsonSchemaType.String },
      quantity: { type: JsonSchemaType.Integer },
    },
  };

  const rootSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    required: ['tags', 'items'],
    properties: {
      tags: {
        type: JsonSchemaType.Array,
        items: { type: JsonSchemaType.String },
      },
      items: {
        type: JsonSchemaType.Array,
        items: itemSchema,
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

  describe('resolveParentPropertySchema', () => {
    it('should return the root schema for a top-level property', () => {
      expect(resolveParentPropertySchema(rootSchema, 'tags')).toEqual(rootSchema);
    });

    it('should return the nested object schema for an object property', () => {
      expect(resolveParentPropertySchema(rootSchema, 'profile.city')).toEqual({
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
        expect(resolveParentPropertySchema(rootSchema, propertyId)).toEqual(itemSchema);
      },
    );

    test.each([{ propertyId: 'tags' }, { propertyId: 'tags.0' }])(
      'should return the root schema for "$propertyId"',
      ({ propertyId }) => {
        expect(resolveParentPropertySchema(rootSchema, propertyId)).toEqual(rootSchema);
      },
    );

    test.each([
      { propertyId: '' },
      { propertyId: 'missing.name' },
      { propertyId: 'items.0.missing.nested' },
      { propertyId: 'profile.' },
      { propertyId: '.profile' },
    ])('should return null when "$propertyId" cannot be resolved', ({ propertyId }) => {
      expect(resolveParentPropertySchema(rootSchema, propertyId)).toBeNull();
    });
  });

  describe('isRequiredProperty', () => {
    test.each([{ propertyId: 'items.name' }, { propertyId: 'items.0.name' }])(
      'should treat "$propertyId" as required when the item schema lists the field',
      ({ propertyId }) => {
        expect(isRequiredProperty(rootSchema, propertyId)).toBe(true);
      },
    );

    test.each([{ propertyId: 'items.quantity' }, { propertyId: 'items.0.quantity' }])(
      'should treat "$propertyId" as optional when the item schema omits the field',
      ({ propertyId }) => {
        expect(isRequiredProperty(rootSchema, propertyId)).toBe(false);
      },
    );

    test.each([{ propertyId: 'tags' }, { propertyId: 'tags.0' }])(
      'should treat "$propertyId" as required when the array is listed as required',
      ({ propertyId }) => {
        expect(isRequiredProperty(rootSchema, propertyId)).toBe(true);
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

      expect(isRequiredProperty(optionalTagsSchema, 'tags.0')).toBe(false);
    });

    it('should treat a nested object field as required from the parent required list', () => {
      expect(isRequiredProperty(rootSchema, 'profile.city')).toBe(true);
    });

    test.each([{ propertyId: '' }, { propertyId: 'missing.name' }, { propertyId: 'profile.' }])(
      'should return false when "$propertyId" cannot be resolved',
      ({ propertyId }) => {
        expect(isRequiredProperty(rootSchema, propertyId)).toBe(false);
      },
    );
  });
});
