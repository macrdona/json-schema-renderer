import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  InvalidPropertyIdError,
  JsonSchema,
  JsonSchemaParserError,
  JsonSchemaPropertyError,
  JsonSchemaRefResolutionError,
  JsonSchemaType,
  JsonSchemaTypeError,
} from '../../models';
import { SchemaUtils } from './schema-utils';

function expectThrownError<T extends Error>(
  act: () => unknown,
  errorType: abstract new (...args: never[]) => T,
  expected: Partial<T>,
): void {
  let thrown: unknown;
  try {
    act();
  } catch (error) {
    thrown = error;
  }

  expect(thrown).toBeInstanceOf(errorType);
  expect(thrown).toMatchObject(expected);
}

describe('SchemaUtilsTests', () => {
  let service: SchemaUtils;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    service = TestBed.inject(SchemaUtils);
  });

  describe('resolveSchema', () => {
    const schema: JsonSchema = {
      type: JsonSchemaType.Object,
      definitions: {
        name: { type: JsonSchemaType.String },
        person: {
          type: JsonSchemaType.Object,
          definitions: {
            address: {
              type: JsonSchemaType.Object,
              definitions: {
                city: { type: JsonSchemaType.String },
              },
            },
          },
        },
      },
      properties: {
        firstName: { $ref: '#/definitions/name' },
      },
    };

    it('should resolve a local definitions ref', () => {
      expect(service.resolveSchema(schema, { $ref: '#/definitions/name' })).toEqual({
        type: JsonSchemaType.String,
      });
    });

    it('should resolve nested definitions refs', () => {
      expect(
        service.resolveSchema(schema, {
          $ref: '#/definitions/person/definitions/address/definitions/city',
        }),
      ).toEqual({ type: JsonSchemaType.String });
    });

    it('should reject non-definition refs', () => {
      expectThrownError(
        () => service.resolveSchema(schema, { $ref: '#/properties/firstName' }),
        JsonSchemaRefResolutionError,
        {
          propertyId: '',
          $ref: '#/properties/firstName',
          message: '[json-schema-renderer] Unable to resolve $ref: #/properties/firstName',
        },
      );
    });

    it('should reject network refs', () => {
      expectThrownError(
        () => service.resolveSchema(schema, { $ref: 'https://example.com/schema.json' }),
        JsonSchemaRefResolutionError,
        {
          propertyId: '',
          $ref: 'https://example.com/schema.json',
          message:
            '[json-schema-renderer] Only local definition $ref lookups are supported: https://example.com/schema.json',
        },
      );
    });

    it('should reject missing definitions', () => {
      expectThrownError(
        () => service.resolveSchema(schema, { $ref: '#/definitions/missing' }),
        JsonSchemaRefResolutionError,
        {
          propertyId: '',
          $ref: '#/definitions/missing',
          message: '[json-schema-renderer] Unable to resolve $ref: #/definitions/missing',
        },
      );
    });

    it('should reject refs that leave the definitions path', () => {
      expectThrownError(
        () => service.resolveSchema(schema, { $ref: '#/definitions/name/type' }),
        JsonSchemaRefResolutionError,
        {
          propertyId: '',
          $ref: '#/definitions/name/type',
          message: '[json-schema-renderer] Unable to resolve $ref: #/definitions/name/type',
        },
      );
    });

    it('should tag a failed ref lookup with the provided property id', () => {
      expectThrownError(
        () => service.resolveSchema(schema, { $ref: '#/definitions/missing' }, 'firstName'),
        JsonSchemaRefResolutionError,
        {
          propertyId: 'firstName',
          $ref: '#/definitions/missing',
          message: '[json-schema-renderer] Unable to resolve $ref: #/definitions/missing',
        },
      );
    });

    it('should follow chained definition refs to a terminal schema', () => {
      const schema: JsonSchema = {
        type: JsonSchemaType.Object,
        definitions: {
          name: { type: JsonSchemaType.String },
          alias: { $ref: '#/definitions/name' },
          person: {
            type: JsonSchemaType.Object,
            properties: {
              firstName: { $ref: '#/definitions/alias' },
            },
          },
        },
        properties: {
          person: { $ref: '#/definitions/person' },
        },
      };

      expect(service.resolveSchema(schema, { $ref: '#/definitions/alias' })).toEqual({
        type: JsonSchemaType.String,
      });
      expect(service.resolveSchema(schema, { $ref: '#/definitions/person' })).toEqual({
        type: JsonSchemaType.Object,
        properties: {
          firstName: { $ref: '#/definitions/alias' },
        },
      });
    });

    it('should throw when a circular ref chain is detected', () => {
      const schema: JsonSchema = {
        type: JsonSchemaType.Object,
        definitions: {
          a: { $ref: '#/definitions/b' },
          b: { $ref: '#/definitions/a' },
        },
      };

      expectThrownError(
        () => service.resolveSchema(schema, { $ref: '#/definitions/a' }),
        JsonSchemaRefResolutionError,
        {
          propertyId: '',
          $ref: '#/definitions/a',
          message: '[json-schema-renderer] Circular $ref detected: #/definitions/a',
        },
      );
    });
  });

  describe('dereferenceSchema', () => {
    it('should inline property, item, and chained definition refs in place', () => {
      const name: JsonSchema = { type: JsonSchemaType.String, title: 'Name' };
      const schema: JsonSchema = {
        type: JsonSchemaType.Object,
        definitions: {
          name,
          alias: { $ref: '#/definitions/name' },
          person: {
            type: JsonSchemaType.Object,
            properties: {
              firstName: { $ref: '#/definitions/alias' },
            },
          },
        },
        properties: {
          person: { $ref: '#/definitions/person' },
          tags: {
            type: JsonSchemaType.Array,
            items: { $ref: '#/definitions/name' },
          },
        },
      };

      const result = service.dereferenceSchema(schema);

      expect(result).toBe(schema);
      expect(schema.definitions?.['alias']).toBe(name);
      expect(schema.definitions?.['person']?.properties?.['firstName']).toBe(name);
      expect(schema.properties?.['person']).toBe(schema.definitions?.['person']);
      expect(schema.properties?.['tags']?.items).toBe(name);
      expect(() => JSON.stringify(schema)).not.toThrow();
      expect(schema).toStrictEqual({
        type: JsonSchemaType.Object,
        definitions: {
          name: { type: JsonSchemaType.String, title: 'Name' },
          alias: { type: JsonSchemaType.String, title: 'Name' },
          person: {
            type: JsonSchemaType.Object,
            properties: {
              firstName: { type: JsonSchemaType.String, title: 'Name' },
            },
          },
        },
        properties: {
          person: {
            type: JsonSchemaType.Object,
            properties: {
              firstName: { type: JsonSchemaType.String, title: 'Name' },
            },
          },
          tags: {
            type: JsonSchemaType.Array,
            items: { type: JsonSchemaType.String, title: 'Name' },
          },
        },
      });
    });

    it('should inline refs in combinator and applicator keywords', () => {
      const name: JsonSchema = { type: JsonSchemaType.String };
      const schema: JsonSchema = {
        type: JsonSchemaType.Object,
        definitions: {
          name,
        },
        properties: {
          firstName: { type: JsonSchemaType.String },
        },
        additionalProperties: { $ref: '#/definitions/name' },
        propertyNames: { $ref: '#/definitions/name' },
        contains: { $ref: '#/definitions/name' },
        allOf: [{ $ref: '#/definitions/name' }],
        anyOf: [{ $ref: '#/definitions/name' }],
        oneOf: [{ $ref: '#/definitions/name' }],
        not: { $ref: '#/definitions/name' },
        if: { $ref: '#/definitions/name' },
        then: { $ref: '#/definitions/name' },
        else: { $ref: '#/definitions/name' },
        dependencies: {
          firstName: { $ref: '#/definitions/name' },
          firstNameRequired: ['firstName'],
        },
      };

      service.dereferenceSchema(schema);

      expect(schema.additionalProperties).toBe(name);
      expect(schema.propertyNames).toBe(name);
      expect(schema.contains).toBe(name);
      expect(schema.allOf?.[0]).toBe(name);
      expect(schema.anyOf?.[0]).toBe(name);
      expect(schema.oneOf?.[0]).toBe(name);
      expect(schema.not).toBe(name);
      expect(schema.if).toBe(name);
      expect(schema.then).toBe(name);
      expect(schema.else).toBe(name);
      expect(schema.dependencies?.['firstName']).toBe(name);
      expect(schema.dependencies?.['firstNameRequired']).toEqual(['firstName']);
    });

    it('should not add absent nested schema keywords', () => {
      const schema: JsonSchema = {
        type: JsonSchemaType.Object,
        properties: {
          name: { type: JsonSchemaType.String },
        },
        additionalProperties: false,
      };

      service.dereferenceSchema(schema);

      expect(schema).toStrictEqual({
        type: JsonSchemaType.Object,
        properties: {
          name: { type: JsonSchemaType.String },
        },
        additionalProperties: false,
      });
      expect('if' in (schema.properties?.['name'] ?? {})).toBe(false);
      expect('items' in (schema.properties?.['name'] ?? {})).toBe(false);
    });

    it('should throw when a property $ref refers to a schema currently being dereferenced', () => {
      const schema: JsonSchema = {
        type: JsonSchemaType.Object,
        definitions: {
          node: {
            type: JsonSchemaType.Object,
            properties: {
              children: {
                type: JsonSchemaType.Array,
                items: { $ref: '#/definitions/node' },
              },
            },
          },
        },
        properties: {
          tree: { $ref: '#/definitions/node' },
        },
      };

      expectThrownError(() => service.dereferenceSchema(schema), JsonSchemaRefResolutionError, {
        propertyId: 'tree.children',
        $ref: '#/definitions/node',
        message: '[json-schema-renderer] Recursive $ref is not supported: #/definitions/node',
      });
    });

    it('should tag an unresolved $ref with the property path', () => {
      const schema: JsonSchema = {
        type: JsonSchemaType.Object,
        properties: {
          address: {
            type: JsonSchemaType.Object,
            properties: {
              city: { $ref: '#/definitions/missing' },
            },
          },
        },
      };

      expectThrownError(() => service.dereferenceSchema(schema), JsonSchemaRefResolutionError, {
        propertyId: 'address.city',
        $ref: '#/definitions/missing',
        message: '[json-schema-renderer] Unable to resolve $ref: #/definitions/missing',
      });
    });

    it('should tag an unresolved items $ref with the array property path', () => {
      const schema: JsonSchema = {
        type: JsonSchemaType.Object,
        properties: {
          tags: {
            type: JsonSchemaType.Array,
            items: { $ref: '#/definitions/missing' },
          },
        },
      };

      expectThrownError(() => service.dereferenceSchema(schema), JsonSchemaRefResolutionError, {
        propertyId: 'tags',
        $ref: '#/definitions/missing',
        message: '[json-schema-renderer] Unable to resolve $ref: #/definitions/missing',
      });
    });

    it('should not treat const values as schemas to dereference', () => {
      const schema: JsonSchema = {
        type: JsonSchemaType.Object,
        properties: {
          pointer: {
            type: JsonSchemaType.Object,
            const: { $ref: '#/definitions/name' },
          },
        },
        definitions: {
          name: { type: JsonSchemaType.String },
        },
      };

      service.dereferenceSchema(schema);

      expect(schema.properties?.['pointer']?.const).toEqual({ $ref: '#/definitions/name' });
    });

    it('should throw when a circular ref chain is detected', () => {
      const schema: JsonSchema = {
        type: JsonSchemaType.Object,
        definitions: {
          a: { $ref: '#/definitions/b' },
          b: { $ref: '#/definitions/a' },
        },
        properties: {
          value: { $ref: '#/definitions/a' },
        },
      };

      expectThrownError(() => service.dereferenceSchema(schema), JsonSchemaRefResolutionError, {
        propertyId: 'value',
        $ref: '#/definitions/a',
        message: '[json-schema-renderer] Circular $ref detected: #/definitions/a',
      });
    });
  });

  describe('getPropertyType', () => {
    it('should return a single string type', () => {
      expect(service.getPropertyType({ type: JsonSchemaType.String })).toBe(JsonSchemaType.String);
    });

    it('should return the type from a one-element type array', () => {
      const schema: JsonSchema = { type: [JsonSchemaType.String] };

      const result = service.getPropertyType(schema);

      expect(result).toBe(JsonSchemaType.String);
    });

    it('should return the non-null type from a union', () => {
      expect(service.getPropertyType({ type: [JsonSchemaType.String, JsonSchemaType.Null] })).toBe(
        JsonSchemaType.String,
      );
    });

    it('should throw when type is missing', () => {
      expectThrownError(() => service.getPropertyType({}), JsonSchemaTypeError, {
        propertyId: '',
        type: undefined,
        message: '[json-schema-renderer] Property schema is missing a type.',
      });
    });

    it('should throw when type is null', () => {
      expectThrownError(
        () => service.getPropertyType({ type: JsonSchemaType.Null }),
        JsonSchemaTypeError,
        {
          propertyId: '',
          type: JsonSchemaType.Null,
          message: '[json-schema-renderer] Property type cannot be null.',
        },
      );
    });

    it('should throw when multiple non-null types remain', () => {
      expectThrownError(
        () => service.getPropertyType({ type: [JsonSchemaType.String, JsonSchemaType.Number] }),
        JsonSchemaTypeError,
        {
          propertyId: '',
          type: [JsonSchemaType.String, JsonSchemaType.Number],
          message: '[json-schema-renderer] Property type must resolve to a single non-null type.',
        },
      );
    });

    it('should tag a type failure with the provided property id', () => {
      expectThrownError(() => service.getPropertyType({}, 'status'), JsonSchemaTypeError, {
        propertyId: 'status',
        type: undefined,
        message: '[json-schema-renderer] Property schema is missing a type.',
      });
    });
  });

  describe('isValidPropertyId', () => {
    test.each([
      { propertyId: 'name' },
      { propertyId: 'personalInfo.firstName' },
      { propertyId: 'a.b.c.d' },
      { propertyId: 'first_name' },
      { propertyId: 'first-name' },
      { propertyId: 'item2' },
      { propertyId: 'A' },
    ])('should accept the property id "$propertyId"', ({ propertyId }) => {
      expect(service.isValidPropertyId(propertyId)).toBe(true);
    });

    test.each([
      { propertyId: '' },
      { propertyId: ' ' },
      { propertyId: 'orders.0.total' },
      { propertyId: '0name' },
      { propertyId: '_name' },
      { propertyId: '-name' },
      { propertyId: '.name' },
      { propertyId: 'name.' },
      { propertyId: 'a..b' },
      { propertyId: 'a.1' },
      { propertyId: 'a.-b' },
      { propertyId: 'name with space' },
      { propertyId: ' name' },
      { propertyId: 'name ' },
      { propertyId: 'name\n' },
      { propertyId: 'a/b' },
      { propertyId: 'a[0]' },
      { propertyId: 'a.b[0]' },
      { propertyId: 'ñame' },
    ])('should reject the property id "$propertyId"', ({ propertyId }) => {
      expect(service.isValidPropertyId(propertyId)).toBe(false);
    });
  });

  describe('isValidIndexedPropertyId', () => {
    test.each([
      { propertyId: 'name' },
      { propertyId: 'personalInfo.firstName' },
      { propertyId: 'tags.0' },
      { propertyId: 'orders.0.total' },
      { propertyId: 'orders.12.items.3' },
      { propertyId: 'first-name.1' },
    ])('should accept the property id "$propertyId"', ({ propertyId }) => {
      expect(service.isValidIndexedPropertyId(propertyId)).toBe(true);
    });

    test.each([
      { propertyId: '' },
      { propertyId: '0' },
      { propertyId: '0.name' },
      { propertyId: '0name' },
      { propertyId: '.name' },
      { propertyId: 'name.' },
      { propertyId: 'a..b' },
      { propertyId: 'a.-1' },
      { propertyId: 'a.1 ' },
      { propertyId: 'a[0]' },
      { propertyId: 'a.0b' },
      { propertyId: 'lines.01.sku' },
      { propertyId: 'tags.00' },
      { propertyId: 'orders.01.total' },
    ])('should reject the property id "$propertyId"', ({ propertyId }) => {
      expect(service.isValidIndexedPropertyId(propertyId)).toBe(false);
    });
  });

  describe('stripIndexSegments', () => {
    test.each([
      { propertyId: 'lines.sku', expected: 'lines.sku' },
      { propertyId: 'lines.0.sku', expected: 'lines.sku' },
      { propertyId: 'lines.1.sku', expected: 'lines.sku' },
      { propertyId: 'lines.10.sku', expected: 'lines.sku' },
      { propertyId: 'lines.01.sku', expected: 'lines.sku' },
      { propertyId: 'lines.0', expected: 'lines' },
      { propertyId: 'orders.12.items.3.name', expected: 'orders.items.name' },
      { propertyId: 'name', expected: 'name' },
    ])('should strip indexes from "$propertyId"', ({ propertyId, expected }) => {
      expect(service.stripIndexSegments(propertyId)).toBe(expected);
    });
  });

  describe('parseValue', () => {
    test.each([
      { value: 'hello', expected: 'hello' },
      { value: 12, expected: '12' },
      { value: true, expected: 'true' },
    ])('should parse string from $value', ({ value, expected }) => {
      const schema: JsonSchema = { type: JsonSchemaType.String };

      expect(service.parseValue(schema, value)).toBe(expected);
    });

    it('should reject object values for string', () => {
      const schema: JsonSchema = { type: JsonSchemaType.String };

      expectThrownError(() => service.parseValue(schema, {}), JsonSchemaParserError, {
        propertyId: '',
        type: JsonSchemaType.String,
        message: '[json-schema-renderer] Unable to parse value as string.',
      });
    });

    test.each([
      { value: 3.5, expected: 3.5 },
      { value: '4.2', expected: 4.2 },
    ])('should parse number from $value', ({ value, expected }) => {
      const schema: JsonSchema = { type: JsonSchemaType.Number };

      expect(service.parseValue(schema, value)).toBe(expected);
    });

    it('should reject non-numeric strings for number', () => {
      const schema: JsonSchema = { type: JsonSchemaType.Number };

      expectThrownError(() => service.parseValue(schema, 'abc'), JsonSchemaParserError, {
        propertyId: '',
        type: JsonSchemaType.Number,
        message: '[json-schema-renderer] Unable to parse value as number.',
      });
    });

    test.each([
      { value: Number.NaN },
      { value: Number.POSITIVE_INFINITY },
      { value: Number.NEGATIVE_INFINITY },
      { value: 'Infinity' },
      { value: '-Infinity' },
      { value: 'NaN' },
      { value: '' },
      { value: '   ' },
      { value: true },
      { value: {} },
      { value: [] },
    ])('should reject $value for number', ({ value }) => {
      const schema: JsonSchema = { type: JsonSchemaType.Number };

      expectThrownError(() => service.parseValue(schema, value), JsonSchemaParserError, {
        propertyId: '',
        type: JsonSchemaType.Number,
        message: '[json-schema-renderer] Unable to parse value as number.',
      });
    });

    test.each([
      { value: Number.NaN },
      { value: Number.POSITIVE_INFINITY },
      { value: 'Infinity' },
      { value: '' },
    ])('should reject $value for integer as a number', ({ value }) => {
      const schema: JsonSchema = { type: JsonSchemaType.Integer };

      expectThrownError(() => service.parseValue(schema, value), JsonSchemaParserError, {
        propertyId: '',
        type: JsonSchemaType.Number,
        message: '[json-schema-renderer] Unable to parse value as number.',
      });
    });

    test.each([
      { value: 0, expected: 0 },
      { value: -3.5, expected: -3.5 },
      { value: ' 4 ', expected: 4 },
      { value: '1e3', expected: 1000 },
    ])('should parse number from $value', ({ value, expected }) => {
      const schema: JsonSchema = { type: JsonSchemaType.Number };

      expect(service.parseValue(schema, value)).toBe(expected);
    });

    it('should parse integers', () => {
      const schema: JsonSchema = { type: JsonSchemaType.Integer };

      expect(service.parseValue(schema, '7')).toBe(7);
    });

    it('should reject non-integer numbers', () => {
      const schema: JsonSchema = { type: JsonSchemaType.Integer };

      expectThrownError(() => service.parseValue(schema, 1.5), JsonSchemaParserError, {
        propertyId: '',
        type: JsonSchemaType.Integer,
        message: '[json-schema-renderer] Unable to parse value as integer.',
      });
    });

    test.each([
      { value: true, expected: true },
      { value: false, expected: false },
      { value: 'TRUE', expected: true },
      { value: 'False', expected: false },
    ])('should parse boolean from $value', ({ value, expected }) => {
      const schema: JsonSchema = { type: JsonSchemaType.Boolean };

      expect(service.parseValue(schema, value)).toBe(expected);
    });

    it('should reject invalid boolean strings', () => {
      const schema: JsonSchema = { type: JsonSchemaType.Boolean };

      expectThrownError(() => service.parseValue(schema, 'yes'), JsonSchemaParserError, {
        propertyId: '',
        type: JsonSchemaType.Boolean,
        message: '[json-schema-renderer] Unable to parse value as boolean.',
      });
    });

    it('should parse arrays of primitives', () => {
      const schema: JsonSchema = {
        type: JsonSchemaType.Array,
        items: { type: JsonSchemaType.Number },
      };

      expect(service.parseValue(schema, ['1', 2])).toEqual([1, 2]);
    });

    it('should reject arrays without a single items schema', () => {
      const schema: JsonSchema = { type: JsonSchemaType.Array };

      expectThrownError(() => service.parseValue(schema, []), JsonSchemaPropertyError, {
        propertyId: '',
        message: '[json-schema-renderer] Array schema items must be a single schema.',
      });
    });

    it('should reject arrays with a tuple items schema', () => {
      const schema: JsonSchema = {
        type: JsonSchemaType.Array,
        items: [{ type: JsonSchemaType.String }],
      };

      expectThrownError(() => service.parseValue(schema, []), JsonSchemaPropertyError, {
        propertyId: '',
        message: '[json-schema-renderer] Array schema items must be a single schema.',
      });
    });

    test.each([
      { itemType: JsonSchemaType.Object, value: [{}] },
      { itemType: JsonSchemaType.Jsonb, value: [{}] },
    ])('should reject arrays with $itemType items', ({ itemType, value }) => {
      const schema: JsonSchema = {
        type: JsonSchemaType.Array,
        items: { type: itemType },
      };

      expectThrownError(() => service.parseValue(schema, value), JsonSchemaTypeError, {
        propertyId: '',
        type: itemType,
        message: '[json-schema-renderer] Array items type must be primitive.',
      });
    });

    it('should reject non-array values for array', () => {
      const schema: JsonSchema = {
        type: JsonSchemaType.Array,
        items: { type: JsonSchemaType.String },
      };

      expectThrownError(() => service.parseValue(schema, 'nope'), JsonSchemaParserError, {
        propertyId: '',
        type: JsonSchemaType.Array,
        message: '[json-schema-renderer] Unable to parse value as array.',
      });
    });

    it('should include the item index when an array entry cannot be parsed', () => {
      const schema: JsonSchema = {
        type: JsonSchemaType.Object,
        properties: {
          scores: {
            type: JsonSchemaType.Array,
            items: { type: JsonSchemaType.Number },
          },
        },
      };

      expectThrownError(
        () => service.parseValue(schema, { scores: [1, 'nope', 3] }),
        JsonSchemaParserError,
        {
          propertyId: 'scores.1',
          type: JsonSchemaType.Number,
          message: '[json-schema-renderer] Unable to parse value as number.',
        },
      );
    });

    it('should parse objects using declared properties', () => {
      const schema: JsonSchema = {
        type: JsonSchemaType.Object,
        properties: {
          age: { type: JsonSchemaType.Integer },
        },
      };

      expect(service.parseValue(schema, { age: '9', ignored: true })).toEqual({ age: 9 });
    });

    it('should reject non-objects for object', () => {
      const schema: JsonSchema = { type: JsonSchemaType.Object };

      expectThrownError(() => service.parseValue(schema, []), JsonSchemaParserError, {
        propertyId: '',
        type: JsonSchemaType.Object,
        message: '[json-schema-renderer] Unable to parse value as object.',
      });
    });

    it('should accept jsonb objects as-is', () => {
      const schema: JsonSchema = { type: JsonSchemaType.Jsonb };
      const value = { nested: { ok: true } };

      expect(service.parseValue(schema, value)).toEqual(value);
    });

    it('should reject non-objects for jsonb', () => {
      const schema: JsonSchema = { type: JsonSchemaType.Jsonb };

      expectThrownError(() => service.parseValue(schema, 'nope'), JsonSchemaParserError, {
        propertyId: '',
        type: JsonSchemaType.Jsonb,
        message: '[json-schema-renderer] Unable to parse value as jsonb.',
      });
    });

    test.each([
      { type: [JsonSchemaType.String, JsonSchemaType.Null] as const },
      { type: [JsonSchemaType.Number, JsonSchemaType.Null] as const },
      { type: [JsonSchemaType.Integer, JsonSchemaType.Null] as const },
      { type: [JsonSchemaType.Boolean, JsonSchemaType.Null] as const },
    ])('should preserve null for nullable $type schemas', ({ type }) => {
      const schema: JsonSchema = { type: [...type] };

      expect(service.parseValue(schema, null)).toBeNull();
    });

    it('should preserve null for nullable object schemas', () => {
      const schema: JsonSchema = {
        type: [JsonSchemaType.Object, JsonSchemaType.Null],
        properties: {
          name: { type: JsonSchemaType.String },
        },
      };

      expect(service.parseValue(schema, null)).toBeNull();
    });

    it('should preserve null for nullable array item values', () => {
      const schema: JsonSchema = {
        type: JsonSchemaType.Array,
        items: { type: [JsonSchemaType.String, JsonSchemaType.Null] },
      };

      expect(service.parseValue(schema, ['a', null, 'b'])).toEqual(['a', null, 'b']);
    });

    it('should reject null for non-nullable schemas', () => {
      const schema: JsonSchema = { type: JsonSchemaType.String };

      expectThrownError(() => service.parseValue(schema, null), JsonSchemaParserError, {
        propertyId: '',
        type: JsonSchemaType.String,
        message: '[json-schema-renderer] Unable to parse null for a non-nullable schema.',
      });
    });

    it('should parse objects from a dereferenced schema', () => {
      const schema = service.dereferenceSchema({
        type: JsonSchemaType.Object,
        definitions: {
          age: { type: JsonSchemaType.Integer },
        },
        properties: {
          age: { $ref: '#/definitions/age' },
        },
      });

      expect(service.parseValue(schema, { age: '9' })).toEqual({ age: 9 });
    });

    it('should parse arrays from a dereferenced schema', () => {
      const schema = service.dereferenceSchema({
        type: JsonSchemaType.Object,
        definitions: {
          score: { type: JsonSchemaType.Number },
        },
        properties: {
          scores: {
            type: JsonSchemaType.Array,
            items: { $ref: '#/definitions/score' },
          },
        },
      });

      expect(service.parseValue(schema, { scores: ['1.5', 2] })).toEqual({
        scores: [1.5, 2],
      });
    });
  });

  describe('getItemsSchema', () => {
    it('should return a single items schema', () => {
      const schema: JsonSchema = {
        type: JsonSchemaType.Array,
        items: { type: JsonSchemaType.String },
      };

      expect(service.getItemsSchema(schema)).toEqual({
        type: JsonSchemaType.String,
      });
    });

    it('should throw when items is missing or a tuple', () => {
      expectThrownError(
        () => service.getItemsSchema({ type: JsonSchemaType.Array }),
        JsonSchemaPropertyError,
        {
          propertyId: '',
          message: '[json-schema-renderer] Array schema items must be a single schema.',
        },
      );
      expectThrownError(
        () =>
          service.getItemsSchema(
            {
              type: JsonSchemaType.Array,
              items: [{ type: JsonSchemaType.String }],
            },
            'tags',
          ),
        JsonSchemaPropertyError,
        {
          propertyId: 'tags',
          message: '[json-schema-renderer] Array schema items must be a single schema.',
        },
      );
    });
  });

  describe('resolvePropertySchema', () => {
    const name: JsonSchema = { type: JsonSchemaType.String, title: 'Name' };
    const line: JsonSchema = {
      type: JsonSchemaType.Object,
      required: ['sku'],
      properties: {
        sku: { type: JsonSchemaType.String, minLength: 3 },
        quantity: { type: JsonSchemaType.Integer, minimum: 1 },
      },
    };
    const rootSchema: JsonSchema = {
      type: JsonSchemaType.Object,
      properties: {
        personalInfo: {
          type: JsonSchemaType.Object,
          properties: {
            firstName: name,
          },
        },
        tags: {
          type: JsonSchemaType.Array,
          items: { type: JsonSchemaType.String },
        },
        orders: {
          type: JsonSchemaType.Array,
          items: {
            type: JsonSchemaType.Object,
            properties: {
              total: { type: JsonSchemaType.Number },
            },
          },
        },
        lines: {
          type: JsonSchemaType.Array,
          items: line,
        },
      },
    };

    it('should resolve a nested object property', () => {
      expect(service.resolvePropertySchema(rootSchema, 'personalInfo.firstName')).toEqual({
        type: JsonSchemaType.String,
        title: 'Name',
      });
    });

    it('should resolve an array path to the array schema', () => {
      expect(service.resolvePropertySchema(rootSchema, 'tags')).toEqual({
        type: JsonSchemaType.Array,
        items: { type: JsonSchemaType.String },
      });
      expect(service.resolvePropertySchema(rootSchema, 'tags.0')).toEqual({
        type: JsonSchemaType.Array,
        items: { type: JsonSchemaType.String },
      });
      expect(service.resolvePropertySchema(rootSchema, 'lines.0')).toEqual({
        type: JsonSchemaType.Array,
        items: line,
      });
    });

    it('should resolve object array item properties with or without indexes', () => {
      expect(service.resolvePropertySchema(rootSchema, 'orders.total')).toEqual({
        type: JsonSchemaType.Number,
      });
      expect(service.resolvePropertySchema(rootSchema, 'orders.0.total')).toEqual({
        type: JsonSchemaType.Number,
      });
      expect(service.resolvePropertySchema(rootSchema, 'lines.sku')).toEqual({
        type: JsonSchemaType.String,
        minLength: 3,
      });
      expect(service.resolvePropertySchema(rootSchema, 'lines.1.sku')).toEqual({
        type: JsonSchemaType.String,
        minLength: 3,
      });
      expect(service.resolvePropertySchema(rootSchema, 'lines.01.quantity')).toEqual({
        type: JsonSchemaType.Integer,
        minimum: 1,
      });
    });

    it('should throw when a property path is missing and name the original path', () => {
      expectThrownError(
        () => service.resolvePropertySchema(rootSchema, 'missing.path'),
        InvalidPropertyIdError,
        {
          propertyId: 'missing.path',
          message: '[json-schema-renderer] Unable to find property schema for "missing.path".',
        },
      );
      expectThrownError(
        () => service.resolvePropertySchema(rootSchema, 'lines.0.price'),
        InvalidPropertyIdError,
        {
          propertyId: 'lines.0.price',
          message: '[json-schema-renderer] Unable to find property schema for "lines.0.price".',
        },
      );
      expectThrownError(
        () => service.resolvePropertySchema(rootSchema, 'lines.price'),
        InvalidPropertyIdError,
        {
          propertyId: 'lines.price',
          message: '[json-schema-renderer] Unable to find property schema for "lines.price".',
        },
      );
    });

    test.each([
      { propertyId: 'personalInfo.firstName.extra', type: JsonSchemaType.String },
      { propertyId: 'tags.name', type: JsonSchemaType.String },
      { propertyId: 'tags.0.name', type: JsonSchemaType.String },
      { propertyId: 'orders.total.extra', type: JsonSchemaType.Number },
      { propertyId: 'orders.0.total.extra', type: JsonSchemaType.Number },
      { propertyId: 'lines.1.quantity.extra', type: JsonSchemaType.Integer },
    ])(
      'should throw when "$propertyId" is looked up on a non-object schema',
      ({ propertyId, type }) => {
        expectThrownError(
          () => service.resolvePropertySchema(rootSchema, propertyId),
          JsonSchemaTypeError,
          {
            propertyId,
            type,
            message:
              '[json-schema-renderer] Property schema must have type "object" to have properties.',
          },
        );
      },
    );

    it('should treat an index on a non-array property as a stripped no-op', () => {
      expect(service.resolvePropertySchema(rootSchema, 'personalInfo.0')).toEqual({
        type: JsonSchemaType.Object,
        properties: {
          firstName: name,
        },
      });
    });
  });

  describe('resolveParentPropertySchema', () => {
    const rootSchema: JsonSchema = {
      type: JsonSchemaType.Object,
      required: ['customerName', 'lines'],
      properties: {
        customerName: { type: JsonSchemaType.String },
        address: {
          type: JsonSchemaType.Object,
          required: ['street'],
          properties: {
            street: { type: JsonSchemaType.String, minLength: 3 },
          },
        },
        lines: {
          type: JsonSchemaType.Array,
          items: {
            type: JsonSchemaType.Object,
            required: ['sku'],
            properties: {
              sku: { type: JsonSchemaType.String, minLength: 3 },
              quantity: { type: JsonSchemaType.Integer, minimum: 1 },
            },
          },
        },
      },
    };

    it('should resolve the root schema as the parent of a top-level property', () => {
      expect(service.resolveParentPropertySchema(rootSchema, 'customerName')).toEqual(rootSchema);
    });

    it('should resolve nested object parents', () => {
      expect(service.resolveParentPropertySchema(rootSchema, 'address.street')).toEqual({
        type: JsonSchemaType.Object,
        required: ['street'],
        properties: {
          street: { type: JsonSchemaType.String, minLength: 3 },
        },
      });
    });

    it('should resolve array item object schemas as parents of item properties', () => {
      expect(service.resolveParentPropertySchema(rootSchema, 'lines.sku')).toEqual({
        type: JsonSchemaType.Object,
        required: ['sku'],
        properties: {
          sku: { type: JsonSchemaType.String, minLength: 3 },
          quantity: { type: JsonSchemaType.Integer, minimum: 1 },
        },
      });
      expect(service.resolveParentPropertySchema(rootSchema, 'lines.1.sku')).toEqual({
        type: JsonSchemaType.Object,
        required: ['sku'],
        properties: {
          sku: { type: JsonSchemaType.String, minLength: 3 },
          quantity: { type: JsonSchemaType.Integer, minimum: 1 },
        },
      });
    });

    test.each([
      { propertyId: '' },
      { propertyId: '.' },
      { propertyId: '.address' },
      { propertyId: 'address.' },
      { propertyId: 'address..street' },
    ])('should throw when "$propertyId" contains an empty path segment', ({ propertyId }) => {
      expectThrownError(
        () => service.resolveParentPropertySchema(rootSchema, propertyId),
        InvalidPropertyIdError,
        {
          propertyId,
          message: `[json-schema-renderer] Unable to find property schema for "${propertyId}".`,
        },
      );
    });

    it('should tag a root schema failure with an empty property id', () => {
      const invalidRootSchema: JsonSchema = {
        properties: {
          customerName: { type: JsonSchemaType.String },
        },
      };

      expectThrownError(
        () => service.resolveParentPropertySchema(invalidRootSchema, 'customerName'),
        JsonSchemaTypeError,
        {
          propertyId: '',
          type: undefined,
          message: '[json-schema-renderer] Property schema is missing a type.',
        },
      );
    });
  });
});
