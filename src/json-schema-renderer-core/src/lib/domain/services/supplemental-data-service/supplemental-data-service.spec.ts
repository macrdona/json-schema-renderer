import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type Mocked, vi } from 'vitest';
import { JsonSchema, JsonSchemaRendererError, JsonSchemaType } from '../../models';
import { LoggerService } from '../logger-service/logger-service';
import { SupplementalDataService } from './supplemental-data-service';

describe('SupplementalDataServiceTests', () => {
  let service: SupplementalDataService;
  let logger: Mocked<LoggerService>;

  const schema: JsonSchema = {
    type: JsonSchemaType.Object,
    definitions: {
      city: { type: JsonSchemaType.String },
    },
    properties: {
      name: { type: JsonSchemaType.String },
      age: { type: JsonSchemaType.Integer },
      profile: {
        type: JsonSchemaType.Object,
        properties: {
          city: { $ref: '#/definitions/city' },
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

    await TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
      providers: [SupplementalDataService, { provide: LoggerService, useValue: logger }],
    }).compileComponents();

    service = TestBed.inject(SupplementalDataService);
  });

  describe('initialize', () => {
    it('should store an empty object when supplemental data is not provided', () => {
      service.initialize(undefined, undefined);

      expect(service.getValue('name')).toBeUndefined();
      expect(logger.warn).not.toHaveBeenCalled();
    });

    it('should throw when supplemental data is provided without a schema', () => {
      expect(() => service.initialize(undefined, { name: 'Ada' })).toThrow(
        new JsonSchemaRendererError(
          'Supplemental data was provided without a supplemental data schema.',
        ),
      );
    });

    it('should throw when supplemental data is not an object', () => {
      expect(() => service.initialize(schema, [] as unknown as Record<string, unknown>)).toThrow(
        new JsonSchemaRendererError('Unable to parse value as object.'),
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

      expect(() => service.getValue('orders.0.total')).toThrow(
        new JsonSchemaRendererError('Property id "orders.0.total" is invalid.'),
      );
    });
  });
});
