import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type Mocked, vi } from 'vitest';
import {
  InvalidPropertyIdError,
  JsonSchema,
  JsonSchemaParserError,
  JsonSchemaRefResolutionError,
  JsonSchemaRendererCoreError,
  JsonSchemaType,
} from '../../models';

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
import { LoggerService } from '../logger-service/logger-service';
import { SchemaService } from '../schema-service/schema-service';
import { SupplementalDataService } from './supplemental-data-service';

describe('SupplementalDataServiceTests', () => {
  let service: SupplementalDataService;
  let logger: Mocked<LoggerService>;
  let schemaService: Mocked<SchemaService>;

  const schema: JsonSchema = {
    type: JsonSchemaType.Object,
    properties: {
      name: { type: JsonSchemaType.String },
      age: { type: JsonSchemaType.Integer },
      profile: {
        type: JsonSchemaType.Object,
        properties: {
          city: { type: JsonSchemaType.String },
          active: { type: JsonSchemaType.Boolean },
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
    },
  };

  beforeEach(async () => {
    logger = {
      error: vi.fn(),
      warn: vi.fn(),
      debug: vi.fn(),
      trace: vi.fn(),
    } as unknown as Mocked<LoggerService>;
    schemaService = {
      cloneAndDereferenceSchema: vi.fn((value: JsonSchema) => value),
    } as unknown as Mocked<SchemaService>;

    await TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        SupplementalDataService,
        { provide: LoggerService, useValue: logger },
        { provide: SchemaService, useValue: schemaService },
      ],
    }).compileComponents();

    service = TestBed.inject(SupplementalDataService);
  });

  describe('initialize', () => {
    it('should store an empty object when supplemental data is not provided', () => {
      service.initialize(undefined, undefined);

      expect(service.getValue('name')).toBeUndefined();
      expect(logger.warn).not.toHaveBeenCalled();
    });

    test.each([
      { schemaProvided: true, data: null },
      { schemaProvided: true, data: undefined },
      { schemaProvided: false, data: null },
      { schemaProvided: false, data: undefined },
    ])(
      'should not throw or warn when data is $data and schema provided is $schemaProvided',
      ({ schemaProvided, data }) => {
        const act = (): void => service.initialize(schemaProvided ? schema : undefined, data);

        expect(act).not.toThrow();
        expect(service.getValue('name')).toBeUndefined();
        expect(service.hasProperty('name')).toBe(false);
        expect(logger.warn).not.toHaveBeenCalled();
        expect(schemaService.cloneAndDereferenceSchema).not.toHaveBeenCalled();
      },
    );

    it('should store empty data for an empty object', () => {
      service.initialize(schema, {});

      expect(service.getValue('name')).toBeUndefined();
      expect(service.hasProperty('name')).toBe(false);
    });

    it('should throw when initialized again', () => {
      service.initialize(schema, { name: 'Ada' });

      expectThrownError(
        () => service.initialize(schema, { name: 'Grace' }),
        JsonSchemaRendererCoreError,
        { message: '[json-schema-renderer] Supplemental data has already been initialized.' },
      );
      expect(service.getValue('name')).toBe('Ada');
    });

    it('should throw when the schema root type is not object', () => {
      expectThrownError(
        () => service.initialize({ type: JsonSchemaType.String }, { name: 'Ada' }),
        JsonSchemaParserError,
        {
          propertyId: '',
          type: JsonSchemaType.Object,
          message: '[json-schema-renderer] Unable to parse value as object.',
        },
      );
    });

    it('should throw when supplemental data is provided without a schema', () => {
      expectThrownError(
        () => service.initialize(undefined, { name: 'Ada' }),
        JsonSchemaRendererCoreError,
        {
          message:
            '[json-schema-renderer] Supplemental data was provided without a supplemental data schema.',
        },
      );
    });

    it('should throw when supplemental data is not an object', () => {
      expectThrownError(
        () => service.initialize(schema, [] as unknown as Record<string, unknown>),
        JsonSchemaParserError,
        {
          propertyId: '',
          type: JsonSchemaType.Object,
          message: '[json-schema-renderer] Unable to parse value as object.',
        },
      );
    });

    it('should parse using the schema returned by cloneAndDereferenceSchema', () => {
      const dereferenced: JsonSchema = {
        type: JsonSchemaType.Object,
        properties: {
          name: { type: JsonSchemaType.Integer },
        },
      };
      schemaService.cloneAndDereferenceSchema.mockReturnValue(dereferenced);

      service.initialize(schema, { name: '9' });

      expect(schemaService.cloneAndDereferenceSchema).toHaveBeenCalledWith(schema);
      expect(service.getValue('name')).toBe(9);
    });

    it('should throw when cloneAndDereferenceSchema cannot resolve a $ref', () => {
      schemaService.cloneAndDereferenceSchema.mockImplementation(() => {
        throw new JsonSchemaRefResolutionError(
          'Unable to resolve $ref: #/definitions/missing',
          '',
          '#/definitions/missing',
        );
      });

      expectThrownError(
        () => service.initialize(schema, { name: 'Ada' }),
        JsonSchemaRefResolutionError,
        {
          propertyId: '',
          $ref: '#/definitions/missing',
          message: '[json-schema-renderer] Unable to resolve $ref: #/definitions/missing',
        },
      );
    });

    it('should parse values from the supplemental schema and omit failures', () => {
      service.initialize(schema, {
        name: 'Ada',
        age: 'nope',
        profile: { city: 'London', active: 'TRUE' },
        tags: ['a', 2, {}],
        orders: [{ total: '1.5' }, { total: 'bad' }, 'nope'],
        ignored: true,
      });

      expect(service.getValue('name')).toBe('Ada');
      expect(service.getValue('age')).toBeUndefined();
      expect(service.getValue('profile')).toEqual({ city: 'London', active: true });
      expect(service.getValue('tags')).toEqual(['a', '2']);
      expect(service.getValue('orders')).toEqual([{ total: 1.5 }, {}]);
      expect(logger.warn).toHaveBeenCalledWith(
        'Unable to parse supplemental data at property path "age".',
      );
      expect(logger.warn).toHaveBeenCalledWith(
        'Unable to parse supplemental data at property path "tags.2".',
      );
      expect(logger.warn).toHaveBeenCalledWith(
        'Unable to parse supplemental data at property path "orders.1.total".',
      );
      expect(logger.warn).toHaveBeenCalledWith(
        'Unable to parse supplemental data at property path "orders.2".',
      );
    });
  });

  describe('getValue', () => {
    it('should return a cloned value for a property path', () => {
      service.initialize(schema, { profile: { city: 'London', active: true } });

      const profile = service.getValue('profile') as { city: string };
      profile.city = 'Paris';

      expect(service.getValue('profile.city')).toBe('London');
      expect(service.getValue('missing')).toBeUndefined();
    });

    it('should return undefined when the service has not been initialized', () => {
      expect(service.getValue('name')).toBeUndefined();
    });

    it('should throw when the property id does not match the property id pattern', () => {
      service.initialize(schema, { name: 'Ada' });

      expectThrownError(() => service.getValue('orders.0.total'), InvalidPropertyIdError, {
        propertyId: 'orders.0.total',
        message: '[json-schema-renderer] Property id "orders.0.total" is invalid.',
      });
    });

    it('should return a cloned array value', () => {
      service.initialize(schema, { tags: ['a', 'b'] });

      const tags = service.getValue('tags') as string[];
      tags.push('c');

      expect(service.getValue('tags')).toEqual(['a', 'b']);
    });
  });

  describe('hasProperty', () => {
    it('should return true for a present top level property', () => {
      service.initialize(schema, { name: 'Ada' });

      expect(service.hasProperty('name')).toBe(true);
    });

    it('should return false for an absent property', () => {
      service.initialize(schema, { name: 'Ada' });

      expect(service.hasProperty('age')).toBe(false);
    });

    it('should return true for a present nested property', () => {
      service.initialize(schema, { profile: { city: 'London' } });

      expect(service.hasProperty('profile')).toBe(true);
      expect(service.hasProperty('profile.city')).toBe(true);
    });

    it('should return false for an absent nested property', () => {
      service.initialize(schema, { profile: { city: 'London' } });

      expect(service.hasProperty('profile.active')).toBe(false);
    });

    it('should return false when the parent property is absent', () => {
      service.initialize(schema, { name: 'Ada' });

      expect(service.hasProperty('profile.city')).toBe(false);
    });

    it('should return false when traversing past a scalar value', () => {
      service.initialize(schema, { name: 'Ada', age: 30 });

      expect(service.hasProperty('name.first')).toBe(false);
      expect(service.hasProperty('age.value.deep')).toBe(false);
    });

    it('should return false when traversing into an array value', () => {
      service.initialize(schema, { tags: ['a'] });

      expect(service.hasProperty('tags')).toBe(true);
      expect(service.hasProperty('tags.length')).toBe(false);
    });

    it('should return false for a property whose value failed to parse', () => {
      service.initialize(schema, { age: 'nope' });

      expect(service.hasProperty('age')).toBe(false);
    });

    it('should return false for properties outside the schema', () => {
      service.initialize(schema, { ignored: true });

      expect(service.hasProperty('ignored')).toBe(false);
    });

    it('should return false when the service has not been initialized', () => {
      expect(service.hasProperty('name')).toBe(false);
    });

    it('should not match inherited object members', () => {
      service.initialize(schema, { name: 'Ada' });

      expect(service.hasProperty('toString')).toBe(false);
      expect(service.hasProperty('constructor')).toBe(false);
    });

    test.each([
      { propertyId: '' },
      { propertyId: 'orders.0.total' },
      { propertyId: '.name' },
      { propertyId: 'name.' },
      { propertyId: '1name' },
      { propertyId: 'a b' },
    ])('should throw when the property id is "$propertyId"', ({ propertyId }) => {
      service.initialize(schema, { name: 'Ada' });

      expectThrownError(() => service.hasProperty(propertyId), InvalidPropertyIdError, {
        propertyId,
        message: `[json-schema-renderer] Property id "${propertyId}" is invalid.`,
      });
    });
  });
});
