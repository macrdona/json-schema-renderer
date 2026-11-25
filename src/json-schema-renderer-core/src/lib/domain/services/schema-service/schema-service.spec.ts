import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ElementRegistryKind } from '../../constants';
import {
  ElementType,
  FormDefinition,
  InvalidPropertyIdError,
  JsonSchema,
  JsonSchemaRefResolutionError,
  JsonSchemaRendererCoreError,
  JsonSchemaType,
  JsonSchemaTypeError,
  SchemaValidationError,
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
import { SchemaService } from './schema-service';

describe('SchemaServiceTests', () => {
  let service: SchemaService;

  const instanceId = 'instance-1';

  const validDefinition: FormDefinition = {
    formDataSchema: {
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

      expect(service.getDataSchema(instanceId)).toEqual(validDefinition.formDataSchema);
    });

    it('should accept boolean subschemas such as additionalProperties false', () => {
      service.initialize(instanceId, {
        ...validDefinition,
        formDataSchema: {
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
      const formDataSchema = {
        type: JsonSchemaType.Object,
        properties: {
          firstName: { type: JsonSchemaType.String as string },
        },
      };
      service.initialize(instanceId, {
        ...validDefinition,
        formDataSchema: formDataSchema as FormDefinition['formDataSchema'],
      });

      formDataSchema.properties.firstName.type = JsonSchemaType.Number;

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
        formDataSchema: {
          type: JsonSchemaType.Object,
          properties: {
            lastName: { type: JsonSchemaType.String },
          },
        },
      });

      expect(service.getDataSchema(instanceId)).toEqual(validDefinition.formDataSchema);
      expect(service.getDataSchema(otherInstanceId)).toEqual({
        type: JsonSchemaType.Object,
        properties: {
          lastName: { type: JsonSchemaType.String },
        },
      });
    });

    it('should throw when the same instance id is initialized again', () => {
      service.initialize(instanceId, validDefinition);

      expectThrownError(
        () => service.initialize(instanceId, validDefinition),
        JsonSchemaRendererCoreError,
        {
          message: `[json-schema-renderer] Schemas for instance "${instanceId}" have already been initialized.`,
        },
      );
    });

    it('should allow initializing the same instance id again after clear', () => {
      service.initialize(instanceId, validDefinition);
      service.clear(instanceId);

      service.initialize(instanceId, validDefinition);

      expect(service.getDataSchema(instanceId)).toEqual(validDefinition.formDataSchema);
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

      expect(service.getDataSchema(instanceId)).toEqual(validDefinition.formDataSchema);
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
          formDataSchema: { type: JsonSchemaType.String },
        }),
      ).toThrow(new SchemaValidationError('formDataSchema (root) must have type "object"'));
    });

    it('should reject a supplemental schema whose root type is not object', () => {
      expect(() =>
        service.initialize(instanceId, {
          ...validDefinition,
          supplementalDataSchema: { type: JsonSchemaType.String },
        }),
      ).toThrow(new SchemaValidationError('supplementalDataSchema (root) must have type "object"'));
    });

    it('should accept schemas that use definitions refs, object schemas, and valid property names', () => {
      expect(() =>
        service.initialize(instanceId, {
          ...validDefinition,
          formDataSchema: {
            type: JsonSchemaType.Object,
            required: ['customerName', 'lines'],
            properties: {
              customerName: { type: JsonSchemaType.String },
              address: {
                type: JsonSchemaType.Object,
                required: ['street'],
                properties: {
                  street: { type: JsonSchemaType.String, minLength: 3 },
                },
              },
              lines: {
                type: JsonSchemaType.Array,
                items: { $ref: '#/definitions/line' },
              },
              customer_name_2: { type: JsonSchemaType.String },
            },
            definitions: {
              'line item': {
                type: JsonSchemaType.Object,
                properties: {
                  sku: { type: JsonSchemaType.String },
                },
              },
              line: {
                type: JsonSchemaType.Object,
                required: ['sku'],
                properties: {
                  sku: { type: JsonSchemaType.String, minLength: 3 },
                  quantity: { type: JsonSchemaType.Integer, minimum: 1 },
                },
              },
            },
          },
        }),
      ).not.toThrow();
    });

    it('should reject data schemas with $defs refs', () => {
      const action = (): void =>
        service.initialize(instanceId, {
          ...validDefinition,
          formDataSchema: {
            type: JsonSchemaType.Object,
            properties: {
              lines: {
                type: JsonSchemaType.Array,
                items: { $ref: '#/$defs/line' },
              },
            },
          },
        });

      expect(action).toThrow(SchemaValidationError);
      expect(action).toThrow(/\/properties\/lines\/items\/\$ref must match pattern/);
    });

    it('should reject supplemental data schemas with percent-encoded refs', () => {
      const action = (): void =>
        service.initialize(instanceId, {
          ...validDefinition,
          supplementalDataSchema: {
            type: JsonSchemaType.Object,
            properties: {
              lines: {
                type: JsonSchemaType.Array,
                items: { $ref: '#/definitions/line%20item' },
              },
            },
            definitions: {
              'line item': { type: JsonSchemaType.Object },
            },
          },
        });

      expect(action).toThrow(SchemaValidationError);
      expect(action).toThrow(/\/properties\/lines\/items\/\$ref must match pattern/);
    });

    it('should reject data schemas with boolean property schemas', () => {
      const action = (): void =>
        service.initialize(instanceId, {
          ...validDefinition,
          formDataSchema: {
            type: JsonSchemaType.Object,
            properties: {
              address: {
                type: JsonSchemaType.Object,
                properties: {
                  street: true as unknown as JsonSchema,
                },
              },
            },
          },
        });

      expect(action).toThrow(SchemaValidationError);
      expect(action).toThrow('formDataSchema /properties/address/properties/street must be object');
    });

    it('should reject data schemas with boolean array item schemas', () => {
      const action = (): void =>
        service.initialize(instanceId, {
          ...validDefinition,
          formDataSchema: {
            type: JsonSchemaType.Object,
            properties: {
              tags: {
                type: JsonSchemaType.Array,
                items: false as unknown as JsonSchema,
              },
            },
          },
        });

      expect(action).toThrow(SchemaValidationError);
      expect(action).toThrow('formDataSchema /properties/tags/items must be object');
    });

    test.each([
      { propertyName: 'first name', path: '/properties' },
      { propertyName: 'address.zip', path: '/properties' },
      { propertyName: '2ndPhone', path: '/properties' },
    ])(
      'should reject invalid top-level property name "$propertyName"',
      ({ propertyName, path }) => {
        const action = (): void =>
          service.initialize(instanceId, {
            ...validDefinition,
            formDataSchema: {
              type: JsonSchemaType.Object,
              properties: {
                [propertyName]: { type: JsonSchemaType.String },
              },
            },
          });

        expect(action).toThrow(SchemaValidationError);
        expect(action).toThrow(`formDataSchema ${path} must match pattern`);
      },
    );

    it('should reject invalid property names inside array item schemas', () => {
      const action = (): void =>
        service.initialize(instanceId, {
          ...validDefinition,
          formDataSchema: {
            type: JsonSchemaType.Object,
            properties: {
              lines: {
                type: JsonSchemaType.Array,
                items: {
                  type: JsonSchemaType.Object,
                  properties: {
                    'unit price': { type: JsonSchemaType.Number },
                  },
                },
              },
            },
          },
        });

      expect(action).toThrow(SchemaValidationError);
      expect(action).toThrow(
        'formDataSchema /properties/lines/items/properties must match pattern',
      );
    });

    it('should accept a property whose type is a single type, a one-element type array, or that type and null', () => {
      const definition: FormDefinition = {
        ...validDefinition,
        formDataSchema: {
          type: JsonSchemaType.Object,
          properties: {
            name: { type: JsonSchemaType.String },
            title: { type: [JsonSchemaType.String] },
            nickname: { type: [JsonSchemaType.String, JsonSchemaType.Null] },
            age: { type: [JsonSchemaType.Null, JsonSchemaType.Integer] },
          },
        },
      };

      service.initialize(instanceId, definition);

      expect(service.getDataSchema(instanceId)).toEqual(definition.formDataSchema);
    });

    it('should accept assertion-only keywords that omit type', () => {
      const definition: FormDefinition = {
        ...validDefinition,
        formDataSchema: {
          type: JsonSchemaType.Object,
          properties: {
            name: { type: JsonSchemaType.String },
            tags: {
              type: JsonSchemaType.Array,
              items: { type: JsonSchemaType.String },
              contains: { const: 'urgent' },
            },
          },
          if: { properties: { name: { const: 'Ada' } } },
          then: { required: ['name'] },
          else: { not: { required: ['name'] } },
          allOf: [{ properties: { name: { minLength: 1 } } }],
          anyOf: [{ properties: { name: { maxLength: 40 } } }],
          oneOf: [{ properties: { name: { pattern: '^[A-Z]' } } }],
          not: { required: ['missing'] },
          propertyNames: { minLength: 1 },
          dependencies: { name: { required: ['tags'] } },
        },
      };

      service.initialize(instanceId, definition);

      expect(service.getDataSchema(instanceId)).toEqual(definition.formDataSchema);
    });

    it('should accept nested definitions that declare a type on every schema', () => {
      const definition: FormDefinition = {
        ...validDefinition,
        formDataSchema: {
          type: JsonSchemaType.Object,
          properties: {
            city: { $ref: '#/definitions/person/definitions/address/definitions/city' },
          },
          definitions: {
            person: {
              type: JsonSchemaType.Object,
              properties: {
                name: { type: JsonSchemaType.String },
              },
              definitions: {
                address: {
                  type: JsonSchemaType.Object,
                  properties: {
                    city: { type: JsonSchemaType.String },
                  },
                  definitions: {
                    city: { type: JsonSchemaType.String },
                  },
                },
              },
            },
          },
        },
      };

      service.initialize(instanceId, definition);

      const dataSchema = service.getDataSchema(instanceId);
      const city =
        dataSchema.definitions?.['person']?.definitions?.['address']?.definitions?.['city'];

      expect(dataSchema.properties?.['city']).toBe(city);
      expect(dataSchema).toEqual({
        type: JsonSchemaType.Object,
        properties: {
          city: { type: JsonSchemaType.String },
        },
        definitions: {
          person: {
            type: JsonSchemaType.Object,
            properties: {
              name: { type: JsonSchemaType.String },
            },
            definitions: {
              address: {
                type: JsonSchemaType.Object,
                properties: {
                  city: { type: JsonSchemaType.String },
                },
                definitions: {
                  city: { type: JsonSchemaType.String },
                },
              },
            },
          },
        },
      });
    });

    it('should freeze a data schema with every $ref resolved', () => {
      const definition: FormDefinition = {
        ...validDefinition,
        formDataSchema: {
          type: JsonSchemaType.Object,
          definitions: {
            name: { type: JsonSchemaType.String, title: 'Name' },
            line: {
              type: JsonSchemaType.Object,
              properties: {
                sku: { $ref: '#/definitions/name' },
              },
            },
          },
          properties: {
            firstName: { $ref: '#/definitions/name' },
            lines: {
              type: JsonSchemaType.Array,
              items: { $ref: '#/definitions/line' },
            },
          },
        },
      };

      service.initialize(instanceId, definition);

      const dataSchema = service.getDataSchema(instanceId);
      const name = dataSchema.definitions?.['name'];
      const line = dataSchema.definitions?.['line'];

      expect(Object.isFrozen(dataSchema)).toBe(true);
      expect(dataSchema.properties?.['firstName']).toBe(name);
      expect(dataSchema.properties?.['lines']?.items).toBe(line);
      expect(line?.properties?.['sku']).toBe(name);
      expect('if' in (dataSchema.properties?.['firstName'] ?? {})).toBe(false);
      expect(() => JSON.stringify(dataSchema)).not.toThrow();
      expect(dataSchema).toStrictEqual({
        type: JsonSchemaType.Object,
        definitions: {
          name: { type: JsonSchemaType.String, title: 'Name' },
          line: {
            type: JsonSchemaType.Object,
            properties: {
              sku: { type: JsonSchemaType.String, title: 'Name' },
            },
          },
        },
        properties: {
          firstName: { type: JsonSchemaType.String, title: 'Name' },
          lines: {
            type: JsonSchemaType.Array,
            items: {
              type: JsonSchemaType.Object,
              properties: {
                sku: { type: JsonSchemaType.String, title: 'Name' },
              },
            },
          },
        },
      });
    });

    it('should throw when a $ref in the data schema cannot be resolved', () => {
      expectThrownError(
        () =>
          service.initialize(instanceId, {
            ...validDefinition,
            formDataSchema: {
              type: JsonSchemaType.Object,
              properties: {
                firstName: { $ref: '#/definitions/missing' },
              },
            },
          }),
        JsonSchemaRefResolutionError,
        {
          propertyId: 'firstName',
          $ref: '#/definitions/missing',
          message: '[json-schema-renderer] Unable to resolve $ref: #/definitions/missing',
        },
      );
    });

    it('should tag an unresolved nested $ref with the property path', () => {
      expectThrownError(
        () =>
          service.initialize(instanceId, {
            ...validDefinition,
            formDataSchema: {
              type: JsonSchemaType.Object,
              properties: {
                address: {
                  type: JsonSchemaType.Object,
                  properties: {
                    city: { $ref: '#/definitions/missing' },
                  },
                },
              },
            },
          }),
        JsonSchemaRefResolutionError,
        {
          propertyId: 'address.city',
          $ref: '#/definitions/missing',
          message: '[json-schema-renderer] Unable to resolve $ref: #/definitions/missing',
        },
      );
    });

    it('should throw when a data schema definition is recursive', () => {
      expectThrownError(
        () =>
          service.initialize(instanceId, {
            ...validDefinition,
            formDataSchema: {
              type: JsonSchemaType.Object,
              definitions: {
                node: {
                  type: JsonSchemaType.Object,
                  properties: {
                    children: {
                      type: JsonSchemaType.Array,
                      items: { $ref: '#/definitions/node' },
                    },
                  },
                },
              },
              properties: {
                tree: { $ref: '#/definitions/node' },
              },
            },
          }),
        JsonSchemaRefResolutionError,
        {
          propertyId: 'tree.children',
          $ref: '#/definitions/node',
          message: '[json-schema-renderer] Recursive $ref is not supported: #/definitions/node',
        },
      );
    });

    it('should throw when a $ref in the data schema is circular', () => {
      expectThrownError(
        () =>
          service.initialize(instanceId, {
            ...validDefinition,
            formDataSchema: {
              type: JsonSchemaType.Object,
              definitions: {
                a: { $ref: '#/definitions/b' },
                b: { $ref: '#/definitions/a' },
              },
              properties: {
                value: { $ref: '#/definitions/a' },
              },
            },
          }),
        JsonSchemaRefResolutionError,
        {
          propertyId: 'value',
          $ref: '#/definitions/a',
          message: '[json-schema-renderer] Circular $ref detected: #/definitions/a',
        },
      );
    });

    it('should reject nested definitions that omit type', () => {
      const action = (): void =>
        service.initialize(instanceId, {
          ...validDefinition,
          formDataSchema: {
            type: JsonSchemaType.Object,
            properties: {
              city: { $ref: '#/definitions/person/definitions/address/definitions/city' },
            },
            definitions: {
              person: {
                definitions: {
                  address: {
                    definitions: {
                      city: { type: JsonSchemaType.String },
                    },
                  },
                },
              },
            },
          },
        });

      expect(action).toThrow(SchemaValidationError);
      expect(action).toThrow(
        "formDataSchema /definitions/person must have required property 'type'",
      );
    });

    it('should reject a definition property that omits type', () => {
      const action = (): void =>
        service.initialize(instanceId, {
          ...validDefinition,
          formDataSchema: {
            type: JsonSchemaType.Object,
            properties: {
              person: { $ref: '#/definitions/person' },
            },
            definitions: {
              person: {
                type: JsonSchemaType.Object,
                properties: {
                  name: { minLength: 1 } as JsonSchema,
                },
              },
            },
          },
        });

      expect(action).toThrow(SchemaValidationError);
      expect(action).toThrow(
        "formDataSchema /definitions/person/properties/name must have required property 'type'",
      );
    });

    it('should reject a $ref schema that declares sibling keywords', () => {
      const action = (): void =>
        service.initialize(instanceId, {
          ...validDefinition,
          formDataSchema: {
            type: JsonSchemaType.Object,
            properties: {
              name: { $ref: '#/definitions/name', minLength: 3 } as JsonSchema,
            },
            definitions: {
              name: { type: JsonSchemaType.String },
            },
          },
        });

      expect(action).toThrow(SchemaValidationError);
      expect(action).toThrow('formDataSchema /properties/name must NOT have additional properties');
    });

    it('should reject a property schema that does not declare a type', () => {
      const action = (): void =>
        service.initialize(instanceId, {
          ...validDefinition,
          formDataSchema: {
            type: JsonSchemaType.Object,
            properties: {
              name: { minLength: 3 } as JsonSchema,
            },
          },
        });

      expect(action).toThrow(SchemaValidationError);
      expect(action).toThrow("formDataSchema /properties/name must have required property 'type'");
    });

    it('should reject a property whose type is only null', () => {
      const action = (): void =>
        service.initialize(instanceId, {
          ...validDefinition,
          formDataSchema: {
            type: JsonSchemaType.Object,
            properties: {
              name: { type: JsonSchemaType.Null },
            },
          },
        });

      expect(action).toThrow(SchemaValidationError);
      expect(action).toThrow(
        'formDataSchema /properties/name/type must be equal to one of the allowed values',
      );
    });

    it('should reject a one-element type array that is only null', () => {
      const action = (): void =>
        service.initialize(instanceId, {
          ...validDefinition,
          formDataSchema: {
            type: JsonSchemaType.Object,
            properties: {
              name: { type: [JsonSchemaType.Null] },
            },
          },
        });

      expect(action).toThrow(SchemaValidationError);
      expect(action).toThrow(
        'formDataSchema /properties/name/type/0 must be equal to one of the allowed values',
      );
    });

    it('should reject a property whose type lists more than one non-null type', () => {
      const action = (): void =>
        service.initialize(instanceId, {
          ...validDefinition,
          formDataSchema: {
            type: JsonSchemaType.Object,
            properties: {
              value: { type: [JsonSchemaType.String, JsonSchemaType.Number] },
            },
          },
        });

      expect(action).toThrow(SchemaValidationError);
      expect(action).toThrow('formDataSchema /properties/value/type must match a schema in anyOf');
    });
  });

  describe('getDataSchema', () => {
    it('should throw when schemas are not initialized for the instance id', () => {
      expectThrownError(() => service.getDataSchema(instanceId), JsonSchemaRendererCoreError, {
        message: '[json-schema-renderer] Schemas have not been initialized.',
      });
    });

    it('should return a frozen cached schema', () => {
      service.initialize(instanceId, validDefinition);

      const first = service.getDataSchema(instanceId);
      const second = service.getDataSchema(instanceId);

      expect(first).toBe(second);
      expect(Object.isFrozen(first)).toBe(true);
      expect(() => {
        first.properties!['firstName'] = { type: JsonSchemaType.Number };
      }).toThrow();
      expect(service.getDataSchema(instanceId)).toEqual(validDefinition.formDataSchema);
    });
  });

  describe('clear', () => {
    it('should remove the cached schema for the instance id', () => {
      service.initialize(instanceId, validDefinition);

      service.clear(instanceId);

      expectThrownError(() => service.getDataSchema(instanceId), JsonSchemaRendererCoreError, {
        message: '[json-schema-renderer] Schemas have not been initialized.',
      });
    });

    it('should not affect other instance ids', () => {
      const otherInstanceId = 'instance-2';
      service.initialize(instanceId, validDefinition);
      service.initialize(otherInstanceId, validDefinition);

      service.clear(instanceId);

      expectThrownError(() => service.getDataSchema(instanceId), JsonSchemaRendererCoreError, {
        message: '[json-schema-renderer] Schemas have not been initialized.',
      });
      expect(service.getDataSchema(otherInstanceId)).toEqual(validDefinition.formDataSchema);
    });
  });

  describe('validateElementOptions', () => {
    it('should accept options that match the component schema', () => {
      expect(() =>
        service.validateElementOptions(
          ElementRegistryKind.FormControl,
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
          ElementRegistryKind.FormControl,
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

      service.validateElementOptions(ElementRegistryKind.FormControl, 'text-input', optionsSchema, {
        label: 'Name',
      });

      const action = (): void =>
        service.validateElementOptions(
          ElementRegistryKind.FormControl,
          'text-input',
          optionsSchema,
          { label: 1 },
        );

      expect(action).toThrow(SchemaValidationError);
      expect(action).toThrow('[json-schema-renderer] options(text-input) /label must be string');
    });

    it('should validate options independently for different selectors', () => {
      const textSchema = {
        type: JsonSchemaType.Object,
        properties: { label: { type: JsonSchemaType.String } },
        additionalProperties: false,
      };
      const numberSchema = {
        type: JsonSchemaType.Object,
        properties: { max: { type: JsonSchemaType.Number } },
        additionalProperties: false,
      };

      service.validateElementOptions(ElementRegistryKind.FormControl, 'text-input', textSchema, {
        label: 'Name',
      });
      service.validateElementOptions(
        ElementRegistryKind.FormControl,
        'number-input',
        numberSchema,
        { max: 10 },
      );

      expect(() =>
        service.validateElementOptions(ElementRegistryKind.FormControl, 'text-input', textSchema, {
          max: 10,
        }),
      ).toThrow(SchemaValidationError);
      expect(() =>
        service.validateElementOptions(
          ElementRegistryKind.FormControl,
          'number-input',
          numberSchema,
          { label: 'Name' },
        ),
      ).toThrow(SchemaValidationError);
      expect(() =>
        service.validateElementOptions(ElementRegistryKind.FormControl, 'text-input', textSchema, {
          label: 'Other',
        }),
      ).not.toThrow();
      expect(() =>
        service.validateElementOptions(
          ElementRegistryKind.FormControl,
          'number-input',
          numberSchema,
          { max: 20 },
        ),
      ).not.toThrow();
    });

    it('should not cache a validator when the options schema is invalid', () => {
      const invalidSchema = { type: 'not-a-type' } as never;
      const validSchema = {
        type: JsonSchemaType.Object,
        properties: { label: { type: JsonSchemaType.String } },
      };

      const invalidAttempt = (): void =>
        service.validateElementOptions(
          ElementRegistryKind.FormControl,
          'text-input',
          invalidSchema,
          { label: 'Name' },
        );
      const validAttempt = (): void =>
        service.validateElementOptions(ElementRegistryKind.FormControl, 'text-input', validSchema, {
          label: 'Name',
        });

      expect(invalidAttempt).toThrow(SchemaValidationError);
      expect(validAttempt).not.toThrow();
    });

    it('should cache validators independently per registry kind for the same selector', () => {
      const formSchema = {
        type: JsonSchemaType.Object,
        properties: { label: { type: JsonSchemaType.String } },
        additionalProperties: false,
      };
      const viewSchema = {
        type: JsonSchemaType.Object,
        properties: { caption: { type: JsonSchemaType.String } },
        additionalProperties: false,
      };

      service.validateElementOptions(ElementRegistryKind.FormControl, 'text-input', formSchema, {
        label: 'Name',
      });
      service.validateElementOptions(ElementRegistryKind.ViewControl, 'text-input', viewSchema, {
        caption: 'Title',
      });

      expect(() =>
        service.validateElementOptions(ElementRegistryKind.FormControl, 'text-input', formSchema, {
          caption: 'Title',
        }),
      ).toThrow(SchemaValidationError);
      expect(() =>
        service.validateElementOptions(ElementRegistryKind.ViewControl, 'text-input', viewSchema, {
          label: 'Name',
        }),
      ).toThrow(SchemaValidationError);
      expect(() =>
        service.validateElementOptions(ElementRegistryKind.FormControl, 'text-input', formSchema, {
          label: 'Other',
        }),
      ).not.toThrow();
    });
  });

  describe('cloneAndDereferenceSchema', () => {
    it('should clone and inline $refs without mutating the source schema', () => {
      const name: JsonSchema = { type: JsonSchemaType.String, title: 'Name' };
      const schema: JsonSchema = {
        type: JsonSchemaType.Object,
        definitions: {
          name,
        },
        properties: {
          firstName: { $ref: '#/definitions/name' },
        },
      };

      const result = service.cloneAndDereferenceSchema(schema);

      expect(result).not.toBe(schema);
      expect(schema.properties?.['firstName']).toEqual({ $ref: '#/definitions/name' });
      expect(result.properties?.['firstName']).toBe(result.definitions?.['name']);
      expect(() => JSON.stringify(result)).not.toThrow();
      expect(result).toStrictEqual({
        type: JsonSchemaType.Object,
        definitions: {
          name: { type: JsonSchemaType.String, title: 'Name' },
        },
        properties: {
          firstName: { type: JsonSchemaType.String, title: 'Name' },
        },
      });
    });

    it('should throw when a $ref cannot be resolved', () => {
      expectThrownError(
        () =>
          service.cloneAndDereferenceSchema({
            type: JsonSchemaType.Object,
            properties: {
              firstName: { $ref: '#/definitions/missing' },
            },
          }),
        JsonSchemaRefResolutionError,
        {
          propertyId: 'firstName',
          $ref: '#/definitions/missing',
          message: '[json-schema-renderer] Unable to resolve $ref: #/definitions/missing',
        },
      );
    });

    it('should throw when a definition $ref is recursive', () => {
      expectThrownError(
        () =>
          service.cloneAndDereferenceSchema({
            type: JsonSchemaType.Object,
            definitions: {
              node: {
                type: JsonSchemaType.Object,
                properties: {
                  child: { $ref: '#/definitions/node' },
                },
              },
            },
            properties: {
              tree: { $ref: '#/definitions/node' },
            },
          }),
        JsonSchemaRefResolutionError,
        {
          propertyId: 'tree.child',
          $ref: '#/definitions/node',
          message: '[json-schema-renderer] Recursive $ref is not supported: #/definitions/node',
        },
      );
    });
  });

  describe('getPropertySchema', () => {
    const definition: FormDefinition = {
      formDataSchema: {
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

    it('should return a frozen property schema from the dereferenced data schema', () => {
      service.initialize(instanceId, definition);

      const first = service.getPropertySchema(instanceId, 'personalInfo.firstName');
      const second = service.getPropertySchema(instanceId, 'personalInfo.firstName');

      expect(first).toBe(second);
      expect(Object.isFrozen(first)).toBe(true);
      expect(() => {
        first.title = 'Changed';
      }).toThrow();
      expect(service.getPropertySchema(instanceId, 'personalInfo.firstName').title).toBe('Name');
    });

    it('should throw when the original property id is invalid', () => {
      service.initialize(instanceId, definition);

      expectThrownError(
        () => service.getPropertySchema(instanceId, 'orders.0.unit price'),
        InvalidPropertyIdError,
        {
          propertyId: 'orders.0.unit price',
          message: '[json-schema-renderer] Property id "orders.0.unit price" is invalid.',
        },
      );
    });

    it('should return the array schema for indexed and unindexed array paths', () => {
      service.initialize(instanceId, definition);

      expect(service.getPropertySchema(instanceId, 'tags')).toEqual({
        type: JsonSchemaType.Array,
        items: { type: JsonSchemaType.String },
      });
      expect(service.getPropertySchema(instanceId, 'tags.0')).toEqual({
        type: JsonSchemaType.Array,
        items: { type: JsonSchemaType.String },
      });
      expect(service.getPropertySchema(instanceId, 'orders.0')).toEqual({
        type: JsonSchemaType.Array,
        items: {
          type: JsonSchemaType.Object,
          properties: {
            total: { type: JsonSchemaType.Number },
          },
        },
      });
    });

    it('should return object array item property schemas with or without indexes', () => {
      service.initialize(instanceId, definition);

      expect(service.getPropertySchema(instanceId, 'orders.total')).toEqual({
        type: JsonSchemaType.Number,
      });
      expect(service.getPropertySchema(instanceId, 'orders.0.total')).toEqual({
        type: JsonSchemaType.Number,
      });
      expect(service.getPropertySchema(instanceId, 'orders.10.total')).toEqual({
        type: JsonSchemaType.Number,
      });
    });

    it('should return the same property schema instance across index-stripped keys', () => {
      service.initialize(instanceId, definition);

      const unindexed = service.getPropertySchema(instanceId, 'orders.total');
      const indexed = service.getPropertySchema(instanceId, 'orders.0.total');
      const otherIndex = service.getPropertySchema(instanceId, 'orders.10.total');
      const arraySchema = service.getPropertySchema(instanceId, 'orders');
      const indexedArraySchema = service.getPropertySchema(instanceId, 'orders.0');

      expect(indexed).toBe(unindexed);
      expect(otherIndex).toBe(unindexed);
      expect(indexedArraySchema).toBe(arraySchema);
    });

    it('should treat an index on a non-array property as a stripped no-op', () => {
      service.initialize(instanceId, definition);

      expect(service.getPropertySchema(instanceId, 'personalInfo.0')).toEqual({
        type: JsonSchemaType.Object,
        properties: {
          firstName: { type: JsonSchemaType.String, title: 'Name' },
        },
      });
    });

    it('should throw when a property path is missing and name the original path', () => {
      service.initialize(instanceId, definition);

      expectThrownError(
        () => service.getPropertySchema(instanceId, 'missing.path'),
        InvalidPropertyIdError,
        {
          propertyId: 'missing.path',
          message: '[json-schema-renderer] Unable to find property schema for "missing.path".',
        },
      );
      expectThrownError(
        () => service.getPropertySchema(instanceId, 'orders.0.missing'),
        InvalidPropertyIdError,
        {
          propertyId: 'orders.0.missing',
          message: '[json-schema-renderer] Unable to find property schema for "orders.0.missing".',
        },
      );
    });

    it('should throw when schemas are not initialized for the instance id', () => {
      expectThrownError(
        () => service.getPropertySchema(instanceId, 'personalInfo.firstName'),
        JsonSchemaRendererCoreError,
        { message: '[json-schema-renderer] Schemas have not been initialized.' },
      );
    });

    it('should throw when the instance id was cleared', () => {
      service.initialize(instanceId, definition);
      service.clear(instanceId);

      expectThrownError(
        () => service.getPropertySchema(instanceId, 'personalInfo'),
        JsonSchemaRendererCoreError,
        { message: '[json-schema-renderer] Schemas have not been initialized.' },
      );
    });

    test.each([{ propertyId: 'personalInfo.lastName' }, { propertyId: 'unknown' }])(
      'should throw when "$propertyId" is not declared in the schema',
      ({ propertyId }) => {
        service.initialize(instanceId, definition);

        expectThrownError(
          () => service.getPropertySchema(instanceId, propertyId),
          InvalidPropertyIdError,
          {
            propertyId,
            message: `[json-schema-renderer] Unable to find property schema for "${propertyId}".`,
          },
        );
      },
    );

    test.each([
      { propertyId: 'personalInfo.firstName.extra', type: JsonSchemaType.String },
      { propertyId: 'tags.0.name', type: JsonSchemaType.String },
      { propertyId: 'orders.0.total.extra', type: JsonSchemaType.Number },
    ])(
      'should throw when "$propertyId" is looked up on a non-object schema',
      ({ propertyId, type }) => {
        service.initialize(instanceId, definition);

        expectThrownError(
          () => service.getPropertySchema(instanceId, propertyId),
          JsonSchemaTypeError,
          {
            propertyId,
            type,
            message:
              '[json-schema-renderer] Property schema must have type "object" to have properties.',
          },
        );
      },
    );

    test.each([
      { propertyId: '' },
      { propertyId: '.a' },
      { propertyId: 'a..b' },
      { propertyId: '1a' },
      { propertyId: '0.name' },
      { propertyId: 'orders.01.total' },
      { propertyId: 'orders.0.unit price' },
    ])('should throw when "$propertyId" is not a valid property id', ({ propertyId }) => {
      service.initialize(instanceId, definition);

      expectThrownError(
        () => service.getPropertySchema(instanceId, propertyId),
        InvalidPropertyIdError,
        {
          propertyId,
          message: `[json-schema-renderer] Property id "${propertyId}" is invalid.`,
        },
      );
    });

    it('should resolve property schemas against the requested instance id only', () => {
      const otherInstanceId = 'instance-2';
      service.initialize(instanceId, definition);
      service.initialize(otherInstanceId, validDefinition);

      expect(service.getPropertySchema(otherInstanceId, 'firstName')).toEqual({
        type: JsonSchemaType.String,
      });
      expectThrownError(
        () => service.getPropertySchema(otherInstanceId, 'personalInfo'),
        InvalidPropertyIdError,
        {
          propertyId: 'personalInfo',
          message: '[json-schema-renderer] Unable to find property schema for "personalInfo".',
        },
      );
    });
  });
});
