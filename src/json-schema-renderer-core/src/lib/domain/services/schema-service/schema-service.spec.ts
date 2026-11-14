import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ElementType,
  FormDefinition,
  JsonSchemaRendererError,
  JsonSchemaType,
  SchemaValidationError,
} from '../../models';
import { SchemaService } from './schema-service';

describe('SchemaServiceTests', () => {
  let service: SchemaService;

  const instanceId = 'instance-1';

  const validDefinition: FormDefinition = {
    jsonSchema: {
      type: JsonSchemaType.Object,
      properties: {
        firstName: { type: JsonSchemaType.String },
      },
    },
    uiSchema: {
      elementType: ElementType.Layout,
      layoutSelector: 'vertical-layout',
      elements: [
        {
          elementType: ElementType.Control,
          controlId: 'firstName',
          controlSelector: 'text-input',
        },
      ],
    },
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    service = TestBed.inject(SchemaService);
  });

  describe('initialize', () => {
    it('should accept a valid form definition', () => {
      service.initialize(instanceId, validDefinition);

      expect(service.getDataSchema(instanceId)).toEqual(validDefinition.jsonSchema);
    });

    it('should accept boolean subschemas such as additionalProperties false', () => {
      service.initialize(instanceId, {
        ...validDefinition,
        jsonSchema: {
          type: JsonSchemaType.Object,
          additionalProperties: false,
          properties: {
            firstName: { type: JsonSchemaType.String },
          },
        },
      });

      expect(service.getDataSchema(instanceId)).toEqual({
        type: JsonSchemaType.Object,
        additionalProperties: false,
        properties: {
          firstName: { type: JsonSchemaType.String },
        },
      });
    });

    it('should store an owned copy of the data schema per instance id', () => {
      const jsonSchema = {
        type: JsonSchemaType.Object,
        properties: {
          firstName: { type: JsonSchemaType.String as string },
        },
      };
      service.initialize(instanceId, {
        ...validDefinition,
        jsonSchema: jsonSchema as FormDefinition['jsonSchema'],
      });

      jsonSchema.properties.firstName.type = JsonSchemaType.Number;

      expect(service.getDataSchema(instanceId)).toEqual({
        type: JsonSchemaType.Object,
        properties: {
          firstName: { type: JsonSchemaType.String },
        },
      });
    });

    it('should cache schemas independently per instance id', () => {
      const otherInstanceId = 'instance-2';
      service.initialize(instanceId, validDefinition);
      service.initialize(otherInstanceId, {
        ...validDefinition,
        jsonSchema: {
          type: JsonSchemaType.Object,
          properties: {
            lastName: { type: JsonSchemaType.String },
          },
        },
      });

      expect(service.getDataSchema(instanceId)).toEqual(validDefinition.jsonSchema);
      expect(service.getDataSchema(otherInstanceId)).toEqual({
        type: JsonSchemaType.Object,
        properties: {
          lastName: { type: JsonSchemaType.String },
        },
      });
    });

    it('should accept optional supplemental and view model schemas', () => {
      service.initialize(instanceId, {
        ...validDefinition,
        supplementalDataSchema: {
          type: JsonSchemaType.Object,
          properties: {
            role: { type: JsonSchemaType.String },
          },
        },
        viewModelSchema: {
          controls: [
            {
              controlId: 'firstName',
              bindings: [
                {
                  type: 'elementChange',
                  change: 'hidden',
                  rule: {
                    trigger: { event: 'onInit' },
                    condition: { const: true },
                  },
                },
              ],
            },
          ],
        },
      });

      expect(service.getDataSchema(instanceId)).toEqual(validDefinition.jsonSchema);
    });

    it('should reject an invalid ui schema', () => {
      expect(() =>
        service.initialize(instanceId, {
          ...validDefinition,
          uiSchema: {
            elementType: ElementType.Control,
            controlId: 'bad id',
            controlSelector: 'text-input',
          },
        }),
      ).toThrow(SchemaValidationError);
    });

    it('should reject a data schema whose root type is not object', () => {
      expect(() =>
        service.initialize(instanceId, {
          ...validDefinition,
          jsonSchema: { type: JsonSchemaType.String },
        }),
      ).toThrow(JsonSchemaRendererError);
    });

    it('should reject a supplemental schema whose root type is not object', () => {
      expect(() =>
        service.initialize(instanceId, {
          ...validDefinition,
          supplementalDataSchema: { type: JsonSchemaType.String },
        }),
      ).toThrow(JsonSchemaRendererError);
    });
  });

  describe('getDataSchema', () => {
    it('should throw when schemas are not initialized for the instance id', () => {
      expect(() => service.getDataSchema(instanceId)).toThrow(JsonSchemaRendererError);
    });

    it('should return a defensive copy', () => {
      service.initialize(instanceId, validDefinition);

      const first = service.getDataSchema(instanceId);
      const second = service.getDataSchema(instanceId);

      first.properties!['firstName'] = { type: JsonSchemaType.Number };

      expect(second).toEqual(validDefinition.jsonSchema);
      expect(service.getDataSchema(instanceId)).toEqual(validDefinition.jsonSchema);
    });
  });

  describe('clear', () => {
    it('should remove the cached schema for the instance id', () => {
      service.initialize(instanceId, validDefinition);

      service.clear(instanceId);

      expect(() => service.getDataSchema(instanceId)).toThrow(JsonSchemaRendererError);
    });

    it('should not affect other instance ids', () => {
      const otherInstanceId = 'instance-2';
      service.initialize(instanceId, validDefinition);
      service.initialize(otherInstanceId, validDefinition);

      service.clear(instanceId);

      expect(() => service.getDataSchema(instanceId)).toThrow(JsonSchemaRendererError);
      expect(service.getDataSchema(otherInstanceId)).toEqual(validDefinition.jsonSchema);
    });
  });

  describe('validateElementOptions', () => {
    it('should accept options that match the component schema', () => {
      expect(() =>
        service.validateElementOptions(
          'text-input',
          {
            type: JsonSchemaType.Object,
            properties: {
              label: { type: JsonSchemaType.String },
            },
            additionalProperties: false,
          },
          { label: 'Name' },
        ),
      ).not.toThrow();
    });

    it('should reject an options schema that is not a valid json schema', () => {
      expect(() =>
        service.validateElementOptions(
          'text-input',
          {
            type: 'not-a-type',
          } as never,
          { label: 'Name' },
        ),
      ).toThrow(SchemaValidationError);
    });

    it('should cache the validator by selector and reject invalid options', () => {
      const optionsSchema = {
        type: JsonSchemaType.Object,
        properties: {
          label: { type: JsonSchemaType.String },
        },
        additionalProperties: false,
      };

      service.validateElementOptions('text-input', optionsSchema, { label: 'Name' });

      expect(() =>
        service.validateElementOptions('text-input', optionsSchema, { label: 1 }),
      ).toThrow(SchemaValidationError);
    });
  });
});
