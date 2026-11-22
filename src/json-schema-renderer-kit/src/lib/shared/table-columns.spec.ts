import { JsonSchemaType, TranslatableType } from '@macrdona/json-schema-renderer-core';
import { JsonSchemaRendererKitError } from '../errors';
import {
  assertTableItemsSchema,
  requireTableColumns,
  resolveItemProperties,
  TableColumnAlign,
} from './table-columns';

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
          align: TableColumnAlign.End,
        },
        {
          propertyId: 'item',
          label: translationKey('Item'),
          schema: { type: JsonSchemaType.String },
          align: TableColumnAlign.Start,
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
          align: TableColumnAlign.Start,
        },
        {
          propertyId: 'quantity',
          label: translationKey('Qty'),
          schema: { type: JsonSchemaType.Integer },
          align: TableColumnAlign.End,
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

  describe('assertTableItemsSchema', () => {
    const controlId = 'items';
    const controlSelector = 'editable-table';

    it('should accept object item properties with supported types', () => {
      const schema = {
        type: JsonSchemaType.Array,
        items: {
          type: JsonSchemaType.Object,
          properties: {
            item: { type: JsonSchemaType.String },
            quantity: { type: JsonSchemaType.Integer },
            active: { type: JsonSchemaType.Boolean },
          },
        },
      };

      expect(() =>
        assertTableItemsSchema(schema, schema, controlId, controlSelector),
      ).not.toThrow();
    });

    it('should throw when array items are not objects', () => {
      const schema = {
        type: JsonSchemaType.Array,
        items: { type: JsonSchemaType.String },
      };

      expect(() => assertTableItemsSchema(schema, schema, controlId, controlSelector)).toThrow(
        JsonSchemaRendererKitError,
      );
      expect(() => assertTableItemsSchema(schema, schema, controlId, controlSelector)).toThrow(
        `[json-schema-renderer-kit] Control "${controlId}" array items have schema type "${JsonSchemaType.String}" which is incompatible with [${JsonSchemaType.Object}].`,
      );
    });

    it('should include multi-type unions in the items error message', () => {
      const itemType = [JsonSchemaType.String, JsonSchemaType.Number];
      const schema = {
        type: JsonSchemaType.Array,
        items: { type: itemType },
      };

      expect(() => assertTableItemsSchema(schema, schema, controlId, controlSelector)).toThrow(
        `[json-schema-renderer-kit] Control "${controlId}" array items have schema type "${String(itemType)}" which is incompatible with [${JsonSchemaType.Object}].`,
      );
    });

    it('should throw when an object property has an unsupported type', () => {
      const schema = {
        type: JsonSchemaType.Array,
        items: {
          type: JsonSchemaType.Object,
          properties: {
            tags: { type: JsonSchemaType.Array },
          },
        },
      };

      expect(() => assertTableItemsSchema(schema, schema, controlId, controlSelector)).toThrow(
        JsonSchemaRendererKitError,
      );
      expect(() => assertTableItemsSchema(schema, schema, controlId, controlSelector)).toThrow(
        '[json-schema-renderer-kit] editable-table column "tags" has unsupported type "array". Only string, number, integer, and boolean columns are supported.',
      );
    });

    it('should only validate the listed property ids', () => {
      const schema = {
        type: JsonSchemaType.Array,
        items: {
          type: JsonSchemaType.Object,
          properties: {
            item: { type: JsonSchemaType.String },
            tags: { type: JsonSchemaType.Array },
          },
        },
      };

      expect(() =>
        assertTableItemsSchema(schema, schema, controlId, controlSelector, ['item']),
      ).not.toThrow();
    });
  });
});
