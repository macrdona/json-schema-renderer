import {
  JsonSchema,
  JsonSchemaType,
  SchemaUtils,
  TranslatableType,
} from '@macrdona/json-schema-renderer-core';
import { describe, expect, test } from 'vitest';
import {
  constValidator,
  enumValidator,
  exclusiveMaximumValidator,
  exclusiveMinimumValidator,
  formatValidator,
  LanguageCode,
  maxItemsValidator,
  maxLengthValidator,
  maximumValidator,
  minItemsValidator,
  minLengthValidator,
  minimumValidator,
  multipleOfValidator,
  patternValidator,
  requiredValidator,
  typeValidator,
  uniqueItemsValidator,
} from './index';
import { ValidationErrorType } from './validation-error-type';
import { ValidationFormat } from './validation-format';

const rootSchema: JsonSchema = {
  type: JsonSchemaType.Object,
  properties: {},
};

const stringArraySchema = (extra: JsonSchema): JsonSchema => ({
  type: JsonSchemaType.Array,
  items: { type: JsonSchemaType.String },
  ...extra,
});

const translation = (english: string, spanish: string) => ({
  type: TranslatableType.TranslationObject,
  translation: {
    [LanguageCode.English]: english,
    [LanguageCode.Spanish]: spanish,
  },
});

