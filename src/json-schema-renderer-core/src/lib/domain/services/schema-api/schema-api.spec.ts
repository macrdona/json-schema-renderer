import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type Mocked, vi } from 'vitest';
import { JsonSchema, JsonSchemaRendererError, JsonSchemaType } from '../../models';
import { SchemaService } from '../schema-service/schema-service';
import { SchemaUtils } from '../schema-utils/schema-utils';
import { SchemaApi } from './schema-api';

describe('SchemaApiTests', () => {
  let service: SchemaApi;
  let schemaService: Mocked<SchemaService>;
  let schemaUtils: Mocked<SchemaUtils>;

  const dataSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    definitions: {
      name: { type: JsonSchemaType.String },
    },
    properties: {
      personalInfo: {
        type: JsonSchemaType.Object,
        properties: {
          firstName: { $ref: '#/definitions/name' },
        },
      },
    },
  };

  beforeEach(async () => {
    schemaService = {
      getDataSchema: vi.fn(),
      initialize: vi.fn(),
    } as unknown as Mocked<SchemaService>;
    schemaUtils = {
      resolveRef: vi.fn(),
      resolveSchema: vi.fn(),
      getPropertyType: vi.fn(),
      parseValue: vi.fn(),
    } as unknown as Mocked<SchemaUtils>;

    await TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        SchemaApi,
        { provide: SchemaService, useValue: schemaService },
        { provide: SchemaUtils, useValue: schemaUtils },
      ],
    }).compileComponents();

    service = TestBed.inject(SchemaApi);
  });

  describe('getDataSchema', () => {
    it('should delegate to SchemaService', () => {
      schemaService.getDataSchema.mockReturnValue(dataSchema);

      expect(service.getDataSchema()).toEqual(dataSchema);
      expect(schemaService.getDataSchema).toHaveBeenCalledOnce();
    });
  });

  describe('getPropertySchema', () => {
    it('should return a nested property schema and resolve refs', () => {
      schemaService.getDataSchema.mockReturnValue(dataSchema);
      schemaUtils.resolveSchema
        .mockReturnValueOnce(dataSchema)
        .mockReturnValueOnce({
          type: JsonSchemaType.Object,
          properties: {
            firstName: { $ref: '#/definitions/name' },
          },
        })
        .mockReturnValueOnce({ type: JsonSchemaType.String });

      const result = service.getPropertySchema('personalInfo.firstName');

      expect(schemaUtils.resolveSchema).toHaveBeenCalled();
      expect(result).toEqual({ type: JsonSchemaType.String });
    });

    it('should return a defensive copy of the resolved property schema', () => {
      schemaService.getDataSchema.mockReturnValue(dataSchema);
      const resolved = { type: JsonSchemaType.String, title: 'Name' };
      schemaUtils.resolveSchema.mockReturnValueOnce(dataSchema).mockReturnValueOnce(resolved);

      const result = service.getPropertySchema('personalInfo');
      result.title = 'Changed';

      expect(resolved.title).toBe('Name');
    });

    it('should throw when a property path is missing', () => {
      schemaService.getDataSchema.mockReturnValue(dataSchema);
      schemaUtils.resolveSchema.mockReturnValue(dataSchema);

      expect(() => service.getPropertySchema('missing.path')).toThrow(JsonSchemaRendererError);
    });
  });
});
