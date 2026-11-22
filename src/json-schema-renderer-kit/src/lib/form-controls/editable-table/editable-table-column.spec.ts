import { JsonSchemaType, TranslatableType } from '@macrdona/json-schema-renderer-core';
import { JsonSchemaRendererKitError } from '../../errors';
import { ValidationFormat } from '../../validators/validation-format';
import { TextInputType } from '../text-input/text-input-type';
import { TableColumnAlign } from '../../shared';
import {
  CheckboxColumnWidth,
  createEmptyRow,
  EditableTableColumnKind,
  NumberColumnWidth,
  resolveEditableTableColumns,
} from './editable-table-column';

const translationKey = (translation: string) => ({
  type: TranslatableType.TranslationKey,
  translation,
});

describe('EditableTableColumnTests', () => {
  describe('resolveEditableTableColumns', () => {
    const schema = {
      type: JsonSchemaType.Array,
      items: {
        type: JsonSchemaType.Object,
        properties: {
          item: { type: JsonSchemaType.String },
          quantity: { type: [JsonSchemaType.Integer, JsonSchemaType.Null] },
          email: { type: JsonSchemaType.String, format: ValidationFormat.Email },
          website: { type: JsonSchemaType.String, format: ValidationFormat.Url },
          price: { type: JsonSchemaType.Number, multipleOf: 0.5 },
          supplier: {
            type: JsonSchemaType.String,
            enum: ['acme', 'globex'],
          },
          active: { type: JsonSchemaType.Boolean },
          meta: { type: JsonSchemaType.Object },
          tags: { type: JsonSchemaType.Array },
        },
        required: ['item', 'supplier'],
      },
    };

    it('should resolve string, number, integer, select, and boolean columns', () => {
      const result = resolveEditableTableColumns(schema, schema, [
        { propertyId: 'item', label: translationKey('Item') },
        { propertyId: 'quantity', label: translationKey('Qty') },
        { propertyId: 'email', label: translationKey('Email') },
        { propertyId: 'website', label: translationKey('Website') },
        { propertyId: 'price', label: translationKey('Price') },
        { propertyId: 'supplier', label: translationKey('Supplier') },
        { propertyId: 'active', label: translationKey('Active') },
      ]);

      expect(result).toEqual([
        {
          propertyId: 'item',
          label: translationKey('Item'),
          kind: EditableTableColumnKind.Text,
          inputType: TextInputType.Text,
          step: null,
          choices: [],
          required: true,
          emptyValue: '',
          align: TableColumnAlign.Start,
          width: null,
        },
        {
          propertyId: 'quantity',
          label: translationKey('Qty'),
          kind: EditableTableColumnKind.Number,
          inputType: TextInputType.Number,
          step: '1',
          choices: [],
          required: false,
          emptyValue: null,
          align: TableColumnAlign.End,
          width: NumberColumnWidth,
        },
        {
          propertyId: 'email',
          label: translationKey('Email'),
          kind: EditableTableColumnKind.Text,
          inputType: TextInputType.Email,
          step: null,
          choices: [],
          required: false,
          emptyValue: '',
          align: TableColumnAlign.Start,
          width: null,
        },
        {
          propertyId: 'website',
          label: translationKey('Website'),
          kind: EditableTableColumnKind.Text,
          inputType: TextInputType.Url,
          step: null,
          choices: [],
          required: false,
          emptyValue: '',
          align: TableColumnAlign.Start,
          width: null,
        },
        {
          propertyId: 'price',
          label: translationKey('Price'),
          kind: EditableTableColumnKind.Number,
          inputType: TextInputType.Number,
          step: '0.5',
          choices: [],
          required: false,
          emptyValue: undefined,
          align: TableColumnAlign.End,
          width: NumberColumnWidth,
        },
        {
          propertyId: 'supplier',
          label: translationKey('Supplier'),
          kind: EditableTableColumnKind.Select,
          inputType: TextInputType.Text,
          step: null,
          choices: [
            { value: 'acme', label: translationKey('acme') },
            { value: 'globex', label: translationKey('globex') },
          ],
          required: true,
          emptyValue: '',
          align: TableColumnAlign.Start,
          width: null,
        },
        {
          propertyId: 'active',
          label: translationKey('Active'),
          kind: EditableTableColumnKind.Checkbox,
          inputType: TextInputType.Text,
          step: null,
          choices: [],
          required: false,
          emptyValue: false,
          align: TableColumnAlign.Center,
          width: CheckboxColumnWidth,
        },
      ]);
    });

    it('should prefer UI schema choices for select columns', () => {
      const choices = [
        { value: 'acme', label: translationKey('Acme') },
        { value: 'globex', label: translationKey('Globex') },
      ];

      const result = resolveEditableTableColumns(schema, schema, [
        { propertyId: 'supplier', label: translationKey('Supplier'), choices },
      ]);

      expect(result[0]?.kind).toBe(EditableTableColumnKind.Select);
      expect(result[0]?.choices).toEqual(choices);
    });

    it('should resolve nullable enum columns as select choices without null', () => {
      const nullableEnumSchema = {
        type: JsonSchemaType.Array,
        items: {
          type: JsonSchemaType.Object,
          properties: {
            supplier: {
              type: [JsonSchemaType.String, JsonSchemaType.Null],
              enum: ['acme', 'globex', null],
            },
          },
        },
      };

      const result = resolveEditableTableColumns(nullableEnumSchema, nullableEnumSchema, [
        { propertyId: 'supplier', label: translationKey('Supplier') },
      ]);

      expect(result[0]?.kind).toBe(EditableTableColumnKind.Select);
      expect(result[0]?.choices).toEqual([
        { value: 'acme', label: translationKey('acme') },
        { value: 'globex', label: translationKey('globex') },
      ]);
    });

    it('should resolve item and column schemas through $ref', () => {
      const rootSchema = {
        type: JsonSchemaType.Object,
        definitions: {
          lineItem: {
            type: JsonSchemaType.Object,
            required: ['supplier'],
            properties: {
              supplier: { $ref: '#/definitions/supplier' },
              quantity: { type: JsonSchemaType.Integer },
            },
          },
          supplier: {
            type: JsonSchemaType.String,
            enum: ['acme', 'globex'],
          },
        },
        properties: {
          items: {
            type: JsonSchemaType.Array,
            items: { $ref: '#/definitions/lineItem' },
          },
        },
      };

      const result = resolveEditableTableColumns(rootSchema.properties.items, rootSchema, [
        { propertyId: 'supplier', label: translationKey('Supplier') },
        { propertyId: 'quantity', label: translationKey('Qty') },
      ]);

      expect(result).toEqual([
        {
          propertyId: 'supplier',
          label: translationKey('Supplier'),
          kind: EditableTableColumnKind.Select,
          inputType: TextInputType.Text,
          step: null,
          choices: [
            { value: 'acme', label: translationKey('acme') },
            { value: 'globex', label: translationKey('globex') },
          ],
          required: true,
          emptyValue: '',
          align: TableColumnAlign.Start,
          width: null,
        },
        {
          propertyId: 'quantity',
          label: translationKey('Qty'),
          kind: EditableTableColumnKind.Number,
          inputType: TextInputType.Number,
          step: '1',
          choices: [],
          required: false,
          emptyValue: undefined,
          align: TableColumnAlign.End,
          width: NumberColumnWidth,
        },
      ]);
    });

    it('should use schema defaults for empty values', () => {
      const defaultSchema = {
        type: JsonSchemaType.Array,
        items: {
          type: JsonSchemaType.Object,
          properties: {
            quantity: { type: JsonSchemaType.Integer, default: 1 },
          },
        },
      };

      const result = resolveEditableTableColumns(defaultSchema, defaultSchema, [
        { propertyId: 'quantity', label: translationKey('Qty') },
      ]);

      expect(result[0]?.emptyValue).toBe(1);
    });

    it('should use step any for number columns without multipleOf', () => {
      const amountSchema = {
        type: JsonSchemaType.Array,
        items: {
          type: JsonSchemaType.Object,
          properties: {
            amount: { type: JsonSchemaType.Number },
          },
        },
      };

      const result = resolveEditableTableColumns(amountSchema, amountSchema, [
        { propertyId: 'amount', label: translationKey('Amount') },
      ]);

      expect(result[0]?.step).toBe('any');
    });

    test.each([
      { propertyId: 'meta', type: 'object' },
      { propertyId: 'tags', type: 'array' },
    ])('should reject $type columns', ({ propertyId, type }) => {
      expect(() =>
        resolveEditableTableColumns(schema, schema, [
          { propertyId, label: translationKey(propertyId) },
        ]),
      ).toThrow(JsonSchemaRendererKitError);
      expect(() =>
        resolveEditableTableColumns(schema, schema, [
          { propertyId, label: translationKey(propertyId) },
        ]),
      ).toThrow(
        `[json-schema-renderer-kit] editable-table column "${propertyId}" has unsupported type "${type}". Only string, number, integer, and boolean columns are supported.`,
      );
    });
  });

  describe('createEmptyRow', () => {
    it('should seed each column with its empty value', () => {
      const row = createEmptyRow([
        {
          propertyId: 'item',
          label: translationKey('Item'),
          kind: EditableTableColumnKind.Text,
          inputType: TextInputType.Text,
          step: null,
          choices: [],
          required: true,
          emptyValue: '',
          align: TableColumnAlign.Start,
          width: null,
        },
        {
          propertyId: 'quantity',
          label: translationKey('Qty'),
          kind: EditableTableColumnKind.Number,
          inputType: TextInputType.Number,
          step: '1',
          choices: [],
          required: false,
          emptyValue: null,
          align: TableColumnAlign.End,
          width: NumberColumnWidth,
        },
        {
          propertyId: 'price',
          label: translationKey('Price'),
          kind: EditableTableColumnKind.Number,
          inputType: TextInputType.Number,
          step: '0.5',
          choices: [],
          required: true,
          emptyValue: undefined,
          align: TableColumnAlign.End,
          width: NumberColumnWidth,
        },
        {
          propertyId: 'active',
          label: translationKey('Active'),
          kind: EditableTableColumnKind.Checkbox,
          inputType: TextInputType.Text,
          step: null,
          choices: [],
          required: false,
          emptyValue: false,
          align: TableColumnAlign.Center,
          width: CheckboxColumnWidth,
        },
      ]);

      expect(row).toEqual({ item: '', quantity: null, price: undefined, active: false });
    });
  });

  describe('unsupported column errors', () => {
    it('should throw JsonSchemaRendererKitError for unsupported types', () => {
      const unsupportedSchema = {
        type: JsonSchemaType.Array,
        items: {
          type: JsonSchemaType.Object,
          properties: {
            tags: { type: JsonSchemaType.Array },
          },
        },
      };

      expect(() =>
        resolveEditableTableColumns(unsupportedSchema, unsupportedSchema, [
          { propertyId: 'tags', label: translationKey('Tags') },
        ]),
      ).toThrow(JsonSchemaRendererKitError);
      expect(() =>
        resolveEditableTableColumns(unsupportedSchema, unsupportedSchema, [
          { propertyId: 'tags', label: translationKey('Tags') },
        ]),
      ).toThrow(
        '[json-schema-renderer-kit] editable-table column "tags" has unsupported type "array". Only string, number, integer, and boolean columns are supported.',
      );
    });
  });
});
