import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type Mocked, vi } from 'vitest';
import { JsonSchema, JsonSchemaRendererError, JsonSchemaType } from '../../models';
import { SchemaService } from '../schema-service/schema-service';
import { SchemaUtils } from '../schema-utils/schema-utils';
import { SystemConfigurationService } from '../system-configuration-service/system-configuration-service';
import { SchemaApi } from './schema-api';

describe('SchemaApiTests', () => {
  let service: SchemaApi;
  let schemaService: Mocked<SchemaService>;
  let schemaUtils: Mocked<SchemaUtils>;
  let systemConfigurationService: Mocked<SystemConfigurationService>;

  const instanceId = 'instance-1';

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
    } as unknown as Mocked<SchemaService>;
    schemaUtils = {
      resolveRef: vi.fn(),
      resolveSchema: vi.fn(),
      getPropertyType: vi.fn(),
      parseValue: vi.fn(),
    } as unknown as Mocked<SchemaUtils>;
    systemConfigurationService = {
      getInstanceId: vi.fn().mockReturnValue(instanceId),
    } as unknown as Mocked<SystemConfigurationService>;

    await TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        SchemaApi,
        { provide: SchemaService, useValue: schemaService },
        { provide: SchemaUtils, useValue: schemaUtils },
        { provide: SystemConfigurationService, useValue: systemConfigurationService },
      ],
    }).compileComponents();

    service = TestBed.inject(SchemaApi);
  });

  describe('getDataSchema', () => {
    it('should delegate to SchemaService using the instance id', () => {
      schemaService.getDataSchema.mockReturnValue(dataSchema);

      expect(service.getDataSchema()).toEqual(dataSchema);
      expect(systemConfigurationService.getInstanceId).toHaveBeenCalledOnce();
      expect(schemaService.getDataSchema).toHaveBeenCalledWith(instanceId);
    });
  });

  describe('getPropertySchema', () => {
    beforeEach(() => {
      schemaService.getDataSchema.mockReturnValue(dataSchema);
    });

    it('should return a nested property schema and resolve refs', () => {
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
      const resolved = { type: JsonSchemaType.String, title: 'Name' };
      schemaUtils.resolveSchema.mockReturnValueOnce(dataSchema).mockReturnValueOnce(resolved);

      const result = service.getPropertySchema('personalInfo');
      result.title = 'Changed';

      expect(resolved.title).toBe('Name');
    });

    it('should throw when a property path is missing', () => {
      schemaUtils.resolveSchema.mockReturnValue(dataSchema);

      expect(() => service.getPropertySchema('missing.path')).toThrow(JsonSchemaRendererError);
    });
  });
});
