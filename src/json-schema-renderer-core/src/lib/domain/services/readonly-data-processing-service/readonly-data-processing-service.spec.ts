import { Injectable, NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  InvalidPropertyIdError,
  JsonSchema,
  JsonSchemaParserError,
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
import { ReadonlyDataProcessingService } from './readonly-data-processing-service';

interface ParseFailure {
  propertyPath: string;
  message: string;
}

@Injectable()
class TestReadonlyDataProcessingService extends ReadonlyDataProcessingService {
  readonly failures: ParseFailure[] = [];

  load(schema: JsonSchema, data: Record<string, unknown>): void {
    this.parseData(schema, data);
  }

  protected override handleParseError(propertyPath: string, error: unknown): void {
    this.failures.push({
      propertyPath,
      message: error instanceof Error ? error.message : String(error),
    });
  }
}

describe('ReadonlyDataProcessingServiceTests', () => {
  let service: TestReadonlyDataProcessingService;

  const schema: JsonSchema = {
    type: JsonSchemaType.Object,
    definitions: {
      city: { type: JsonSchemaType.String },
    },
    properties: {
      name: { type: JsonSchemaType.String },
      nickname: { type: [JsonSchemaType.String, JsonSchemaType.Null] },
      profile: {
        type: JsonSchemaType.Object,
        properties: {
          city: { $ref: '#/definitions/city' },
          address: {
            type: JsonSchemaType.Object,
            properties: {
              street: { type: JsonSchemaType.String },
            },
          },
        },
      },
      tags: { type: JsonSchemaType.Array, items: { type: JsonSchemaType.String } },
      noItems: { type: JsonSchemaType.Array },
      tupleItems: { type: JsonSchemaType.Array, items: [{ type: JsonSchemaType.String }] },
    },
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
      providers: [TestReadonlyDataProcessingService],
    }).compileComponents();

    service = TestBed.inject(TestReadonlyDataProcessingService);
  });

  describe('getValue', () => {
    it('should return undefined before any data is loaded', () => {
      expect(service.getValue('name')).toBeUndefined();
    });

    it('should return a deep cloned nested value', () => {
      service.load(schema, { profile: { city: 'London', address: { street: 'Baker' } } });

      const address = service.getValue('profile.address') as { street: string };
      address.street = 'Changed';

      expect(service.getValue('profile.address.street')).toBe('Baker');
    });

    it('should return undefined when traversing past a scalar', () => {
      service.load(schema, { name: 'Ada' });

      expect(service.getValue('name.first')).toBeUndefined();
    });

    it('should return null for a nullable property loaded as null', () => {
      service.load(schema, { nickname: null });

      expect(service.getValue('nickname')).toBeNull();
    });

    it('should resolve $ref property schemas when loading nested data', () => {
      service.load(schema, { profile: { city: 12 } });

      expect(service.getValue('profile.city')).toBe('12');
    });

    test.each([{ propertyId: '' }, { propertyId: 'tags.0' }, { propertyId: 'a..b' }])(
      'should throw when the property id is "$propertyId"',
      ({ propertyId }) => {
        expectThrownError(() => service.getValue(propertyId), InvalidPropertyIdError, {
          propertyId,
          message: `[json-schema-renderer] Property id "${propertyId}" is invalid.`,
        });
      },
    );
  });

  describe('hasProperty', () => {
    it('should return true for a property loaded as null', () => {
      service.load(schema, { nickname: null });

      expect(service.hasProperty('nickname')).toBe(true);
    });

    it('should return false for a missing nested property', () => {
      service.load(schema, { profile: { city: 'London' } });

      expect(service.hasProperty('profile.address.street')).toBe(false);
    });

    it('should return true for a deeply nested property', () => {
      service.load(schema, { profile: { address: { street: 'Baker' } } });

      expect(service.hasProperty('profile.address.street')).toBe(true);
    });

    it('should return false when traversing past a null value', () => {
      service.load(schema, { nickname: null });

      expect(service.hasProperty('nickname.value')).toBe(false);
    });

    it('should throw when the property id is invalid', () => {
      expectThrownError(() => service.hasProperty('1name'), InvalidPropertyIdError, {
        propertyId: '1name',
        message: '[json-schema-renderer] Property id "1name" is invalid.',
      });
    });
  });

  describe('parseData', () => {
    it('should throw when the root schema is not an object', () => {
      expectThrownError(
        () => service.load({ type: JsonSchemaType.Array }, {}),
        JsonSchemaParserError,
        {
          propertyId: '',
          type: JsonSchemaType.Object,
          message: '[json-schema-renderer] Unable to parse value as object.',
        },
      );
    });

    it('should replace previously loaded values', () => {
      service.load(schema, { name: 'Ada' });

      service.load(schema, { nickname: 'Countess' });

      expect(service.hasProperty('name')).toBe(false);
      expect(service.getValue('nickname')).toBe('Countess');
    });

    it('should report a null value for a non-nullable property and keep siblings', () => {
      service.load(schema, { name: null, nickname: 'Ada' });

      expect(service.failures).toEqual([
        {
          propertyPath: 'name',
          message: '[json-schema-renderer] Unable to parse null for a non-nullable schema.',
        },
      ]);
      expect(service.hasProperty('name')).toBe(false);
      expect(service.getValue('nickname')).toBe('Ada');
    });

    test.each([
      { propertyName: 'profile', value: 'nope', message: 'Unable to parse value as object.' },
      { propertyName: 'profile', value: ['a'], message: 'Unable to parse value as object.' },
      { propertyName: 'tags', value: 'nope', message: 'Unable to parse value as array.' },
      { propertyName: 'tags', value: { a: 1 }, message: 'Unable to parse value as array.' },
    ])(
      'should report $message for $propertyName with $value',
      ({ propertyName, value, message }) => {
        service.load(schema, { [propertyName]: value });

        expect(service.failures).toEqual([
          { propertyPath: propertyName, message: `[json-schema-renderer] ${message}` },
        ]);
        expect(service.hasProperty(propertyName)).toBe(false);
      },
    );

    test.each([{ propertyName: 'noItems' }, { propertyName: 'tupleItems' }])(
      'should report invalid array items for $propertyName',
      ({ propertyName }) => {
        service.load(schema, { [propertyName]: ['a'] });

        expect(service.failures).toEqual([
          {
            propertyPath: propertyName,
            message: '[json-schema-renderer] Array schema items must be a single schema.',
          },
        ]);
        expect(service.hasProperty(propertyName)).toBe(false);
      },
    );

    it('should report failing nested object and array item paths', () => {
      service.load(schema, {
        profile: { city: {}, address: { street: 'Baker' } },
        tags: ['a', {}, 'c'],
      });

      expect(service.failures.map((failure) => failure.propertyPath)).toEqual([
        'profile.city',
        'tags.1',
      ]);
      expect(service.getValue('profile')).toEqual({ address: { street: 'Baker' } });
      expect(service.getValue('tags')).toEqual(['a', 'c']);
    });

    it('should ignore keys that are not declared in the schema', () => {
      service.load(schema, { name: 'Ada', undeclared: 'x' });

      expect(service.hasProperty('undeclared')).toBe(false);
      expect(service.failures).toEqual([]);
    });
  });
});