describe('KitValidatorsTests', () => {
  describe('requiredValidator', () => {
    const requiredRoot: JsonSchema = {
      type: JsonSchemaType.Object,
      required: ['name'],
      properties: { name: { type: JsonSchemaType.String } },
    };

    test.each([
      { label: 'empty string', value: '' },
      { label: 'null', value: null },
      { label: 'undefined', value: undefined },
    ])('should invalidate $label for required non-nullable properties', ({ value }) => {
      const validate = requiredValidator.func({
        schema: { type: JsonSchemaType.String },
        rootSchema: requiredRoot,
        propertyId: 'name',
      });

      const error = validate(value);

      expect(error?.type).toBe(ValidationErrorType.Required);
      expect(error?.message).toEqual(
        translation('This field is required.', 'Este campo es obligatorio.'),
      );
    });

    test.each([
      { label: 'non-empty string', value: 'Ada' },
      { label: 'false', value: false },
      { label: 'zero', value: 0 },
      { label: 'empty array', value: [] },
    ])('should accept $label as a present value', ({ value }) => {
      const validate = requiredValidator.func({
        schema: { type: JsonSchemaType.String },
        rootSchema: requiredRoot,
        propertyId: 'name',
      });

      expect(validate(value)).toBeNull();
    });

    test.each([
      { label: 'empty string', value: '' },
      { label: 'null', value: null },
      { label: 'undefined', value: undefined },
    ])('should skip $label when the property is not in the required array', ({ value }) => {
      const validate = requiredValidator.func({
        schema: { type: JsonSchemaType.String },
        rootSchema: {
          type: JsonSchemaType.Object,
          required: [],
          properties: { name: { type: JsonSchemaType.String } },
        },
        propertyId: 'name',
      });

      expect(validate(value)).toBeNull();
    });

    test('should skip when the root schema has no required array', () => {
      const validate = requiredValidator.func({
        schema: { type: JsonSchemaType.String },
        rootSchema: {
          type: JsonSchemaType.Object,
          properties: { name: { type: JsonSchemaType.String } },
        },
        propertyId: 'name',
      });

      expect(validate('')).toBeNull();
    });

    test('should invalidate empty nested values when the parent lists the child as required', () => {
      const validate = requiredValidator.func({
        schema: { type: JsonSchemaType.String },
        rootSchema: {
          type: JsonSchemaType.Object,
          properties: {
            profile: {
              type: JsonSchemaType.Object,
              required: ['city'],
              properties: { city: { type: JsonSchemaType.String } },
            },
          },
        },
        propertyId: 'profile.city',
      });

      expect(validate('')?.type).toBe(ValidationErrorType.Required);
    });

    test('should accept filled nested values when the parent lists the child as required', () => {
      const validate = requiredValidator.func({
        schema: { type: JsonSchemaType.String },
        rootSchema: {
          type: JsonSchemaType.Object,
          properties: {
            profile: {
              type: JsonSchemaType.Object,
              required: ['city'],
              properties: { city: { type: JsonSchemaType.String } },
            },
          },
        },
        propertyId: 'profile.city',
      });

      expect(validate('Lima')).toBeNull();
    });

    test('should skip nested values when only the root lists the parent as required', () => {
      const validate = requiredValidator.func({
        schema: { type: JsonSchemaType.String },
        rootSchema: {
          type: JsonSchemaType.Object,
          required: ['profile'],
          properties: {
            profile: {
              type: JsonSchemaType.Object,
              properties: { city: { type: JsonSchemaType.String } },
            },
          },
        },
        propertyId: 'profile.city',
      });

      expect(validate('')).toBeNull();
    });

    test('should resolve a $ref parent when checking nested required properties', () => {
      const root = {
        type: JsonSchemaType.Object,
        definitions: {
          profile: {
            type: JsonSchemaType.Object,
            required: ['city'],
            properties: { city: { type: JsonSchemaType.String } },
          },
        },
        properties: { profile: { $ref: '#/definitions/profile' } },
      };
      const rootSchema = structuredClone(root);
      new SchemaUtils().dereferenceSchema(rootSchema);
      const validate = requiredValidator.func({
        schema: { type: JsonSchemaType.String },
        rootSchema,
        propertyId: 'profile.city',
      });

      expect(validate('')?.type).toBe(ValidationErrorType.Required);
    });

    test.each([
      { label: 'missing parent segment', propertyId: 'missing.city' },
      { label: 'unknown parent segment', propertyId: 'profile.address.city' },
      { label: 'empty property id', propertyId: '' },
      { label: 'leading index', propertyId: '0.name' },
      { label: 'leading-zero index', propertyId: 'items.01.name' },
    ])('should skip when the parent is unresolvable ($label)', ({ propertyId }) => {
      const validate = requiredValidator.func({
        schema: { type: JsonSchemaType.String },
        rootSchema: {
          type: JsonSchemaType.Object,
          required: ['city'],
          properties: {
            profile: {
              type: JsonSchemaType.Object,
              required: ['city'],
              properties: { city: { type: JsonSchemaType.String } },
            },
          },
        },
        propertyId,
      });

      expect(validate('')).toBeNull();
    });

    test.each([
      { propertyId: 'items.item' },
      { propertyId: 'items.0.item' },
      { propertyId: 'items.name' },
      { propertyId: 'items.0.name' },
    ])('should invalidate empty array item properties for "$propertyId"', ({ propertyId }) => {
      const validate = requiredValidator.func({
        schema: { type: JsonSchemaType.String, minLength: 1 },
        rootSchema: {
          type: JsonSchemaType.Object,
          properties: {
            items: {
              type: JsonSchemaType.Array,
              items: {
                type: JsonSchemaType.Object,
                required: ['item', 'name', 'quantity'],
                properties: {
                  item: { type: JsonSchemaType.String, minLength: 1 },
                  name: { type: JsonSchemaType.String, minLength: 1 },
                  quantity: { type: JsonSchemaType.Integer, minimum: 1 },
                },
              },
            },
          },
        },
        propertyId,
      });

      expect(validate('')?.type).toBe(ValidationErrorType.Required);
    });

    test.each([{ propertyId: 'items.item' }, { propertyId: 'items.0.item' }])(
      'should accept filled array item properties listed as required for "$propertyId"',
      ({ propertyId }) => {
        const validate = requiredValidator.func({
          schema: { type: JsonSchemaType.String, minLength: 1 },
          rootSchema: {
            type: JsonSchemaType.Object,
            properties: {
              items: {
                type: JsonSchemaType.Array,
                items: {
                  type: JsonSchemaType.Object,
                  required: ['item'],
                  properties: { item: { type: JsonSchemaType.String } },
                },
              },
            },
          },
          propertyId,
        });

        expect(validate('Notebook')).toBeNull();
      },
    );

    test.each([{ propertyId: 'items.item' }, { propertyId: 'items.0.item' }])(
      'should skip array item properties that are not listed as required for "$propertyId"',
      ({ propertyId }) => {
        const validate = requiredValidator.func({
          schema: { type: JsonSchemaType.String },
          rootSchema: {
            type: JsonSchemaType.Object,
            properties: {
              items: {
                type: JsonSchemaType.Array,
                items: {
                  type: JsonSchemaType.Object,
                  properties: { item: { type: JsonSchemaType.String } },
                },
              },
            },
          },
          propertyId,
        });

        expect(validate('')).toBeNull();
      },
    );

    test.each([{ propertyId: 'tags' }, { propertyId: 'tags.0' }])(
      'should skip empty primitive array values for "$propertyId" when the array is required',
      ({ propertyId }) => {
        const validate = requiredValidator.func({
          schema: {
            type: JsonSchemaType.Array,
            items: { type: JsonSchemaType.String },
          },
          rootSchema: {
            type: JsonSchemaType.Object,
            required: ['tags'],
            properties: {
              tags: {
                type: JsonSchemaType.Array,
                items: { type: JsonSchemaType.String },
              },
            },
          },
          propertyId,
        });

        expect(validate([])).toBeNull();
      },
    );

    test.each([{ propertyId: 'tags' }, { propertyId: 'tags.0' }])(
      'should invalidate empty primitive array item values for "$propertyId" when the array is required',
      ({ propertyId }) => {
        const validate = requiredValidator.func({
          schema: { type: JsonSchemaType.String },
          rootSchema: {
            type: JsonSchemaType.Object,
            required: ['tags'],
            properties: {
              tags: {
                type: JsonSchemaType.Array,
                items: { type: JsonSchemaType.String },
              },
            },
          },
          propertyId,
        });

        expect(validate('')?.type).toBe(ValidationErrorType.Required);
      },
    );

    test('should skip when the parent property cannot be walked', () => {
      const validate = requiredValidator.func({
        schema: { type: JsonSchemaType.String },
        rootSchema: {
          type: JsonSchemaType.Object,
          properties: {},
        },
        propertyId: 'profile.city',
      });

      expect(validate('')).toBeNull();
    });

    test.each([
      { label: 'null', value: null },
      { label: 'empty string', value: '' },
      { label: 'undefined', value: undefined },
    ])('should skip $label when null is allowed', ({ value }) => {
      const validate = requiredValidator.func({
        schema: { type: [JsonSchemaType.String, JsonSchemaType.Null] },
        rootSchema: requiredRoot,
        propertyId: 'name',
      });

      expect(validate(value)).toBeNull();
    });
  });

  describe('typeValidator', () => {
    test.each([
      { label: 'string', schema: { type: JsonSchemaType.String }, value: 'text' },
      { label: 'number', schema: { type: JsonSchemaType.Number }, value: 1.5 },
      { label: 'integer', schema: { type: JsonSchemaType.Integer }, value: 2 },
      { label: 'boolean false', schema: { type: JsonSchemaType.Boolean }, value: false },
      { label: 'jsonb', schema: { type: JsonSchemaType.Jsonb }, value: { a: 1 } },
      { label: 'primitive array', schema: stringArraySchema({}), value: ['a'] },
      { label: 'empty array', schema: stringArraySchema({}), value: [] },
    ])('should accept a matching $label value', ({ schema, value }) => {
      const validate = typeValidator.func({ schema, rootSchema, propertyId: 'field' });

      expect(validate(value)).toBeNull();
    });

    test('should accept an empty string as a valid string type', () => {
      const validate = typeValidator.func({
        schema: { type: JsonSchemaType.String },
        rootSchema,
        propertyId: 'name',
      });

      expect(validate('')).toBeNull();
    });

    test.each([
      { label: 'string given number', schema: { type: JsonSchemaType.String }, value: 1 },
      {
        label: 'number given string',
        schema: { type: JsonSchemaType.Number },
        value: 'abc',
      },
      { label: 'number given NaN', schema: { type: JsonSchemaType.Number }, value: NaN },
      {
        label: 'number given Infinity',
        schema: { type: JsonSchemaType.Number },
        value: Infinity,
      },
      { label: 'integer given float', schema: { type: JsonSchemaType.Integer }, value: 1.5 },
      {
        label: 'integer given string',
        schema: { type: JsonSchemaType.Integer },
        value: '1',
      },
      {
        label: 'boolean given string',
        schema: { type: JsonSchemaType.Boolean },
        value: 'true',
      },
      { label: 'boolean given number', schema: { type: JsonSchemaType.Boolean }, value: 1 },
      { label: 'jsonb given array', schema: { type: JsonSchemaType.Jsonb }, value: [] },
      { label: 'jsonb given string', schema: { type: JsonSchemaType.Jsonb }, value: 'text' },
      {
        label: 'array given non-array',
        schema: stringArraySchema({}),
        value: 'text',
      },
      {
        label: 'array given object',
        schema: stringArraySchema({}),
        value: { 0: 'a' },
      },
    ])('should return a type error for $label', ({ schema, value }) => {
      const validate = typeValidator.func({ schema, rootSchema, propertyId: 'field' });

      expect(validate(value)?.type).toBe(ValidationErrorType.Type);
    });

    test.each([
      { type: JsonSchemaType.String, value: 1 },
      { type: JsonSchemaType.Number, value: NaN },
      { type: JsonSchemaType.Integer, value: 1.5 },
      { type: JsonSchemaType.Boolean, value: 'true' },
      { type: JsonSchemaType.Jsonb, value: [] },
    ])('should include $type as the expected type in the message', ({ type, value }) => {
      const validate = typeValidator.func({ schema: { type }, rootSchema, propertyId: 'field' });

      const error = validate(value);

      expect(error?.message).toEqual(
        translation(`Value must be of type ${type}.`, `El valor debe ser de tipo ${type}.`),
      );
    });

    test('should include array as the expected type in the message for primitive arrays', () => {
      const validate = typeValidator.func({
        schema: stringArraySchema({}),
        rootSchema,
        propertyId: 'tags',
      });

      expect(validate('text')?.message).toEqual(
        translation('Value must be of type array.', 'El valor debe ser de tipo array.'),
      );
    });

    test.each([
      { label: 'null', value: null },
      { label: 'undefined', value: undefined },
      { label: 'empty string', value: '' },
    ])('should skip $label values', ({ value }) => {
      const validate = typeValidator.func({
        schema: { type: JsonSchemaType.Number },
        rootSchema,
        propertyId: 'age',
      });

      expect(validate(value)).toBeNull();
    });

    test.each([
      { label: 'object type', schema: { type: JsonSchemaType.Object } },
      { label: 'missing type', schema: {} },
      { label: 'null only type', schema: { type: JsonSchemaType.Null } },
      {
        label: 'array of objects',
        schema: {
          type: JsonSchemaType.Array,
          items: { type: JsonSchemaType.Object },
        },
      },
      { label: 'array without items', schema: { type: JsonSchemaType.Array } },
    ])('should skip non-applicable schemas ($label)', ({ schema }) => {
      const validate = typeValidator.func({ schema, rootSchema, propertyId: 'field' });

      expect(validate(123)).toBeNull();
    });

    test('should validate the non-null member of a nullable type', () => {
      const validate = typeValidator.func({
        schema: { type: [JsonSchemaType.String, JsonSchemaType.Null] },
        rootSchema,
        propertyId: 'name',
      });

      expect(validate(1)?.type).toBe(ValidationErrorType.Type);
    });
  });

  describe('minLengthValidator', () => {
    test('should accept strings that meet minLength', () => {
      const validate = minLengthValidator.func({
        schema: { type: JsonSchemaType.String, minLength: 2 },
        rootSchema,
        propertyId: 'name',
      });

      expect(validate('Ad')).toBeNull();
    });

    test('should invalidate short strings with a message containing minLength', () => {
      const validate = minLengthValidator.func({
        schema: { type: JsonSchemaType.String, minLength: 2 },
        rootSchema,
        propertyId: 'name',
      });

      const error = validate('A');

      expect(error?.type).toBe(ValidationErrorType.MinLength);
      expect(error?.message).toEqual(
        translation('Must be at least 2 characters.', 'Debe tener al menos 2 caracteres.'),
      );
    });

    test.each([
      { label: 'null', value: null },
      { label: 'undefined', value: undefined },
      { label: 'empty string', value: '' },
      { label: 'number', value: 1 },
    ])('should skip $label values', ({ value }) => {
      const validate = minLengthValidator.func({
        schema: { type: JsonSchemaType.String, minLength: 2 },
        rootSchema,
        propertyId: 'name',
      });

      expect(validate(value)).toBeNull();
    });

    test.each([
      { label: 'minLength is missing', schema: { type: JsonSchemaType.String } },
      {
        label: 'type is not string',
        schema: { type: JsonSchemaType.Number, minLength: 2 },
      },
    ])('should skip when $label', ({ schema }) => {
      const validate = minLengthValidator.func({ schema, rootSchema, propertyId: 'name' });

      expect(validate('')).toBeNull();
    });
  });

  describe('maxLengthValidator', () => {
    test.each([
      { label: 'empty string', value: '' },
      { label: 'string at the limit', value: 'Ad' },
    ])('should accept $label', ({ value }) => {
      const validate = maxLengthValidator.func({
        schema: { type: JsonSchemaType.String, maxLength: 2 },
        rootSchema,
        propertyId: 'name',
      });

      expect(validate(value)).toBeNull();
    });

    test('should invalidate strings longer than maxLength with a message containing maxLength', () => {
      const validate = maxLengthValidator.func({
        schema: { type: JsonSchemaType.String, maxLength: 2 },
        rootSchema,
        propertyId: 'name',
      });

      const error = validate('Ada');

      expect(error?.type).toBe(ValidationErrorType.MaxLength);
      expect(error?.message).toEqual(
        translation('Must be at most 2 characters.', 'Debe tener como máximo 2 caracteres.'),
      );
    });

    test.each([
      { label: 'null', value: null },
      { label: 'undefined', value: undefined },
      { label: 'number', value: 12345 },
    ])('should skip $label values', ({ value }) => {
      const validate = maxLengthValidator.func({
        schema: { type: JsonSchemaType.String, maxLength: 2 },
        rootSchema,
        propertyId: 'name',
      });

      expect(validate(value)).toBeNull();
    });

    test.each([
      { label: 'maxLength is missing', schema: { type: JsonSchemaType.String } },
      {
        label: 'type is not string',
        schema: { type: JsonSchemaType.Integer, maxLength: 1 },
      },
    ])('should skip when $label', ({ schema }) => {
      const validate = maxLengthValidator.func({ schema, rootSchema, propertyId: 'name' });

      expect(validate('long value')).toBeNull();
    });
  });

  describe('patternValidator', () => {
    test('should accept values that match the pattern', () => {
      const validate = patternValidator.func({
        schema: { type: JsonSchemaType.String, pattern: '^[A-Z]+$' },
        rootSchema,
        propertyId: 'code',
      });

      expect(validate('AB')).toBeNull();
    });

    test('should invalidate values that do not match the pattern', () => {
      const validate = patternValidator.func({
        schema: { type: JsonSchemaType.String, pattern: '^[A-Z]+$' },
        rootSchema,
        propertyId: 'code',
      });

      const error = validate('Ab');

      expect(error?.type).toBe(ValidationErrorType.Pattern);
      expect(error?.message).toEqual(
        translation(
          'Value does not match the required pattern.',
          'El valor no coincide con el patrón requerido.',
        ),
      );
    });

    test.each([
      { label: 'null', value: null },
      { label: 'undefined', value: undefined },
      { label: 'empty string', value: '' },
      { label: 'number', value: 12 },
    ])('should skip $label values', ({ value }) => {
      const validate = patternValidator.func({
        schema: { type: JsonSchemaType.String, pattern: '^[A-Z]+$' },
        rootSchema,
        propertyId: 'code',
      });

      expect(validate(value)).toBeNull();
    });

    test('should skip when the pattern is an invalid regular expression', () => {
      const validate = patternValidator.func({
        schema: { type: JsonSchemaType.String, pattern: '[' },
        rootSchema,
        propertyId: 'code',
      });

      expect(validate('anything')).toBeNull();
    });

    test.each([
      { label: 'pattern is missing', schema: { type: JsonSchemaType.String } },
      {
        label: 'type is not string',
        schema: { type: JsonSchemaType.Number, pattern: '^[A-Z]+$' },
      },
    ])('should skip when $label', ({ schema }) => {
      const validate = patternValidator.func({ schema, rootSchema, propertyId: 'code' });

      expect(validate('ab')).toBeNull();
    });
  });

  describe('minimumValidator', () => {
    test.each([
      { label: 'equal to the minimum', value: 3 },
      { label: 'above the minimum', value: 4 },
    ])('should accept a number $label', ({ value }) => {
      const validate = minimumValidator.func({
        schema: { type: JsonSchemaType.Number, minimum: 3 },
        rootSchema,
        propertyId: 'age',
      });

      expect(validate(value)).toBeNull();
    });

    test('should invalidate numbers below the minimum with a message containing minimum', () => {
      const validate = minimumValidator.func({
        schema: { type: JsonSchemaType.Number, minimum: 3 },
        rootSchema,
        propertyId: 'age',
      });

      const error = validate(2);

      expect(error?.type).toBe(ValidationErrorType.Minimum);
      expect(error?.message).toEqual(
        translation('Must be greater than or equal to 3.', 'Debe ser mayor o igual que 3.'),
      );
    });

    test.each([
      { label: 'string', value: 'abc' },
      { label: 'NaN', value: NaN },
      { label: 'Infinity', value: Infinity },
      { label: '-Infinity', value: -Infinity },
      { label: 'null', value: null },
      { label: 'undefined', value: undefined },
      { label: 'empty string', value: '' },
    ])('should skip $label values', ({ value }) => {
      const validate = minimumValidator.func({
        schema: { type: JsonSchemaType.Number, minimum: 3 },
        rootSchema,
        propertyId: 'age',
      });

      expect(validate(value)).toBeNull();
    });

    test('should skip when the schema type is not numeric', () => {
      const validate = minimumValidator.func({
        schema: { type: JsonSchemaType.String, minimum: 3 },
        rootSchema,
        propertyId: 'age',
      });

      expect(validate(1)).toBeNull();
    });

    test('should skip when minimum is missing', () => {
      const validate = minimumValidator.func({
        schema: { type: JsonSchemaType.Number },
        rootSchema,
        propertyId: 'age',
      });

      expect(validate(-100)).toBeNull();
    });
  });

  describe('maximumValidator', () => {
    test.each([
      { label: 'equal to the maximum', value: 3 },
      { label: 'below the maximum', value: 2 },
    ])('should accept an integer $label', ({ value }) => {
      const validate = maximumValidator.func({
        schema: { type: JsonSchemaType.Integer, maximum: 3 },
        rootSchema,
        propertyId: 'age',
      });

      expect(validate(value)).toBeNull();
    });

    test('should invalidate numbers above the maximum with a message containing maximum', () => {
      const validate = maximumValidator.func({
        schema: { type: JsonSchemaType.Integer, maximum: 3 },
        rootSchema,
        propertyId: 'age',
      });

      const error = validate(4);

      expect(error?.type).toBe(ValidationErrorType.Maximum);
      expect(error?.message).toEqual(
        translation('Must be less than or equal to 3.', 'Debe ser menor o igual que 3.'),
      );
    });

    test.each([
      { label: 'string', value: 'abc' },
      { label: 'NaN', value: NaN },
      { label: 'Infinity', value: Infinity },
      { label: 'null', value: null },
      { label: 'undefined', value: undefined },
      { label: 'empty string', value: '' },
    ])('should skip $label values', ({ value }) => {
      const validate = maximumValidator.func({
        schema: { type: JsonSchemaType.Integer, maximum: 3 },
        rootSchema,
        propertyId: 'age',
      });

      expect(validate(value)).toBeNull();
    });

    test('should skip when the schema type is not numeric', () => {
      const validate = maximumValidator.func({
        schema: { type: JsonSchemaType.Boolean, maximum: 3 },
        rootSchema,
        propertyId: 'age',
      });

      expect(validate(100)).toBeNull();
    });
  });

  describe('exclusiveMinimumValidator', () => {
    test('should accept numbers greater than exclusiveMinimum', () => {
      const validate = exclusiveMinimumValidator.func({
        schema: { type: JsonSchemaType.Number, exclusiveMinimum: 3 },
        rootSchema,
        propertyId: 'age',
      });

      expect(validate(3.1)).toBeNull();
    });

    test.each([
      { label: 'equal to the boundary', value: 3 },
      { label: 'below the boundary', value: 2.9 },
    ])('should invalidate a number $label', ({ value }) => {
      const validate = exclusiveMinimumValidator.func({
        schema: { type: JsonSchemaType.Number, exclusiveMinimum: 3 },
        rootSchema,
        propertyId: 'age',
      });

      const error = validate(value);

      expect(error?.type).toBe(ValidationErrorType.ExclusiveMinimum);
      expect(error?.message).toEqual(
        translation('Must be greater than 3.', 'Debe ser mayor que 3.'),
      );
    });

    test.each([
      { label: 'string', value: 'abc' },
      { label: 'NaN', value: NaN },
      { label: 'Infinity', value: Infinity },
      { label: 'null', value: null },
      { label: 'undefined', value: undefined },
    ])('should skip $label values', ({ value }) => {
      const validate = exclusiveMinimumValidator.func({
        schema: { type: JsonSchemaType.Number, exclusiveMinimum: 3 },
        rootSchema,
        propertyId: 'age',
      });

      expect(validate(value)).toBeNull();
    });
  });

  describe('exclusiveMaximumValidator', () => {
    test('should accept numbers less than exclusiveMaximum', () => {
      const validate = exclusiveMaximumValidator.func({
        schema: { type: JsonSchemaType.Number, exclusiveMaximum: 3 },
        rootSchema,
        propertyId: 'age',
      });

      expect(validate(2.9)).toBeNull();
    });

    test.each([
      { label: 'equal to the boundary', value: 3 },
      { label: 'above the boundary', value: 3.1 },
    ])('should invalidate a number $label', ({ value }) => {
      const validate = exclusiveMaximumValidator.func({
        schema: { type: JsonSchemaType.Number, exclusiveMaximum: 3 },
        rootSchema,
        propertyId: 'age',
      });

      const error = validate(value);

      expect(error?.type).toBe(ValidationErrorType.ExclusiveMaximum);
      expect(error?.message).toEqual(translation('Must be less than 3.', 'Debe ser menor que 3.'));
    });

    test.each([
      { label: 'string', value: 'abc' },
      { label: 'NaN', value: NaN },
      { label: '-Infinity', value: -Infinity },
      { label: 'null', value: null },
      { label: 'undefined', value: undefined },
    ])('should skip $label values', ({ value }) => {
      const validate = exclusiveMaximumValidator.func({
        schema: { type: JsonSchemaType.Number, exclusiveMaximum: 3 },
        rootSchema,
        propertyId: 'age',
      });

      expect(validate(value)).toBeNull();
    });
  });

  describe('multipleOfValidator', () => {
    test.each([
      { label: 'integer multiple', multipleOf: 3, value: 9 },
      { label: 'zero', multipleOf: 3, value: 0 },
      { label: 'negative multiple', multipleOf: 2, value: -4 },
      { label: 'same value as multipleOf', multipleOf: 7, value: 7 },
    ])('should accept a $label', ({ multipleOf, value }) => {
      const validate = multipleOfValidator.func({
        schema: { type: JsonSchemaType.Number, multipleOf },
        rootSchema,
        propertyId: 'amount',
      });

      expect(validate(value)).toBeNull();
    });

    test.each([
      {
        multipleOf: 3,
        value: 10,
        expectedEn: 'Must be a multiple of 3.',
        expectedEs: 'Debe ser un múltiplo de 3.',
      },
      {
        multipleOf: 2,
        value: -3,
        expectedEn: 'Must be a multiple of 2.',
        expectedEs: 'Debe ser un múltiplo de 2.',
      },
      {
        multipleOf: 5,
        value: 12,
        expectedEn: 'Must be a multiple of 5.',
        expectedEs: 'Debe ser un múltiplo de 5.',
      },
    ])(
      'should invalidate $value when multipleOf is $multipleOf',
      ({ multipleOf, value, expectedEn, expectedEs }) => {
        const validate = multipleOfValidator.func({
          schema: { type: JsonSchemaType.Number, multipleOf },
          rootSchema,
          propertyId: 'amount',
        });

        const error = validate(value);

        expect(error?.type).toBe(ValidationErrorType.MultipleOf);
        expect(error?.message).toEqual(translation(expectedEn, expectedEs));
      },
    );

    test.each([
      { label: 'string', value: 'abc' },
      { label: 'NaN', value: NaN },
      { label: 'Infinity', value: Infinity },
      { label: 'null', value: null },
      { label: 'undefined', value: undefined },
      { label: 'empty string', value: '' },
    ])('should skip $label values', ({ value }) => {
      const validate = multipleOfValidator.func({
        schema: { type: JsonSchemaType.Number, multipleOf: 2 },
        rootSchema,
        propertyId: 'amount',
      });

      expect(validate(value)).toBeNull();
    });

    test.each([
      { label: 'decimal', multipleOf: 0.5 },
      { label: 'zero', multipleOf: 0 },
      { label: 'negative', multipleOf: -2 },
    ])('should skip when multipleOf is $label', ({ multipleOf }) => {
      const validate = multipleOfValidator.func({
        schema: { type: JsonSchemaType.Number, multipleOf },
        rootSchema,
        propertyId: 'amount',
      });

      expect(validate(4)).toBeNull();
    });

    test('should skip when the schema type is not numeric', () => {
      const validate = multipleOfValidator.func({
        schema: { type: JsonSchemaType.String, multipleOf: 2 },
        rootSchema,
        propertyId: 'amount',
      });

      expect(validate(3)).toBeNull();
    });
  });

  describe('minItemsValidator', () => {
    test('should accept primitive arrays that meet minItems', () => {
      const validate = minItemsValidator.func({
        schema: stringArraySchema({ minItems: 2 }),
        rootSchema,
        propertyId: 'tags',
      });

      expect(validate(['a', 'b'])).toBeNull();
    });

    test.each([
      { label: 'one item', value: ['a'] },
      { label: 'an empty array', value: [] },
    ])('should invalidate $label with a message containing minItems', ({ value }) => {
      const validate = minItemsValidator.func({
        schema: stringArraySchema({ minItems: 2 }),
        rootSchema,
        propertyId: 'tags',
      });

      const error = validate(value);

      expect(error?.type).toBe(ValidationErrorType.MinItems);
      expect(error?.message).toEqual(
        translation('Must contain at least 2 items.', 'Debe contener al menos 2 elementos.'),
      );
    });

    test.each([
      { label: 'null', value: null },
      { label: 'undefined', value: undefined },
      { label: 'a string', value: 'a' },
    ])('should skip $label values', ({ value }) => {
      const validate = minItemsValidator.func({
        schema: stringArraySchema({ minItems: 2 }),
        rootSchema,
        propertyId: 'tags',
      });

      expect(validate(value)).toBeNull();
    });

    test('should invalidate object arrays below minItems', () => {
      const validate = minItemsValidator.func({
        schema: {
          type: JsonSchemaType.Array,
          items: { type: JsonSchemaType.Object },
          minItems: 1,
        },
        rootSchema,
        propertyId: 'items',
      });

      const error = validate([]);

      expect(error?.type).toBe(ValidationErrorType.MinItems);
      expect(error?.message).toEqual(
        translation('Must contain at least 1 items.', 'Debe contener al menos 1 elementos.'),
      );
    });

    test.each([
      {
        label: 'tuple items',
        schema: {
          type: JsonSchemaType.Array,
          items: [{ type: JsonSchemaType.String }],
          minItems: 2,
        },
      },
      { label: 'missing items', schema: { type: JsonSchemaType.Array, minItems: 2 } },
      { label: 'missing minItems', schema: stringArraySchema({}) },
    ])('should skip schemas with $label', ({ schema }) => {
      const validate = minItemsValidator.func({ schema, rootSchema, propertyId: 'tags' });

      expect(validate([])).toBeNull();
    });
  });

  describe('maxItemsValidator', () => {
    test.each([
      { label: 'an array at the limit', value: ['a'] },
      { label: 'an empty array', value: [] },
    ])('should accept $label', ({ value }) => {
      const validate = maxItemsValidator.func({
        schema: stringArraySchema({ maxItems: 1 }),
        rootSchema,
        propertyId: 'tags',
      });

      expect(validate(value)).toBeNull();
    });

    test('should invalidate primitive arrays above maxItems with a message containing maxItems', () => {
      const validate = maxItemsValidator.func({
        schema: stringArraySchema({ maxItems: 1 }),
        rootSchema,
        propertyId: 'tags',
      });

      const error = validate(['a', 'b']);

      expect(error?.type).toBe(ValidationErrorType.MaxItems);
      expect(error?.message).toEqual(
        translation('Must contain at most 1 items.', 'Debe contener como máximo 1 elementos.'),
      );
    });

    test.each([
      { label: 'null', value: null },
      { label: 'undefined', value: undefined },
      { label: 'a string', value: 'abc' },
    ])('should skip $label values', ({ value }) => {
      const validate = maxItemsValidator.func({
        schema: stringArraySchema({ maxItems: 1 }),
        rootSchema,
        propertyId: 'tags',
      });

      expect(validate(value)).toBeNull();
    });

    test('should invalidate object arrays above maxItems', () => {
      const validate = maxItemsValidator.func({
        schema: {
          type: JsonSchemaType.Array,
          items: { type: JsonSchemaType.Object },
          maxItems: 1,
        },
        rootSchema,
        propertyId: 'rows',
      });

      const error = validate([{}, {}]);

      expect(error?.type).toBe(ValidationErrorType.MaxItems);
      expect(error?.message).toEqual(
        translation('Must contain at most 1 items.', 'Debe contener como máximo 1 elementos.'),
      );
    });
  });

  describe('uniqueItemsValidator', () => {
    test.each([
      { label: 'distinct items', value: ['a', 'b'] },
      { label: 'an empty array', value: [] },
      { label: 'a single item', value: ['a'] },
    ])('should accept $label', ({ value }) => {
      const validate = uniqueItemsValidator.func({
        schema: stringArraySchema({ uniqueItems: true }),
        rootSchema,
        propertyId: 'tags',
      });

      expect(validate(value)).toBeNull();
    });

    test.each([
      { label: 'adjacent duplicates', value: ['a', 'a'] },
      { label: 'non-adjacent duplicates', value: ['a', 'b', 'a'] },
    ])('should invalidate $label', ({ value }) => {
      const validate = uniqueItemsValidator.func({
        schema: stringArraySchema({ uniqueItems: true }),
        rootSchema,
        propertyId: 'tags',
      });

      const error = validate(value);

      expect(error?.type).toBe(ValidationErrorType.UniqueItems);
      expect(error?.message).toEqual(
        translation('Items must be unique.', 'Los elementos deben ser únicos.'),
      );
    });

    test('should invalidate duplicate numbers in numeric arrays', () => {
      const validate = uniqueItemsValidator.func({
        schema: {
          type: JsonSchemaType.Array,
          items: { type: JsonSchemaType.Integer },
          uniqueItems: true,
        },
        rootSchema,
        propertyId: 'ids',
      });

      expect(validate([1, 2, 1])?.type).toBe(ValidationErrorType.UniqueItems);
    });

    test.each([
      { label: 'false', schema: stringArraySchema({ uniqueItems: false }) },
      { label: 'missing', schema: stringArraySchema({}) },
    ])('should skip when uniqueItems is $label', ({ schema }) => {
      const validate = uniqueItemsValidator.func({ schema, rootSchema, propertyId: 'tags' });

      expect(validate(['a', 'a'])).toBeNull();
    });

    test.each([
      { label: 'null', value: null },
      { label: 'undefined', value: undefined },
      { label: 'a string', value: 'aa' },
    ])('should skip $label values', ({ value }) => {
      const validate = uniqueItemsValidator.func({
        schema: stringArraySchema({ uniqueItems: true }),
        rootSchema,
        propertyId: 'tags',
      });

      expect(validate(value)).toBeNull();
    });

    test('should skip arrays of objects', () => {
      const validate = uniqueItemsValidator.func({
        schema: {
          type: JsonSchemaType.Array,
          items: { type: JsonSchemaType.Object },
          uniqueItems: true,
        },
        rootSchema,
        propertyId: 'rows',
      });

      expect(validate([{}, {}])).toBeNull();
    });
  });

  describe('enumValidator', () => {
    test.each([
      {
        label: 'listed string',
        schema: { type: JsonSchemaType.String, enum: ['a', 'b'] },
        value: 'a',
      },
      {
        label: 'listed number',
        schema: { type: JsonSchemaType.Number, enum: [1, 2, 3] },
        value: 2,
      },
      {
        label: 'listed integer zero',
        schema: { type: JsonSchemaType.Integer, enum: [0, 1] },
        value: 0,
      },
      {
        label: 'listed array items',
        schema: {
          type: JsonSchemaType.Array,
          items: { type: JsonSchemaType.String, enum: ['a', 'b'] },
        },
        value: ['a', 'b'],
      },
      {
        label: 'empty array',
        schema: {
          type: JsonSchemaType.Array,
          items: { type: JsonSchemaType.String, enum: ['a', 'b'] },
        },
        value: [],
      },
    ])('should accept $label values', ({ schema, value }) => {
      const validate = enumValidator.func({ schema, rootSchema, propertyId: 'choice' });

      expect(validate(value)).toBeNull();
    });

    test.each([
      {
        label: 'unlisted string',
        schema: { type: JsonSchemaType.String, enum: ['a', 'b'] },
        value: 'c',
      },
      {
        label: 'unlisted number',
        schema: { type: JsonSchemaType.Number, enum: [1, 2, 3] },
        value: 4,
      },
      {
        label: 'string for numeric enum',
        schema: { type: JsonSchemaType.Number, enum: [1, 2, 3] },
        value: '2',
      },
      {
        label: 'array with unlisted item',
        schema: {
          type: JsonSchemaType.Array,
          items: { type: JsonSchemaType.String, enum: ['a', 'b'] },
        },
        value: ['a', 'c'],
      },
    ])('should return an enum error for $label', ({ schema, value }) => {
      const validate = enumValidator.func({ schema, rootSchema, propertyId: 'choice' });

      const error = validate(value);

      expect(error?.type).toBe(ValidationErrorType.Enum);
      expect(error?.message).toEqual(
        translation(
          'Value must be one of the allowed options.',
          'El valor debe ser una de las opciones permitidas.',
        ),
      );
    });

    test.each([
      { label: 'null', value: null },
      { label: 'undefined', value: undefined },
      { label: 'empty string', value: '' },
    ])('should skip $label values', ({ value }) => {
      const validate = enumValidator.func({
        schema: { type: JsonSchemaType.String, enum: ['a', 'b'] },
        rootSchema,
        propertyId: 'choice',
      });

      expect(validate(value)).toBeNull();
    });

    test('should skip when enum is missing', () => {
      const validate = enumValidator.func({
        schema: { type: JsonSchemaType.String },
        rootSchema,
        propertyId: 'choice',
      });

      expect(validate('anything')).toBeNull();
    });
  });

  describe('constValidator', () => {
    test.each([
      { label: 'string', schema: { type: JsonSchemaType.String, const: 'fixed' }, value: 'fixed' },
      { label: 'number', schema: { type: JsonSchemaType.Number, const: 5 }, value: 5 },
      { label: 'zero', schema: { type: JsonSchemaType.Number, const: 0 }, value: 0 },
      { label: 'true', schema: { type: JsonSchemaType.Boolean, const: true }, value: true },
      { label: 'false', schema: { type: JsonSchemaType.Boolean, const: false }, value: false },
      {
        label: 'object',
        schema: { type: JsonSchemaType.Jsonb, const: { a: [1, 2] } },
        value: { a: [1, 2] },
      },
    ])('should accept a matching $label const', ({ schema, value }) => {
      const validate = constValidator.func({ schema, rootSchema, propertyId: 'code' });

      expect(validate(value)).toBeNull();
    });

    test.each([
      { label: 'string', schema: { type: JsonSchemaType.String, const: 'fixed' }, value: 'other' },
      { label: 'number', schema: { type: JsonSchemaType.Number, const: 5 }, value: 6 },
      {
        label: 'string for number',
        schema: { type: JsonSchemaType.Number, const: 5 },
        value: '5',
      },
      { label: 'zero', schema: { type: JsonSchemaType.Number, const: 0 }, value: 1 },
      { label: 'true', schema: { type: JsonSchemaType.Boolean, const: true }, value: false },
      { label: 'false', schema: { type: JsonSchemaType.Boolean, const: false }, value: true },
      {
        label: 'object',
        schema: { type: JsonSchemaType.Jsonb, const: { a: [1, 2] } },
        value: { a: [1, 3] },
      },
    ])('should return a const error for a mismatching $label const', ({ schema, value }) => {
      const validate = constValidator.func({ schema, rootSchema, propertyId: 'code' });

      const error = validate(value);

      expect(error?.type).toBe(ValidationErrorType.Const);
      expect(error?.message).toEqual(
        translation(
          'Value must equal the required constant.',
          'El valor debe ser igual a la constante requerida.',
        ),
      );
    });

    test.each([
      { label: 'null', value: null },
      { label: 'undefined', value: undefined },
      { label: 'empty string', value: '' },
    ])('should skip $label values', ({ value }) => {
      const validate = constValidator.func({
        schema: { type: JsonSchemaType.String, const: 'fixed' },
        rootSchema,
        propertyId: 'code',
      });

      expect(validate(value)).toBeNull();
    });

    test('should skip when const is missing', () => {
      const validate = constValidator.func({
        schema: { type: JsonSchemaType.String },
        rootSchema,
        propertyId: 'code',
      });

      expect(validate('anything')).toBeNull();
    });
  });

  describe('formatValidator', () => {
    test.each([
      { format: ValidationFormat.Email, value: 'a@b.co' },
      { format: ValidationFormat.Email, value: 'first.last@example.org' },
      { format: ValidationFormat.Url, value: 'https://example.com' },
      { format: ValidationFormat.Url, value: 'http://example.com/path?x=1' },
      { format: ValidationFormat.Phone, value: '+1 (415) 555-2671' },
      { format: ValidationFormat.Phone, value: '+44 20 7946 0958' },
      { format: ValidationFormat.UsPhone, value: '+1 (415) 555-2671' },
      { format: ValidationFormat.UsPhone, value: '415-555-2671' },
      { format: ValidationFormat.UsPhone, value: '14155552671' },
    ])('should accept $value for the $format format', ({ format, value }) => {
      const validate = formatValidator.func({
        schema: { type: JsonSchemaType.String, format },
        rootSchema,
        propertyId: 'value',
      });

      expect(validate(value)).toBeNull();
    });

    test.each([
      {
        format: ValidationFormat.Email,
        value: 'not-an-email',
        expectedEn: 'Enter a valid email address.',
        expectedEs: 'Introduzca una dirección de correo válida.',
      },
      {
        format: ValidationFormat.Email,
        value: 'a@b',
        expectedEn: 'Enter a valid email address.',
        expectedEs: 'Introduzca una dirección de correo válida.',
      },
      {
        format: ValidationFormat.Email,
        value: 'a b@c.co',
        expectedEn: 'Enter a valid email address.',
        expectedEs: 'Introduzca una dirección de correo válida.',
      },
      {
        format: ValidationFormat.Url,
        value: 'ftp://example.com',
        expectedEn: 'Enter a valid http or https URL.',
        expectedEs: 'Introduzca una URL http o https válida.',
      },
      {
        format: ValidationFormat.Url,
        value: 'example.com',
        expectedEn: 'Enter a valid http or https URL.',
        expectedEs: 'Introduzca una URL http o https válida.',
      },
      {
        format: ValidationFormat.Phone,
        value: '+01 415 555 2671',
        expectedEn: 'Enter a valid international phone number.',
        expectedEs: 'Introduzca un número de teléfono internacional válido.',
      },
      {
        format: ValidationFormat.Phone,
        value: '4155552671',
        expectedEn: 'Enter a valid international phone number.',
        expectedEs: 'Introduzca un número de teléfono internacional válido.',
      },
      {
        format: ValidationFormat.UsPhone,
        value: '1155552671',
        expectedEn: 'Enter a valid US phone number.',
        expectedEs: 'Introduzca un número de teléfono de EE. UU. válido.',
      },
      {
        format: ValidationFormat.UsPhone,
        value: '555-2671',
        expectedEn: 'Enter a valid US phone number.',
        expectedEs: 'Introduzca un número de teléfono de EE. UU. válido.',
      },
    ])(
      'should reject $value for the $format format',
      ({ format, value, expectedEn, expectedEs }) => {
        const validate = formatValidator.func({
          schema: { type: JsonSchemaType.String, format },
          rootSchema,
          propertyId: 'value',
        });

        const error = validate(value);

        expect(error?.type).toBe(ValidationErrorType.Format);
        expect(error?.message).toEqual(translation(expectedEn, expectedEs));
      },
    );

    test('should skip unknown formats', () => {
      const validate = formatValidator.func({
        schema: { type: JsonSchemaType.String, format: 'uuid' },
        rootSchema,
        propertyId: 'value',
      });

      expect(validate('not-a-uuid')).toBeNull();
    });

    test.each([
      { label: 'null', value: null },
      { label: 'undefined', value: undefined },
      { label: 'empty string', value: '' },
      { label: 'number', value: 12 },
    ])('should skip $label values', ({ value }) => {
      const validate = formatValidator.func({
        schema: { type: JsonSchemaType.String, format: ValidationFormat.Email },
        rootSchema,
        propertyId: 'value',
      });

      expect(validate(value)).toBeNull();
    });

    test.each([
      { label: 'format is missing', schema: { type: JsonSchemaType.String } },
      {
        label: 'type is not string',
        schema: { type: JsonSchemaType.Number, format: ValidationFormat.Email },
      },
    ])('should skip when $label', ({ schema }) => {
      const validate = formatValidator.func({ schema, rootSchema, propertyId: 'value' });

      expect(validate('not-an-email')).toBeNull();
    });
  });
});
