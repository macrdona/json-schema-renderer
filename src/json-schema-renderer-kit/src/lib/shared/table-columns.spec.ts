import {
  JsonSchemaRendererError,
  JsonSchemaType,
  TranslatableType,
} from '@macrdona/json-schema-renderer-core';
import { requireTableColumns, resolveItemProperties } from './table-columns';

const translationKey = (translation: string) => ({
  type: TranslatableType.TranslationKey,
  translation,
});

describe('TableColumnsTests', () => {
  describe('resolveItemProperties', () => {
    it('should return undefined when items are missing', () => {
      expect(resolveItemProperties({ type: JsonSchemaType.Array })).toBeUndefined();
    });

    it('should return undefined when items is a tuple schema', () => {
      expect(
        resolveItemProperties({
          type: JsonSchemaType.Array,
          items: [{ type: JsonSchemaType.String }],
        }),
      ).toBeUndefined();
    });

    it('should return the item properties when defined', () => {
      const properties = {
        item: { type: JsonSchemaType.String },
        quantity: { type: JsonSchemaType.Integer },
      };

      expect(
        resolveItemProperties({
          type: JsonSchemaType.Array,
          items: { type: JsonSchemaType.Object, properties },
        }),
      ).toEqual(properties);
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

    it('should throw when the schema defines no columns', () => {
      expect(() =>
        requireTableColumns({ type: JsonSchemaType.Array }, [], 'read-only-table'),
      ).toThrow(JsonSchemaRendererError);
      expect(() =>
        requireTableColumns({ type: JsonSchemaType.Array }, [], 'read-only-table'),
      ).toThrow(
        '[json-schema-renderer] read-only-table requires at least one column defined on the array item properties in the schema.',
      );
    });

    it('should throw when UI options define no columns', () => {
      expect(() => requireTableColumns(schema, [], 'editable-table')).toThrow(
        '[json-schema-renderer] editable-table requires at least one column defined in the UI schema options.',
      );
    });

    it('should throw when a UI column is missing from the schema', () => {
      expect(() =>
        requireTableColumns(
          schema,
          [{ propertyId: 'missing', label: translationKey('Missing') }],
          'editable-table',
        ),
      ).toThrow(
        '[json-schema-renderer] editable-table column "missing" is not defined on the array item properties in the schema.',
      );
    });
  });
});
