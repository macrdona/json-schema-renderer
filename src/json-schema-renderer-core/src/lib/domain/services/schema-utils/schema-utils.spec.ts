import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { JsonSchema, JsonSchemaRendererError, JsonSchemaType } from '../../models';
import { SchemaUtils } from './schema-utils';

describe('SchemaUtilsTests', () => {
  let service: SchemaUtils;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    service = TestBed.inject(SchemaUtils);
  });

  describe('resolveRef', () => {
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
      expect(service.resolveRef(schema, '#/definitions/name')).toEqual({
        type: JsonSchemaType.String,
      });
    });

    it('should resolve nested definitions refs', () => {
      expect(
        service.resolveRef(schema, '#/definitions/person/definitions/address/definitions/city'),
      ).toEqual({ type: JsonSchemaType.String });
    });

    it('should reject non-definition refs', () => {
      expect(() => service.resolveRef(schema, '#/properties/firstName')).toThrow(
        JsonSchemaRendererError,
      );
    });

    it('should reject network refs', () => {
      expect(() => service.resolveRef(schema, 'https://example.com/schema.json')).toThrow(
        JsonSchemaRendererError,
      );
    });

    it('should reject missing definitions', () => {
      expect(() => service.resolveRef(schema, '#/definitions/missing')).toThrow(
        JsonSchemaRendererError,
      );
    });

    it('should reject refs that leave the definitions path', () => {
      expect(() => service.resolveRef(schema, '#/definitions/name/type')).toThrow(
        JsonSchemaRendererError,
      );
    });
  });

  describe('resolveSchema', () => {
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

      expect(() => service.resolveSchema(schema, { $ref: '#/definitions/a' })).toThrow(
        JsonSchemaRendererError,
      );
    });
  });

  describe('getPropertyType', () => {
    it('should return a single string type', () => {
      expect(service.getPropertyType({ type: JsonSchemaType.String })).toBe(JsonSchemaType.String);
    });

    it('should return the non-null type from a union', () => {
      expect(service.getPropertyType({ type: [JsonSchemaType.String, JsonSchemaType.Null] })).toBe(
        JsonSchemaType.String,
      );
    });

    it('should throw when type is missing', () => {
      expect(() => service.getPropertyType({})).toThrow(JsonSchemaRendererError);
    });

    it('should throw when type is null', () => {
      expect(() => service.getPropertyType({ type: JsonSchemaType.Null })).toThrow(
        JsonSchemaRendererError,
      );
    });

    it('should throw when multiple non-null types remain', () => {
      expect(() =>
        service.getPropertyType({ type: [JsonSchemaType.String, JsonSchemaType.Number] }),
      ).toThrow(JsonSchemaRendererError);
    });
  });

  describe('parseValue', () => {
    test.each([
      { value: 'hello', expected: 'hello' },
      { value: 12, expected: '12' },
      { value: true, expected: 'true' },
    ])('should parse string from $value', ({ value, expected }) => {
      expect(service.parseValue({ type: JsonSchemaType.String }, value)).toBe(expected);
    });

    it('should reject object values for string', () => {
      expect(() => service.parseValue({ type: JsonSchemaType.String }, {})).toThrow(
        JsonSchemaRendererError,
      );
    });

    test.each([
      { value: 3.5, expected: 3.5 },
      { value: '4.2', expected: 4.2 },
    ])('should parse number from $value', ({ value, expected }) => {
      expect(service.parseValue({ type: JsonSchemaType.Number }, value)).toBe(expected);
    });

    it('should reject non-numeric strings for number', () => {
      expect(() => service.parseValue({ type: JsonSchemaType.Number }, 'abc')).toThrow(
        JsonSchemaRendererError,
      );
    });

    it('should parse integers', () => {
      expect(service.parseValue({ type: JsonSchemaType.Integer }, '7')).toBe(7);
    });

    it('should reject non-integer numbers', () => {
      expect(() => service.parseValue({ type: JsonSchemaType.Integer }, 1.5)).toThrow(
        JsonSchemaRendererError,
      );
    });

    test.each([
      { value: true, expected: true },
      { value: false, expected: false },
      { value: 'TRUE', expected: true },
      { value: 'False', expected: false },
    ])('should parse boolean from $value', ({ value, expected }) => {
      expect(service.parseValue({ type: JsonSchemaType.Boolean }, value)).toBe(expected);
    });

    it('should reject invalid boolean strings', () => {
      expect(() => service.parseValue({ type: JsonSchemaType.Boolean }, 'yes')).toThrow(
        JsonSchemaRendererError,
      );
    });

    it('should parse arrays of primitives', () => {
      expect(
        service.parseValue({ type: JsonSchemaType.Array, items: { type: JsonSchemaType.Number } }, [
          '1',
          2,
        ]),
      ).toEqual([1, 2]);
    });

    it('should reject arrays without a single items schema', () => {
      expect(() => service.parseValue({ type: JsonSchemaType.Array }, [])).toThrow(
        JsonSchemaRendererError,
      );
    });

    it('should reject arrays with object items', () => {
      expect(() =>
        service.parseValue({ type: JsonSchemaType.Array, items: { type: JsonSchemaType.Object } }, [
          {},
        ]),
      ).toThrow(JsonSchemaRendererError);
    });

    it('should reject non-array values for array', () => {
      expect(() =>
        service.parseValue(
          { type: JsonSchemaType.Array, items: { type: JsonSchemaType.String } },
          'nope',
        ),
      ).toThrow(JsonSchemaRendererError);
    });

    it('should parse objects using declared properties', () => {
      expect(
        service.parseValue(
          {
            type: JsonSchemaType.Object,
            properties: {
              age: { type: JsonSchemaType.Integer },
            },
          },
          { age: '9', ignored: true },
        ),
      ).toEqual({ age: 9 });
    });

    it('should reject non-objects for object', () => {
      expect(() => service.parseValue({ type: JsonSchemaType.Object }, [])).toThrow(
        JsonSchemaRendererError,
      );
    });

    it('should accept jsonb objects as-is', () => {
      const value = { nested: { ok: true } };

      expect(service.parseValue({ type: JsonSchemaType.Jsonb }, value)).toEqual(value);
    });

    it('should reject non-objects for jsonb', () => {
      expect(() => service.parseValue({ type: JsonSchemaType.Jsonb }, 'nope')).toThrow(
        JsonSchemaRendererError,
      );
    });

    test.each([
      { type: [JsonSchemaType.String, JsonSchemaType.Null] as const },
      { type: [JsonSchemaType.Number, JsonSchemaType.Null] as const },
      { type: [JsonSchemaType.Integer, JsonSchemaType.Null] as const },
      { type: [JsonSchemaType.Boolean, JsonSchemaType.Null] as const },
    ])('should preserve null for nullable $type schemas', ({ type }) => {
      expect(service.parseValue({ type: [...type] }, null)).toBeNull();
    });

    it('should preserve null for nullable object schemas', () => {
      expect(
        service.parseValue(
          {
            type: [JsonSchemaType.Object, JsonSchemaType.Null],
            properties: {
              name: { type: JsonSchemaType.String },
            },
          },
          null,
        ),
      ).toBeNull();
    });

    it('should preserve null for nullable array item values', () => {
      expect(
        service.parseValue(
          {
            type: JsonSchemaType.Array,
            items: { type: [JsonSchemaType.String, JsonSchemaType.Null] },
          },
          ['a', null, 'b'],
        ),
      ).toEqual(['a', null, 'b']);
    });

    it('should reject null for non-nullable schemas', () => {
      expect(() => service.parseValue({ type: JsonSchemaType.String }, null)).toThrow(
        JsonSchemaRendererError,
      );
    });

    it('should resolve property $refs when parsing objects', () => {
      const schema: JsonSchema = {
        type: JsonSchemaType.Object,
        definitions: {
          age: { type: JsonSchemaType.Integer },
        },
        properties: {
          age: { $ref: '#/definitions/age' },
        },
      };

      expect(service.parseValue(schema, { age: '9' })).toEqual({ age: 9 });
    });

    it('should resolve array item $refs when parsing arrays', () => {
      const schema: JsonSchema = {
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
      };

      expect(service.parseValue(schema, { scores: ['1.5', 2] })).toEqual({ scores: [1.5, 2] });
    });
  });
});
