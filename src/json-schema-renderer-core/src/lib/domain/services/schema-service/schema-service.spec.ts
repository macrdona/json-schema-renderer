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
      const action = (): void =>
        service.initialize(instanceId, {
          ...validDefinition,
          uiSchema: {
            elementType: ElementType.Control,
            controlId: 'bad id',
            controlSelector: 'text-input',
          },
        });

      expect(action).toThrow(SchemaValidationError);
      expect(action).toThrow(
        [
          "[json-schema-renderer] uiSchema (root) must have required property 'layoutSelector'",
          "uiSchema (root) must have required property 'elements'",
          'uiSchema (root) must NOT have additional properties',
          'uiSchema (root) must NOT have additional properties',
          'uiSchema /elementType must be equal to constant',
          'uiSchema /controlId must match pattern "^[A-Za-z][A-Za-z0-9_-]*(\\.[A-Za-z][A-Za-z0-9_-]*)*$"',
          "uiSchema (root) must have required property 'contentSelector'",
          'uiSchema (root) must NOT have additional properties',
          'uiSchema (root) must NOT have additional properties',
          'uiSchema /elementType must be equal to constant',
          'uiSchema (root) must match exactly one schema in oneOf',
        ].join('\n'),
      );
    });

    it('should reject a data schema whose root type is not object', () => {
      expect(() =>
        service.initialize(instanceId, {
          ...validDefinition,
          jsonSchema: { type: JsonSchemaType.String },
        }),
      ).toThrow(new JsonSchemaRendererError('jsonSchema (root) must have type "object"'));
    });

    it('should reject a supplemental schema whose root type is not object', () => {
      expect(() =>
        service.initialize(instanceId, {
          ...validDefinition,
          supplementalDataSchema: { type: JsonSchemaType.String },
        }),
      ).toThrow(
        new JsonSchemaRendererError('supplementalDataSchema (root) must have type "object"'),
      );
    });
  });

  describe('getDataSchema', () => {
    it('should throw when schemas are not initialized for the instance id', () => {
      expect(() => service.getDataSchema(instanceId)).toThrow(
        new JsonSchemaRendererError('Schemas have not been initialized.'),
      );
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

      expect(() => service.getDataSchema(instanceId)).toThrow(
        new JsonSchemaRendererError('Schemas have not been initialized.'),
      );
    });

    it('should not affect other instance ids', () => {
      const otherInstanceId = 'instance-2';
      service.initialize(instanceId, validDefinition);
      service.initialize(otherInstanceId, validDefinition);

      service.clear(instanceId);

      expect(() => service.getDataSchema(instanceId)).toThrow(
        new JsonSchemaRendererError('Schemas have not been initialized.'),
      );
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
      const action = (): void =>
        service.validateElementOptions(
          'text-input',
          {
            type: 'not-a-type',
          } as never,
          { label: 'Name' },
        );

      expect(action).toThrow(SchemaValidationError);
      expect(action).toThrow(
        [
          '[json-schema-renderer] optionsSchema(text-input) /type must be equal to one of the allowed values',
          'optionsSchema(text-input) /type must be array',
          'optionsSchema(text-input) /type must match a schema in anyOf',
        ].join('\n'),
      );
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

      const action = (): void =>
        service.validateElementOptions('text-input', optionsSchema, { label: 1 });

      expect(action).toThrow(SchemaValidationError);
      expect(action).toThrow('[json-schema-renderer] options(text-input) /label must be string');
    });
  });

  describe('getPropertySchema', () => {
    const definition: FormDefinition = {
      jsonSchema: {
        type: JsonSchemaType.Object,
        definitions: {
          name: { type: JsonSchemaType.String, title: 'Name' },
        },
        properties: {
          personalInfo: {
            type: JsonSchemaType.Object,
            properties: {
              firstName: { $ref: '#/definitions/name' },
            },
          },
        },
      },
      uiSchema: {
        elementType: ElementType.Layout,
        layoutSelector: 'vertical-layout',
        elements: [],
      },
    };

    it('should return a resolved nested property schema', () => {
      service.initialize(instanceId, definition);

      expect(service.getPropertySchema(instanceId, 'personalInfo.firstName')).toEqual({
        type: JsonSchemaType.String,
        title: 'Name',
      });
    });

    it('should return a defensive copy of the resolved property schema', () => {
      service.initialize(instanceId, definition);

      const result = service.getPropertySchema(instanceId, 'personalInfo.firstName');
      result.title = 'Changed';

      expect(service.getPropertySchema(instanceId, 'personalInfo.firstName').title).toBe('Name');
    });

    it('should throw when the property id does not match the property id pattern', () => {
      service.initialize(instanceId, definition);

      expect(() => service.getPropertySchema(instanceId, 'orders.0.total')).toThrow(
        new JsonSchemaRendererError('Property id "orders.0.total" is invalid.'),
      );
    });

    it('should throw when a property path is missing', () => {
      service.initialize(instanceId, definition);

      expect(() => service.getPropertySchema(instanceId, 'missing.path')).toThrow(
        new JsonSchemaRendererError('Unable to find property schema for "missing.path".'),
      );
    });
  });
});
