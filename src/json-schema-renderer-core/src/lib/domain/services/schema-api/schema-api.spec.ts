import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type Mocked, vi } from 'vitest';
import { JsonSchema, JsonSchemaType } from '../../models';
import { SchemaService } from '../schema-service/schema-service';
import { SystemConfigurationService } from '../system-configuration-service/system-configuration-service';
import { SchemaApi } from './schema-api';

describe('SchemaApiTests', () => {
  let service: SchemaApi;
  let schemaService: Mocked<SchemaService>;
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
      getPropertySchema: vi.fn(),
      validateElementOptions: vi.fn(),
    } as unknown as Mocked<SchemaService>;
    systemConfigurationService = {
      getInstanceId: vi.fn().mockReturnValue(instanceId),
    } as unknown as Mocked<SystemConfigurationService>;

    await TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        SchemaApi,
        { provide: SchemaService, useValue: schemaService },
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
    it('should delegate to SchemaService using the instance id', () => {
      const propertySchema: JsonSchema = { type: JsonSchemaType.String };
      schemaService.getPropertySchema.mockReturnValue(propertySchema);

      expect(service.getPropertySchema('personalInfo.firstName')).toEqual(propertySchema);
      expect(systemConfigurationService.getInstanceId).toHaveBeenCalledOnce();
      expect(schemaService.getPropertySchema).toHaveBeenCalledWith(
        instanceId,
        'personalInfo.firstName',
      );
    });

    it('should delegate indexed property ids to SchemaService', () => {
      const propertySchema: JsonSchema = { type: JsonSchemaType.Number };
      schemaService.getPropertySchema.mockReturnValue(propertySchema);

      expect(service.getPropertySchema('orders.0.total')).toEqual(propertySchema);
      expect(schemaService.getPropertySchema).toHaveBeenCalledWith(instanceId, 'orders.0.total');
    });
  });

  describe('validateElementOptions', () => {
    it('should delegate to SchemaService', () => {
      const optionsSchema: JsonSchema = {
        type: JsonSchemaType.Object,
        properties: { label: { type: JsonSchemaType.String } },
      };
      const options = { label: 'Name' };

      service.validateElementOptions('text-input', optionsSchema, options);

      expect(schemaService.validateElementOptions).toHaveBeenCalledWith(
        'text-input',
        optionsSchema,
        options,
      );
    });
  });
});
