import { JsonSchemaType, TranslatableType } from '@macrdona/json-schema-renderer-core';
import { JsonSchemaRendererKitError } from '../errors';
import { requireTableColumns, resolveItemProperties } from './table-columns';

const translationKey = (translation: string) => ({
  type: TranslatableType.TranslationKey,
  translation,
});

describe('TableColumnsTests', () => {
  describe('resolveItemProperties', () => {
    it('should return undefined when items are missing', () => {
      const schema = { type: JsonSchemaType.Array };

      expect(resolveItemProperties(schema, schema)).toBeUndefined();
    });

    it('should return undefined when items is a tuple schema', () => {
      const schema = {
        type: JsonSchemaType.Array,
        items: [{ type: JsonSchemaType.String }],
      };

      expect(resolveItemProperties(schema, schema)).toBeUndefined();
    });

    it('should return the item properties when defined', () => {
      const properties = {
        item: { type: JsonSchemaType.String },
        quantity: { type: JsonSchemaType.Integer },
      };
      const schema = {
        type: JsonSchemaType.Array,
        items: { type: JsonSchemaType.Object, properties },
      };

      expect(resolveItemProperties(schema, schema)).toEqual(properties);
    });

    it('should resolve item properties through items $ref', () => {
      const properties = {
        item: { type: JsonSchemaType.String },
        quantity: { type: JsonSchemaType.Integer },
      };
      const rootSchema = {
        type: JsonSchemaType.Object,
        definitions: {
          lineItem: {
            type: JsonSchemaType.Object,
            properties,
          },
        },
        properties: {
          items: {
            type: JsonSchemaType.Array,
            items: { $ref: '#/definitions/lineItem' },
          },
        },
      };

      expect(resolveItemProperties(rootSchema.properties.items, rootSchema)).toEqual(properties);
    });
  });

  describe('requireTableColumns', () => {
    const schema = {
      type: JsonSchemaType.Array,
      items: {
        type: JsonSchemaType.Object,
        properties: {
          item: { type: JsonSchemaType.String },
          quantity: { type: JsonSchemaType.Integer },
        },
      },
    };

    it('should map UI column definitions onto schema properties', () => {
      const result = requireTableColumns(
        schema,
        schema,
        [
          { propertyId: 'quantity', label: translationKey('Qty') },
          { propertyId: 'item', label: translationKey('Item') },
        ],
        'editable-table',
      );

      expect(result).toEqual([
        {
          propertyId: 'quantity',
          label: translationKey('Qty'),
          schema: { type: JsonSchemaType.Integer },
        },
        {
          propertyId: 'item',
          label: translationKey('Item'),
          schema: { type: JsonSchemaType.String },
        },
      ]);
    });

    it('should resolve item and column schemas through $ref', () => {
      const rootSchema = {
        type: JsonSchemaType.Object,
        definitions: {
          lineItem: {
            type: JsonSchemaType.Object,
            properties: {
              item: { $ref: '#/definitions/itemName' },
              quantity: { type: JsonSchemaType.Integer },
            },
          },
          itemName: { type: JsonSchemaType.String },
        },
        properties: {
          items: {
            type: JsonSchemaType.Array,
            items: { $ref: '#/definitions/lineItem' },
          },
        },
      };

      const result = requireTableColumns(
        rootSchema.properties.items,
        rootSchema,
        [
          { propertyId: 'item', label: translationKey('Item') },
          { propertyId: 'quantity', label: translationKey('Qty') },
        ],
        'read-only-table',
      );

      expect(result).toEqual([
        {
          propertyId: 'item',
          label: translationKey('Item'),
          schema: { type: JsonSchemaType.String },
        },
        {
          propertyId: 'quantity',
          label: translationKey('Qty'),
          schema: { type: JsonSchemaType.Integer },
        },
      ]);
    });

    it('should throw when the schema defines no columns', () => {
      expect(() =>
        requireTableColumns({ type: JsonSchemaType.Array }, {}, [], 'read-only-table'),
      ).toThrow(JsonSchemaRendererKitError);
      expect(() =>
        requireTableColumns({ type: JsonSchemaType.Array }, {}, [], 'read-only-table'),
      ).toThrow(
        '[json-schema-renderer-kit] read-only-table requires at least one column defined on the array item properties in the schema.',
      );
    });

    it('should throw when UI options define no columns', () => {
      expect(() => requireTableColumns(schema, schema, [], 'editable-table')).toThrow(
        JsonSchemaRendererKitError,
      );
      expect(() => requireTableColumns(schema, schema, [], 'editable-table')).toThrow(
        '[json-schema-renderer-kit] editable-table requires at least one column defined in the UI schema options.',
      );
    });

    it('should throw when a UI column is missing from the schema', () => {
      expect(() =>
        requireTableColumns(
          schema,
          schema,
          [{ propertyId: 'missing', label: translationKey('Missing') }],
          'editable-table',
        ),
      ).toThrow(JsonSchemaRendererKitError);
      expect(() =>
        requireTableColumns(
          schema,
          schema,
          [{ propertyId: 'missing', label: translationKey('Missing') }],
          'editable-table',
        ),
      ).toThrow(
        '[json-schema-renderer-kit] editable-table column "missing" is not defined on the array item properties in the schema.',
      );
    });
  });
});
