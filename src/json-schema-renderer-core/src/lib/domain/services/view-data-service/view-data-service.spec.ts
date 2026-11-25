import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ElementType,
  InvalidPropertyIdError,
  JsonSchema,
  JsonSchemaParserError,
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
import { SchemaService } from '../schema-service/schema-service';
import { SystemConfigurationService } from '../system-configuration-service/system-configuration-service';
import { ViewDataService } from './view-data-service';

describe('ViewDataServiceTests', () => {
  let service: ViewDataService;

  const schema: JsonSchema = {
    type: JsonSchemaType.Object,
    properties: {
      name: { type: [JsonSchemaType.String, JsonSchemaType.Null] },
      details: {
        type: JsonSchemaType.Object,
        properties: {
          city: { type: JsonSchemaType.String },
        },
      },
      summary: {
        type: JsonSchemaType.Array,
        items: {
          type: JsonSchemaType.Object,
          properties: {
            amount: { type: JsonSchemaType.Number },
          },
        },
      },
    },
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
      providers: [ViewDataService, SystemConfigurationService],
    }).compileComponents();

    const schemaService = TestBed.inject(SchemaService);
    const systemConfigurationService = TestBed.inject(SystemConfigurationService);
    schemaService.initialize(systemConfigurationService.getInstanceId(), {
      viewDataSchema: schema,
      uiSchema: {
        elementType: ElementType.Layout,
        layoutSelector: 'column-layout',
        elements: [],
      },
    });
    service = TestBed.inject(ViewDataService);
  });

  describe('initialize', () => {
    it('should parse view data from the data schema', () => {
      service.initialize({
        name: 'Ada',
        details: { city: 'London' },
        summary: [{ amount: '12.5' }],
        ignored: true,
      });

      expect(service.getValue('name')).toBe('Ada');
      expect(service.getValue('details')).toEqual({ city: 'London' });
      expect(service.getValue('summary')).toEqual([{ amount: 12.5 }]);
      expect(service.getValue('ignored')).toBeUndefined();
    });

    it('should store an empty object when view data is not provided', () => {
      service.initialize(undefined);

      expect(service.getValue('name')).toBeUndefined();
    });

    it('should throw when initialized again', () => {
      service.initialize({ name: 'Ada' });

      expectThrownError(() => service.initialize({ name: 'Grace' }), JsonSchemaRendererCoreError, {
        message: '[json-schema-renderer] View data has already been initialized.',
      });
      expect(service.getValue('name')).toBe('Ada');
    });

    it('should throw when a value cannot be parsed', () => {
      expectThrownError(
        () => service.initialize({ summary: [{ amount: 'bad' }] }),
        JsonSchemaParserError,
        {
          propertyId: 'summary.0.amount',
          type: JsonSchemaType.Number,
          message: '[json-schema-renderer] Unable to parse value as number.',
        },
      );
      expect(service.getValue('summary')).toBeUndefined();
    });

    it('should throw when view data is not an object', () => {
      expectThrownError(
        () => service.initialize([] as unknown as Record<string, unknown>),
        JsonSchemaParserError,
        {
          propertyId: '',
          type: JsonSchemaType.Object,
          message: '[json-schema-renderer] Unable to parse value as object.',
        },
      );
    });
  });

  describe('hasProperty', () => {
    it('should report properties present in the parsed value map, including null', () => {
      service.initialize({ name: null, details: { city: 'London' } });

      expect(service.hasProperty('name')).toBe(true);
      expect(service.hasProperty('details')).toBe(true);
      expect(service.hasProperty('details.city')).toBe(true);
      expect(service.hasProperty('summary')).toBe(false);
      expect(service.hasProperty('missing')).toBe(false);
    });
  });

  describe('getValue', () => {
    it('should return a cloned value for a property id', () => {
      service.initialize({ details: { city: 'London' }, summary: [{ amount: 2 }] });

      const details = service.getValue('details') as { city: string };
      details.city = 'Paris';

      expect(service.getValue('details.city')).toBe('London');
      expect(service.getValue('missing')).toBeUndefined();
    });

    it('should return undefined when the service has not been initialized', () => {
      expect(service.getValue('name')).toBeUndefined();
    });

    it('should throw when the property id does not match the property id pattern', () => {
      service.initialize({ summary: [{ amount: 2 }] });

      expectThrownError(() => service.getValue('summary.0.amount'), InvalidPropertyIdError, {
        propertyId: 'summary.0.amount',
        message: '[json-schema-renderer] Property id "summary.0.amount" is invalid.',
      });
    });
  });
});
