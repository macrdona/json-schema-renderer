import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormArray, FormControl, FormGroup } from '@angular/forms';
import { ElementType, JsonSchema, JsonSchemaRendererError, JsonSchemaType } from '../../models';
import { SchemaService } from '../schema-service/schema-service';
import { SystemConfigurationService } from '../system-configuration-service/system-configuration-service';
import { FormService } from './form-service';

describe('FormServiceTests', () => {
  let service: FormService;
  let schemaService: SchemaService;
  let instanceId: string;

  const schema: JsonSchema = {
    type: JsonSchemaType.Object,
    definitions: {
      title: { type: JsonSchemaType.String },
    },
    properties: {
      name: { type: JsonSchemaType.String },
      age: { type: JsonSchemaType.Integer },
      profile: {
        type: JsonSchemaType.Object,
        properties: {
          city: { type: JsonSchemaType.String },
        },
      },
      tags: {
        type: JsonSchemaType.Array,
        items: { type: JsonSchemaType.String },
      },
      items: {
        type: JsonSchemaType.Array,
        items: {
          type: JsonSchemaType.Object,
          properties: {
            title: { $ref: '#/definitions/title' },
            scores: {
              type: JsonSchemaType.Array,
              items: { type: JsonSchemaType.Number },
            },
          },
        },
      },
      Property: {
        type: JsonSchemaType.Object,
        properties: {
          ChildProperty: {
            type: JsonSchemaType.Object,
            properties: {
              ChildProperty: { type: JsonSchemaType.String },
            },
          },
        },
      },
    },
  };

  const data = {
    name: 'Ada',
    age: '36',
    profile: { city: 'London' },
    tags: ['a'],
    items: [{ title: 'One', scores: ['1.5'] }],
    Property: { ChildProperty: { ChildProperty: 'nested' } },
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
      providers: [FormService, SystemConfigurationService],
    }).compileComponents();

    schemaService = TestBed.inject(SchemaService);
    const systemConfigurationService = TestBed.inject(SystemConfigurationService);
    instanceId = systemConfigurationService.getInstanceId();
    schemaService.initialize(instanceId, {
      jsonSchema: schema,
      uiSchema: {
        elementType: ElementType.Layout,
        layoutSelector: 'column-layout',
        elements: [],
      },
    });
    service = TestBed.inject(FormService);
  });

  describe('initialize', () => {
    it('should build a reactive form and parse form data into it', () => {
      service.initialize(data);

      expect(service.getForm().getRawValue()).toEqual({
        name: 'Ada',
        age: 36,
        profile: { city: 'London' },
        tags: ['a'],
        items: [{ title: 'One', scores: [1.5] }],
        Property: { ChildProperty: { ChildProperty: 'nested' } },
      });
      expect(service.getForm().get('name')).toBeInstanceOf(FormControl);
      expect(service.getForm().get('profile')).toBeInstanceOf(FormGroup);
      expect(service.getForm().get('tags')).toBeInstanceOf(FormArray);
      expect(service.getForm().get('items')).toBeInstanceOf(FormArray);
      expect(service.getForm().get('Property')).toBeInstanceOf(FormGroup);
      expect(service.getForm().get('Property.ChildProperty')).toBeInstanceOf(FormGroup);
      expect(service.getForm().get('Property.ChildProperty.ChildProperty')).toBeInstanceOf(
        FormControl,
      );
    });

    it('should create empty controls when form data is not provided', () => {
      service.initialize(undefined);

      expect(service.getForm().getRawValue()).toEqual({
        name: null,
        age: null,
        profile: { city: null },
        tags: [],
        items: [],
        Property: { ChildProperty: { ChildProperty: null } },
      });
    });

    it('should throw when a form value cannot be parsed', () => {
      expect(() => service.initialize({ age: 'nope' })).toThrow(
        new JsonSchemaRendererError('Unable to parse value as number.'),
      );
      expect(() => service.getForm()).toThrow(
        new JsonSchemaRendererError('Form data has not been initialized.'),
      );
    });

    it('should throw when form data is not an object', () => {
      expect(() => service.initialize([] as unknown as Record<string, unknown>)).toThrow(
        new JsonSchemaRendererError('Unable to parse value as object.'),
      );
    });

    it('should throw when the form has already been initialized', () => {
      service.initialize(data);

      expect(() => service.initialize(data)).toThrow(
        new JsonSchemaRendererError('Form data has already been initialized.'),
      );
    });

    it('should throw when an array item object contains a nested object', () => {
      const invalidSchema: JsonSchema = {
        type: JsonSchemaType.Object,
        properties: {
          items: {
            type: JsonSchemaType.Array,
            items: {
              type: JsonSchemaType.Object,
              properties: {
                address: {
                  type: JsonSchemaType.Object,
                  properties: { city: { type: JsonSchemaType.String } },
                },
              },
            },
          },
        },
      };

      schemaService.initialize(instanceId, {
        jsonSchema: invalidSchema,
        uiSchema: {
          elementType: ElementType.Layout,
          layoutSelector: 'column-layout',
          elements: [],
        },
      });

      expect(() => service.initialize({ items: [] })).toThrow(
        new JsonSchemaRendererError(
          'Array item property "address" exceeds the supported object depth.',
        ),
      );
    });

    it('should throw when an array item object contains an array of objects', () => {
      const invalidSchema: JsonSchema = {
        type: JsonSchemaType.Object,
        properties: {
          items: {
            type: JsonSchemaType.Array,
            items: {
              type: JsonSchemaType.Object,
              properties: {
                rows: {
                  type: JsonSchemaType.Array,
                  items: { type: JsonSchemaType.Object },
                },
              },
            },
          },
        },
      };

      schemaService.initialize(instanceId, {
        jsonSchema: invalidSchema,
        uiSchema: {
          elementType: ElementType.Layout,
          layoutSelector: 'column-layout',
          elements: [],
        },
      });

      expect(() => service.initialize({})).toThrow(
        new JsonSchemaRendererError(
          'Array item property "rows" must be an array of primitive types.',
        ),
      );
    });
  });

  describe('hasControl', () => {
    it('should report form controls and form arrays', () => {
      service.initialize(data);

      expect(service.hasControl('name')).toBe(true);
      expect(service.hasControl('profile.city')).toBe(true);
      expect(service.hasControl('tags')).toBe(true);
      expect(service.hasControl('items')).toBe(true);
      expect(service.hasControl('Property.ChildProperty.ChildProperty')).toBe(true);
      expect(service.hasControl('profile')).toBe(false);
      expect(service.hasControl('Property')).toBe(false);
      expect(service.hasControl('Property.ChildProperty')).toBe(false);
      expect(service.hasControl('missing')).toBe(false);
    });

    it('should throw when the control id does not match the property id pattern', () => {
      service.initialize(data);

      expect(() => service.hasControl('items.0.title')).toThrow(
        new JsonSchemaRendererError('Control id "items.0.title" is invalid.'),
      );
    });
  });

  describe('isFormControl', () => {
    it('should report only form controls', () => {
      service.initialize(data);

      expect(service.isFormControl('name')).toBe(true);
      expect(service.isFormControl('tags')).toBe(false);
      expect(service.isFormControl('profile')).toBe(false);
      expect(service.isFormControl('missing')).toBe(false);
    });
  });

  describe('isFormArrayOfControls', () => {
    it('should report only form arrays whose items are form controls', () => {
      service.initialize(data);

      expect(service.isFormArrayOfControls('tags')).toBe(true);
      expect(service.isFormArrayOfControls('items')).toBe(false);
      expect(service.isFormArrayOfControls('name')).toBe(false);
      expect(service.isFormArrayOfControls('missing')).toBe(false);
    });
  });

  describe('getValue', () => {
    it('should return the raw value of a control or array', () => {
      service.initialize(data);
      service.disable('name');

      expect(service.getValue('name')).toBe('Ada');
      expect(service.getValue('items')).toEqual([{ title: 'One', scores: [1.5] }]);
      expect(service.getValue('Property.ChildProperty.ChildProperty')).toBe('nested');
    });

    it('should throw when the control id does not exist', () => {
      service.initialize(data);

      expect(() => service.getValue('profile')).toThrow(
        new JsonSchemaRendererError(
          'Control id "profile" was not found as a form control or form array.',
        ),
      );
    });
  });

  describe('getError', () => {
    it('should return the control error', () => {
      service.initialize(data);
      (service.getForm().get('name') as FormControl).setErrors({ required: true });

      expect(service.getError('name')).toEqual({ required: true });
      expect(service.getError('tags')).toBeNull();
    });
  });

  describe('valueChanges', () => {
    it('should emit when the control value changes', () => {
      service.initialize(data);
      const values: unknown[] = [];
      service.valueChanges('name').subscribe((value) => values.push(value));

      service.updateValue('name', 'Grace');

      expect(values).toEqual(['Grace']);
    });
  });

  describe('statusChanges', () => {
    it('should emit when the control status changes', () => {
      service.initialize(data);
      const statuses: unknown[] = [];
      service.statusChanges('name').subscribe((status) => statuses.push(status));

      service.disable('name');

      expect(statuses).toContain('DISABLED');
    });
  });

  describe('updateValue', () => {
    it('should parse the value and mark the control dirty', () => {
      service.initialize(data);

      service.updateValue('age', '40');

      const control = service.getForm().get('age') as FormControl;
      expect(control.value).toBe(40);
      expect(control.dirty).toBe(true);
      expect(service.getForm().dirty).toBe(true);
    });

    it('should throw without marking the control dirty when parsing fails', () => {
      service.initialize(data);

      expect(() => service.updateValue('age', 'nope')).toThrow(
        new JsonSchemaRendererError('Unable to parse value as number.'),
      );
      expect((service.getForm().get('age') as FormControl).dirty).toBe(false);
      expect(service.getValue('age')).toBe(36);
    });

    it('should throw when the control id is a form array', () => {
      service.initialize(data);

      expect(() => service.updateValue('tags', 'a')).toThrow(
        new JsonSchemaRendererError('Control id "tags" is not a form control.'),
      );
    });
  });

  describe('clearValue', () => {
    it('should clear a control and mark it dirty', () => {
      service.initialize(data);

      service.clearValue('name');

      const control = service.getForm().get('name') as FormControl;
      expect(control.value).toBeNull();
      expect(control.dirty).toBe(true);
    });

    it('should clear an array and mark it dirty', () => {
      service.initialize(data);

      service.clearValue('tags');

      const control = service.getForm().get('tags') as FormArray;
      expect(control.getRawValue()).toEqual([]);
      expect(control.dirty).toBe(true);
    });
  });

  describe('disable', () => {
    it('should disable the control', () => {
      service.initialize(data);

      service.disable('name');

      expect(service.getForm().get('name')?.disabled).toBe(true);
    });
  });

  describe('enable', () => {
    it('should enable the control', () => {
      service.initialize(data);
      service.disable('tags');

      service.enable('tags');

      expect(service.getForm().get('tags')?.enabled).toBe(true);
    });
  });

  describe('updateArrayValue', () => {
    it('should replace an array value and mark the array dirty', () => {
      service.initialize(data);

      service.updateArrayValue('items', 0, { title: 'Two', scores: [3, '4'] });

      const array = service.getForm().get('items') as FormArray;
      expect(array.getRawValue()).toEqual([{ title: 'Two', scores: [3, 4] }]);
      expect(array.dirty).toBe(true);
      expect(array.at(0).dirty).toBe(true);
    });

    it('should throw when the index does not exist', () => {
      service.initialize(data);

      expect(() => service.updateArrayValue('tags', 3, 'z')).toThrow(
        new JsonSchemaRendererError('Form array "tags" does not contain index 3.'),
      );
    });
  });

  describe('addArrayValue', () => {
    it('should append a parsed value and mark the array dirty', () => {
      service.initialize(data);

      service.addArrayValue('tags', 'b');
      service.addArrayValue('items', { title: 'Two', scores: [] });

      expect(service.getValue('tags')).toEqual(['a', 'b']);
      expect(service.getValue('items')).toEqual([
        { title: 'One', scores: [1.5] },
        { title: 'Two', scores: [] },
      ]);
      expect((service.getForm().get('tags') as FormArray).dirty).toBe(true);
    });

    it('should throw when the value cannot be parsed', () => {
      service.initialize(data);

      expect(() => service.addArrayValue('items', { title: 'Two', scores: ['nope'] })).toThrow(
        new JsonSchemaRendererError('Unable to parse value as number.'),
      );
      expect((service.getForm().get('items') as FormArray).dirty).toBe(false);
    });
  });

  describe('removeArrayValue', () => {
    it('should remove the value at the index and mark the array dirty', () => {
      service.initialize({ tags: ['a', 'b'] });

      service.removeArrayValue('tags', 0);

      const array = service.getForm().get('tags') as FormArray;
      expect(array.getRawValue()).toEqual(['b']);
      expect(array.dirty).toBe(true);
    });

    it('should throw when the index does not exist', () => {
      service.initialize(data);

      expect(() => service.removeArrayValue('tags', -1)).toThrow(
        new JsonSchemaRendererError('Form array "tags" does not contain index -1.'),
      );
    });
  });

  describe('getForm', () => {
    it('should return the root form group', () => {
      service.initialize(data);

      expect(service.getForm()).toBeInstanceOf(FormGroup);
      expect(service.getForm()).toBe(service.getForm());
    });

    it('should throw when the form has not been initialized', () => {
      expect(() => service.getForm()).toThrow(
        new JsonSchemaRendererError('Form data has not been initialized.'),
      );
    });
  });
});
