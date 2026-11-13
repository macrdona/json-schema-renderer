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
      providers: [SchemaService],
    }).compileComponents();

    service = TestBed.inject(SchemaService);
  });

  describe('initialize', () => {
    it('should accept a valid form definition', () => {
      service.initialize(validDefinition);

      expect(service.getDataSchema()).toEqual(validDefinition.jsonSchema);
    });

    it('should accept optional supplemental and view model schemas', () => {
      service.initialize({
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

      expect(service.getDataSchema()).toEqual(validDefinition.jsonSchema);
    });

    it('should reject an invalid ui schema', () => {
      expect(() =>
        service.initialize({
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
        service.initialize({
          ...validDefinition,
          jsonSchema: { type: JsonSchemaType.String },
        }),
      ).toThrow(JsonSchemaRendererError);
    });

    it('should reject a supplemental schema whose root type is not object', () => {
      expect(() =>
        service.initialize({
          ...validDefinition,
          supplementalDataSchema: { type: JsonSchemaType.String },
        }),
      ).toThrow(JsonSchemaRendererError);
    });
  });

  describe('getDataSchema', () => {
    it('should throw when schemas are not initialized', () => {
      expect(() => service.getDataSchema()).toThrow(JsonSchemaRendererError);
    });
  });
});
