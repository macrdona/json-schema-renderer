import { JsonSchemaType, SchemaUtils, TranslatableType } from '@macrdona/json-schema-renderer-core';
import { JsonSchemaRendererDemoError } from '../../errors/json-schema-renderer-demo-error';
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

      expect(resolveItemProperties(schema)).toBeUndefined();
    });

    it('should return undefined when items is a tuple schema', () => {
      const schema = {
        type: JsonSchemaType.Array,
        items: [{ type: JsonSchemaType.String }],
      };

      expect(resolveItemProperties(schema)).toBeUndefined();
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

      expect(resolveItemProperties(schema)).toEqual(properties);
    });

    it('should return item properties after the root schema is dereferenced', () => {
      const properties = {
        item: { type: JsonSchemaType.String },
        quantity: { type: JsonSchemaType.Integer },
      };
      const root = {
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
      const rootSchema = structuredClone(root);
      new SchemaUtils().dereferenceSchema(rootSchema);

      expect(resolveItemProperties(rootSchema.properties.items)).toEqual(properties);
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

    it('should resolve item and column schemas after the root schema is dereferenced', () => {
      const root = {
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
      const rootSchema = structuredClone(root);
      new SchemaUtils().dereferenceSchema(rootSchema);

      const result = requireTableColumns(
        rootSchema.properties.items,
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
        requireTableColumns({ type: JsonSchemaType.Array }, [], 'read-only-table'),
      ).toThrow(JsonSchemaRendererDemoError);
      expect(() =>
        requireTableColumns({ type: JsonSchemaType.Array }, [], 'read-only-table'),
      ).toThrow(
        '[json-schema-renderer-demo] read-only-table requires at least one column defined on the array item properties in the schema.',
      );
    });

    it('should throw when UI options define no columns', () => {
      expect(() => requireTableColumns(schema, [], 'editable-table')).toThrow(
        JsonSchemaRendererDemoError,
      );
      expect(() => requireTableColumns(schema, [], 'editable-table')).toThrow(
        '[json-schema-renderer-demo] editable-table requires at least one column defined in the UI schema options.',
      );
    });

    it('should throw when a UI column is missing from the schema', () => {
      expect(() =>
        requireTableColumns(
          schema,
          [{ propertyId: 'missing', label: translationKey('Missing') }],
          'editable-table',
        ),
      ).toThrow(JsonSchemaRendererDemoError);
      expect(() =>
        requireTableColumns(
          schema,
          [{ propertyId: 'missing', label: translationKey('Missing') }],
          'editable-table',
        ),
      ).toThrow(
        '[json-schema-renderer-demo] editable-table column "missing" is not defined on the array item properties in the schema.',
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

      expect(() => assertTableItemsSchema(schema, controlId, controlSelector)).not.toThrow();
    });

    it('should throw when array items are not objects', () => {
      const schema = {
        type: JsonSchemaType.Array,
        items: { type: JsonSchemaType.String },
      };

      expect(() => assertTableItemsSchema(schema, controlId, controlSelector)).toThrow(
        JsonSchemaRendererDemoError,
      );
      expect(() => assertTableItemsSchema(schema, controlId, controlSelector)).toThrow(
        `[json-schema-renderer-demo] Control "${controlId}" array items have schema type "${JsonSchemaType.String}" which is incompatible with [${JsonSchemaType.Object}].`,
      );
    });

    it('should include multi-type unions in the items error message', () => {
      const itemType = [JsonSchemaType.String, JsonSchemaType.Number];
      const schema = {
        type: JsonSchemaType.Array,
        items: { type: itemType },
      };

      expect(() => assertTableItemsSchema(schema, controlId, controlSelector)).toThrow(
        `[json-schema-renderer-demo] Control "${controlId}" array items have schema type "${String(itemType)}" which is incompatible with [${JsonSchemaType.Object}].`,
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

      expect(() => assertTableItemsSchema(schema, controlId, controlSelector)).toThrow(
        JsonSchemaRendererDemoError,
      );
      expect(() => assertTableItemsSchema(schema, controlId, controlSelector)).toThrow(
        '[json-schema-renderer-demo] editable-table column "tags" has unsupported type "array". Only string, number, integer, and boolean columns are supported.',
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
        assertTableItemsSchema(schema, controlId, controlSelector, ['item']),
      ).not.toThrow();
    });
  });
});
