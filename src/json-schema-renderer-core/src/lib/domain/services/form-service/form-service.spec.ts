import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  FormArray,
  FormControl,
  FormGroup,
  FormSubmittedEvent,
  PristineChangeEvent,
  TouchedChangeEvent,
  type ValidationErrors,
} from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { vi } from 'vitest';
import {
  FormControlStatuses,
  FormSubmitStatus,
  FormValidationErrorKey,
  LogLevel,
  TranslatableType,
} from '../../constants';
import {
  CustomValidationError,
  ElementType,
  InvalidPropertyIdError,
  JsonSchema,
  JsonSchemaParserError,
  JsonSchemaPropertyError,
  JsonSchemaRendererCoreError,
  JsonSchemaType,
  JsonSchemaTypeError,
  MissingControlError,
  RenderType,
  type CustomValidatorArgs,
  type CustomValidatorToken,
} from '../../models';
import { CUSTOM_VALIDATORS_TOKENS } from '../../tokens';
import { LoggerService } from '../logger-service/logger-service';
import { SchemaService } from '../schema-service/schema-service';
import { SystemConfigurationService } from '../system-configuration-service/system-configuration-service';
import { FormService } from './form-service';

const validatedSchema: JsonSchema = {
  type: JsonSchemaType.Object,
  properties: {
    name: { type: JsonSchemaType.String, minLength: 2 },
    profile: {
      type: JsonSchemaType.Object,
      properties: {
        city: { type: JsonSchemaType.String, minLength: 3 },
      },
    },
    tags: {
      type: JsonSchemaType.Array,
      items: { type: JsonSchemaType.String, minLength: 2 },
    },
    items: {
      type: JsonSchemaType.Array,
      items: {
        type: JsonSchemaType.Object,
        properties: {
          title: { type: JsonSchemaType.String, minLength: 2 },
        },
      },
    },
    Property: {
      type: JsonSchemaType.Object,
      properties: {
        ChildProperty: {
          type: JsonSchemaType.Object,
          properties: {
            ChildProperty: { type: JsonSchemaType.String, minLength: 2 },
          },
        },
      },
    },
  },
};

const createNamedValidator = (
  validatorName: string,
  func: (args: CustomValidatorArgs) => (value: unknown) => CustomValidationError | null,
): CustomValidatorToken => ({ validatorName, func });

const createError = (code: string, translation: string): CustomValidationError =>
  new CustomValidationError(code, { type: TranslatableType.TranslationKey, translation });

const minLengthValidator = createNamedValidator('minLength', ({ schema }) => {
  const minLength = schema.minLength;
  return (value) => {
    if (minLength === undefined || typeof value !== 'string' || value.length >= minLength) {
      return null;
    }

    return createError('minLength', 'Too short.');
  };
});

const nonEmptyArrayValidator = createNamedValidator(
  'nonEmptyArray',
  () => (value) =>
    Array.isArray(value) && value.length === 0 ? createError('nonEmptyArray', 'Empty.') : null,
);

const alwaysFailingValidator = (validatorName: string): CustomValidatorToken =>
  createNamedValidator(
    validatorName,
    () => () => createError(validatorName, `${validatorName} failed.`),
  );

const alwaysPassingValidator = createNamedValidator('alwaysPassing', () => () => null);

const createRecordingValidator = (): CustomValidatorToken =>
  createNamedValidator(
    'recording',
    vi.fn(() => () => null),
  );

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

async function createValidatedService(options: {
  schema?: JsonSchema;
  validators?: CustomValidatorToken[];
  provideEmptyValidators?: boolean;
  enableFormDataValidation?: boolean;
  enableFormDataCleanup?: boolean;
}): Promise<FormService> {
  TestBed.resetTestingModule();
  await TestBed.configureTestingModule({
    schemas: [NO_ERRORS_SCHEMA],
    providers: [
      FormService,
      SystemConfigurationService,
      LoggerService,
      ...(options.provideEmptyValidators
        ? [{ provide: CUSTOM_VALIDATORS_TOKENS, useValue: [] }]
        : []),
      ...(options.validators ?? []).map((validator) => ({
        provide: CUSTOM_VALIDATORS_TOKENS,
        useValue: validator,
        multi: true,
      })),
    ],
  }).compileComponents();

  const schemaService = TestBed.inject(SchemaService);
  const systemConfigurationService = TestBed.inject(SystemConfigurationService);
  systemConfigurationService.initialize(
    {
      languageCode: 'en',
      logLevel: LogLevel.Warn,
      enableFormDataValidation: options.enableFormDataValidation ?? true,
      enableFormDataCleanup: options.enableFormDataCleanup ?? false,
    },
    RenderType.Form,
  );
  schemaService.initialize(systemConfigurationService.getInstanceId(), {
    jsonSchema: options.schema ?? validatedSchema,
    uiSchema: {
      elementType: ElementType.Layout,
      layoutSelector: 'column-layout',
      elements: [],
    },
  });
  return TestBed.inject(FormService);
}

describe('FormServiceTests', () => {
  let service: FormService;
  let schemaService: SchemaService;
  let instanceId: string;
  let errorSpy: ReturnType<typeof vi.spyOn>;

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
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
      providers: [FormService, SystemConfigurationService, LoggerService],
    }).compileComponents();

    schemaService = TestBed.inject(SchemaService);
    const systemConfigurationService = TestBed.inject(SystemConfigurationService);
    systemConfigurationService.initialize(
      {
        languageCode: 'en',
        logLevel: LogLevel.Warn,
        enableFormDataValidation: false,
        enableFormDataCleanup: true,
      },
      RenderType.Form,
    );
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

  afterEach(() => {
    errorSpy.mockRestore();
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
      expectThrownError(() => service.initialize({ age: 'nope' }), JsonSchemaParserError, {
        propertyId: 'age',
        type: JsonSchemaType.Number,
        message: '[json-schema-renderer] Unable to parse value as number.',
      });
      expectThrownError(() => service.getForm(), JsonSchemaRendererCoreError, {
        message: '[json-schema-renderer] Form data has not been initialized.',
      });
    });

    it('should throw when form data is not an object', () => {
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

    it('should throw when the form has already been initialized', () => {
      service.initialize(data);

      expectThrownError(() => service.initialize(data), JsonSchemaRendererCoreError, {
        message: '[json-schema-renderer] Form data has already been initialized.',
      });
    });

    it('should include the array index when a primitive array item cannot be parsed', () => {
      expectThrownError(() => service.initialize({ tags: ['ok', {}] }), JsonSchemaParserError, {
        propertyId: 'tags.1',
        type: JsonSchemaType.String,
        message: '[json-schema-renderer] Unable to parse value as string.',
      });
    });

    it('should include the array index when an object array item property cannot be parsed', () => {
      expectThrownError(
        () => service.initialize({ items: [{ title: 'One', scores: [1, 'nope'] }] }),
        JsonSchemaParserError,
        {
          propertyId: 'items.0.scores.1',
          type: JsonSchemaType.Number,
          message: '[json-schema-renderer] Unable to parse value as number.',
        },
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

      schemaService.clear(instanceId);
      schemaService.initialize(instanceId, {
        jsonSchema: invalidSchema,
        uiSchema: {
          elementType: ElementType.Layout,
          layoutSelector: 'column-layout',
          elements: [],
        },
      });

      expectThrownError(() => service.initialize({ items: [] }), JsonSchemaPropertyError, {
        propertyId: 'items.address',
        message:
          '[json-schema-renderer] Array item property "items.address" exceeds the supported object depth.',
      });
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

      schemaService.clear(instanceId);
      schemaService.initialize(instanceId, {
        jsonSchema: invalidSchema,
        uiSchema: {
          elementType: ElementType.Layout,
          layoutSelector: 'column-layout',
          elements: [],
        },
      });

      expectThrownError(() => service.initialize({}), JsonSchemaTypeError, {
        propertyId: 'items.rows',
        type: JsonSchemaType.Object,
        message:
          '[json-schema-renderer] Array item property "items.rows" must be an array of primitive types.',
      });
    });

    it('should throw when an array item object contains an array without a single items schema', () => {
      const invalidSchema: JsonSchema = {
        type: JsonSchemaType.Object,
        properties: {
          items: {
            type: JsonSchemaType.Array,
            items: {
              type: JsonSchemaType.Object,
              properties: {
                tags: { type: JsonSchemaType.Array },
              },
            },
          },
        },
      };

      schemaService.clear(instanceId);
      schemaService.initialize(instanceId, {
        jsonSchema: invalidSchema,
        uiSchema: {
          elementType: ElementType.Layout,
          layoutSelector: 'column-layout',
          elements: [],
        },
      });

      expectThrownError(() => service.initialize({}), JsonSchemaPropertyError, {
        propertyId: 'items.tags',
        message:
          '[json-schema-renderer] Array item property "items.tags" must declare a single items schema.',
      });
    });

    it('should throw when array items are themselves arrays', () => {
      const invalidSchema: JsonSchema = {
        type: JsonSchemaType.Object,
        properties: {
          matrix: {
            type: JsonSchemaType.Array,
            items: {
              type: JsonSchemaType.Array,
              items: { type: JsonSchemaType.Number },
            },
          },
        },
      };

      schemaService.clear(instanceId);
      schemaService.initialize(instanceId, {
        jsonSchema: invalidSchema,
        uiSchema: {
          elementType: ElementType.Layout,
          layoutSelector: 'column-layout',
          elements: [],
        },
      });

      expectThrownError(() => service.initialize({}), JsonSchemaTypeError, {
        propertyId: 'matrix',
        type: JsonSchemaType.Array,
        message: '[json-schema-renderer] Array items type must be primitive or object.',
      });
    });

    it('should attach registered validators to controls and arrays when validation is enabled', async () => {
      const validated = await createValidatedService({
        validators: [minLengthValidator, nonEmptyArrayValidator],
      });

      validated.initialize({ name: 'A', tags: [] });

      expect(validated.getErrors('name')).toEqual([createError('minLength', 'Too short.')]);
      expect(validated.getErrors('tags')).toEqual([createError('nonEmptyArray', 'Empty.')]);
      expect((validated.getForm().get('tags') as FormArray).validator).not.toBeNull();
    });

    test.each([
      {
        scenario: 'root control',
        data: { name: 'Ada' },
        propertyId: 'name',
        schemaType: JsonSchemaType.String,
      },
      {
        scenario: 'nested control',
        data: {},
        propertyId: 'Property.ChildProperty.ChildProperty',
        schemaType: JsonSchemaType.String,
      },
      {
        scenario: 'array',
        data: {},
        propertyId: 'tags',
        schemaType: JsonSchemaType.Array,
      },
      {
        scenario: 'primitive array item',
        data: { tags: ['ab'] },
        propertyId: 'tags',
        schemaType: JsonSchemaType.String,
      },
      {
        scenario: 'object array item property',
        data: { items: [{ title: 'ab' }] },
        propertyId: 'items.title',
        schemaType: JsonSchemaType.String,
      },
    ])(
      'should call the validator factory with schema, rootSchema and propertyId for $scenario',
      async ({ data: formData, propertyId, schemaType }) => {
        const recording = createRecordingValidator();
        const validated = await createValidatedService({ validators: [recording] });

        validated.initialize(formData);

        expect(recording.func).toHaveBeenCalledWith({
          schema: expect.objectContaining({ type: schemaType }),
          rootSchema: expect.objectContaining({ type: JsonSchemaType.Object }),
          propertyId,
        });
      },
    );

    it('should omit array indexes from custom validator property ids', async () => {
      const recording = createRecordingValidator();
      const validated = await createValidatedService({ validators: [recording] });

      validated.initialize({ tags: ['ab', 'cd'], items: [{ title: 'ab' }] });
      validated.addArrayValue('tags', 'ef');
      validated.updateArrayValue('items', 0, { title: 'xy' });

      expect(recording.func).toHaveBeenCalledWith(
        expect.objectContaining({
          propertyId: 'tags',
          schema: expect.objectContaining({ type: JsonSchemaType.String }),
        }),
      );
      expect(recording.func).toHaveBeenCalledWith(
        expect.objectContaining({ propertyId: 'items.title' }),
      );
      expect(recording.func).not.toHaveBeenCalledWith(
        expect.objectContaining({ propertyId: 'tags.0' }),
      );
      expect(recording.func).not.toHaveBeenCalledWith(
        expect.objectContaining({ propertyId: 'tags.1' }),
      );
      expect(recording.func).not.toHaveBeenCalledWith(
        expect.objectContaining({ propertyId: 'items.0.title' }),
      );
    });

    it('should collect errors from every failing validator', async () => {
      const validated = await createValidatedService({
        validators: [alwaysFailingValidator('first'), alwaysFailingValidator('second')],
      });

      validated.initialize({ name: 'Ada' });

      expect(validated.getErrors('name')).toEqual([
        createError('first', 'first failed.'),
        createError('second', 'second failed.'),
      ]);
    });

    it('should collect only the errors from failing validators', async () => {
      const validated = await createValidatedService({
        validators: [alwaysFailingValidator('first'), alwaysPassingValidator],
      });

      validated.initialize({ name: 'Ada' });

      expect(validated.getErrors('name')).toEqual([createError('first', 'first failed.')]);
    });

    it('should leave controls valid when every validator passes', async () => {
      const validated = await createValidatedService({
        validators: [alwaysPassingValidator, minLengthValidator],
      });

      validated.initialize({ name: 'Ada', tags: ['ab'] });

      expect(validated.getErrors('name')).toEqual([]);
      expect(validated.getErrors('tags')).toEqual([]);
      expect(validated.getForm().valid).toBe(true);
    });

    it('should not call the validator factory when form data validation is disabled', async () => {
      const recording = createRecordingValidator();
      const validated = await createValidatedService({
        validators: [recording, minLengthValidator],
        enableFormDataValidation: false,
      });

      validated.initialize({ name: 'A', tags: ['b'] });

      expect(recording.func).not.toHaveBeenCalled();
      expect(validated.getErrors('name')).toEqual([]);
      expect((validated.getForm().get('tags') as FormArray).validator).toBeNull();
    });

    it('should not attach validators when no validators token is provided', async () => {
      const validated = await createValidatedService({});

      validated.initialize({ name: 'A', tags: ['b'] });

      expect(validated.getErrors('name')).toEqual([]);
      expect(validated.getForm().get('name')?.validator).toBeNull();
      expect((validated.getForm().get('tags') as FormArray).validator).toBeNull();
    });

    it('should not attach validators when the validators list is empty', async () => {
      const validated = await createValidatedService({ provideEmptyValidators: true });

      validated.initialize({ name: 'A', tags: ['b'] });

      expect(validated.getErrors('name')).toEqual([]);
      expect(validated.getForm().get('name')?.validator).toBeNull();
      expect((validated.getForm().get('tags') as FormArray).validator).toBeNull();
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
      expect(service.hasControl('tags.0')).toBe(true);
      expect(service.hasControl('items.0.title')).toBe(true);
      expect(service.hasControl('items.0.scores')).toBe(true);
      expect(service.hasControl('items.0')).toBe(false);
      expect(service.hasControl('tags.5')).toBe(false);
    });

    it('should throw when the control id does not match the indexed property id pattern', () => {
      service.initialize(data);

      expectThrownError(() => service.hasControl('0.name'), InvalidPropertyIdError, {
        propertyId: '0.name',
        message: '[json-schema-renderer] Control id "0.name" is invalid.',
      });
      expectThrownError(() => service.hasControl('items.01.title'), InvalidPropertyIdError, {
        propertyId: 'items.01.title',
        message: '[json-schema-renderer] Control id "items.01.title" is invalid.',
      });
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
    it('should return the value of a control or array', () => {
      service.initialize(data);

      expect(service.getValue('name')).toBe('Ada');
      expect(service.getValue('items')).toEqual([{ title: 'One', scores: [1.5] }]);
      expect(service.getValue('Property.ChildProperty.ChildProperty')).toBe('nested');
      expect(service.getValue('tags.0')).toBe('a');
      expect(service.getValue('items.0.title')).toBe('One');
    });

    it('should not return a value when the control is disabled', () => {
      service.initialize(data);

      service.disable('name');

      expect(service.getValue('name')).toBeNull();
      expect(service.getForm().get('name')?.value).toBe('Ada');
    });

    it('should return an empty array when a form array is disabled', () => {
      service.initialize(data);
      service.getForm().get('tags')?.disable();

      expect(service.getValue('tags')).toEqual([]);
    });

    it('should not include a disabled array item in the form array value', () => {
      service.initialize({ ...data, tags: ['a', 'b'] });

      service.disable('tags.0');

      expect(service.getValue('tags')).toEqual(['b']);
    });

    it('should throw when the control id does not exist', () => {
      service.initialize(data);

      expectThrownError(() => service.getValue('profile'), MissingControlError, {
        propertyId: 'profile',
        message:
          '[json-schema-renderer] Control id "profile" was not found as a form control or form array.',
      });
    });
  });

  describe('getErrors', () => {
    it('should return custom validation errors for the control', () => {
      service.initialize(data);
      const error = new CustomValidationError('required', {
        type: TranslatableType.TranslationKey,
        translation: 'Required.',
      });
      (service.getForm().get('name') as FormControl).setErrors({
        [FormValidationErrorKey.CustomValidationErrors]: [error],
      });

      expect(service.getErrors('name')).toEqual([error]);
      expect(service.getErrors('tags')).toEqual([]);
    });

    it('should return CustomValidationError instances produced by a real validator', async () => {
      const validated = await createValidatedService({ validators: [minLengthValidator] });
      validated.initialize({ name: 'A' });

      const result = validated.getErrors('name');

      expect(result).toEqual([createError('minLength', 'Too short.')]);
      expect(result[0]).toBeInstanceOf(CustomValidationError);
    });

    it('should filter out entries that are not CustomValidationError instances', () => {
      service.initialize(data);
      const error = createError('required', 'Required.');
      (service.getForm().get('name') as FormControl).setErrors({
        [FormValidationErrorKey.CustomValidationErrors]: [
          error,
          { code: 'plain', translation: 'Plain.' },
        ],
      });

      const result = service.getErrors('name');

      expect(result).toEqual([error]);
    });

    test.each<{ scenario: string; errors: ValidationErrors | null }>([
      {
        scenario: 'a non-array custom errors value',
        errors: { [FormValidationErrorKey.CustomValidationErrors]: 'x' },
      },
      { scenario: 'only unrelated error keys', errors: { required: true } },
      { scenario: 'null errors', errors: null },
    ])('should return an empty list for $scenario', ({ errors }) => {
      service.initialize(data);
      (service.getForm().get('name') as FormControl).setErrors(errors);

      const result = service.getErrors('name');

      expect(result).toEqual([]);
    });

    it('should throw when the control id does not exist', () => {
      service.initialize(data);

      expectThrownError(() => service.getErrors('missing'), MissingControlError, {
        propertyId: 'missing',
        message:
          '[json-schema-renderer] Control id "missing" was not found as a form control or form array.',
      });
    });

    it('should return custom validation errors for a form array', async () => {
      const validated = await createValidatedService({ validators: [nonEmptyArrayValidator] });
      validated.initialize({ tags: [] });

      const result = validated.getErrors('tags');

      expect(result).toEqual([createError('nonEmptyArray', 'Empty.')]);
    });

    it('should return custom validation errors for an indexed primitive array item', async () => {
      const validated = await createValidatedService({ validators: [minLengthValidator] });
      validated.initialize({ tags: ['ok', 'x'] });

      expect(validated.getErrors('tags.0')).toEqual([]);
      expect(validated.getErrors('tags.1')).toEqual([createError('minLength', 'Too short.')]);
    });

    it('should return custom validation errors for an indexed object array property', async () => {
      const validated = await createValidatedService({ validators: [minLengthValidator] });
      validated.initialize({ items: [{ title: 'x' }] });

      expect(validated.getErrors('items.0.title')).toEqual([
        createError('minLength', 'Too short.'),
      ]);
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

    it('should emit INVALID then VALID when a value changes from invalid to valid', async () => {
      const validated = await createValidatedService({ validators: [minLengthValidator] });
      validated.initialize({ name: 'Ada' });
      const statuses: unknown[] = [];
      validated.statusChanges('name').subscribe((status) => statuses.push(status));

      validated.updateValue('name', 'A');
      validated.updateValue('name', 'Ada');

      expect(statuses).toEqual(['INVALID', 'VALID']);
    });
  });

  describe('updateValue', () => {
    it('should parse the value without marking the control dirty', () => {
      service.initialize(data);

      service.updateValue('age', '40');

      const control = service.getForm().get('age') as FormControl;
      expect(control.value).toBe(40);
      expect(control.dirty).toBe(false);
      expect(service.getForm().dirty).toBe(false);
    });

    it('should throw without changing the control when parsing fails', () => {
      service.initialize(data);

      expectThrownError(() => service.updateValue('age', 'nope'), JsonSchemaParserError, {
        propertyId: 'age',
        type: JsonSchemaType.Number,
        message: '[json-schema-renderer] Unable to parse value as number.',
      });
      expect((service.getForm().get('age') as FormControl).dirty).toBe(false);
      expect(service.getValue('age')).toBe(36);
    });

    it('should throw with the indexed property id when an object array item cannot be parsed', () => {
      service.initialize(data);

      expectThrownError(() => service.updateValue('items.0.title', {}), JsonSchemaParserError, {
        propertyId: 'items.0.title',
        type: JsonSchemaType.String,
        message: '[json-schema-renderer] Unable to parse value as string.',
      });
      expect(service.getValue('items.0.title')).toBe('One');
    });

    it('should update validation errors as the value moves between invalid and valid', async () => {
      const validated = await createValidatedService({ validators: [minLengthValidator] });
      validated.initialize({ name: 'Ada' });

      validated.updateValue('name', 'A');
      const invalidErrors = validated.getErrors('name');
      validated.updateValue('name', 'Grace');
      const validErrors = validated.getErrors('name');

      expect(invalidErrors).toEqual([createError('minLength', 'Too short.')]);
      expect(validErrors).toEqual([]);
    });

    it('should throw when the control id is a form array', () => {
      service.initialize(data);

      expectThrownError(() => service.updateValue('tags', 'a'), MissingControlError, {
        propertyId: 'tags',
        message: '[json-schema-renderer] Control id "tags" is not a form control.',
      });
    });

    it('should parse and update an indexed primitive array item', () => {
      service.initialize(data);

      service.updateValue('tags.0', 'z');

      expect(service.getValue('tags.0')).toBe('z');
      expect(service.getValue('tags')).toEqual(['z']);
    });

    it('should parse and update an indexed object array property', () => {
      service.initialize(data);

      service.updateValue('items.0.title', 'Two');

      expect(service.getValue('items.0.title')).toBe('Two');
      expect(service.getValue('items')).toEqual([{ title: 'Two', scores: [1.5] }]);
    });

    it('should reject a leading-zero index without changing values', () => {
      service.initialize(data);

      expectThrownError(
        () => service.updateValue('items.01.title', 'XYZ'),
        InvalidPropertyIdError,
        {
          propertyId: 'items.01.title',
          message: '[json-schema-renderer] Control id "items.01.title" is invalid.',
        },
      );
      expect(service.getValue('items.0.title')).toBe('One');
    });
  });

  describe('clearValue', () => {
    it('should clear a control without marking it dirty', () => {
      service.initialize(data);

      service.clearValue('name');

      const control = service.getForm().get('name') as FormControl;
      expect(control.value).toBeNull();
      expect(control.dirty).toBe(false);
    });

    it('should clear an array without marking it dirty', () => {
      service.initialize(data);

      service.clearValue('tags');

      const control = service.getForm().get('tags') as FormArray;
      expect(control.getRawValue()).toEqual([]);
      expect(control.dirty).toBe(false);
    });
  });

  describe('disable', () => {
    it('should disable the control without clearing its value', () => {
      service.initialize(data);

      service.disable('name');

      expect(service.getForm().get('name')?.disabled).toBe(true);
      expect(service.getForm().get('name')?.value).toBe('Ada');
      expect(service.getValue('name')).toBeNull();
    });

    it('should disable a form array without clearing its items', () => {
      service.initialize(data);

      service.disable('tags');

      expect(service.getForm().get('tags')?.disabled).toBe(true);
      expect((service.getForm().get('tags') as FormArray).length).toBe(1);
      expect((service.getForm().get('tags') as FormArray).getRawValue()).toEqual(['a']);
      expect(service.getValue('tags')).toEqual([]);
    });

    it('should disable a form control in its parent array without removing it', () => {
      service.initialize({ ...data, tags: ['a', 'b'] });

      service.disable('tags.0');

      const tags = service.getForm().get('tags') as FormArray;
      expect(tags.length).toBe(2);
      expect(tags.at(0)?.disabled).toBe(true);
      expect(tags.at(1)?.disabled).toBe(false);
      expect(tags.value).toEqual(['b']);
      expect(tags.getRawValue()).toEqual(['a', 'b']);
    });

    it('should honor onlySelf when disabling a control in a form array', () => {
      service.initialize({ ...data, tags: ['a', 'b'] });

      service.disable('tags.0', true);

      const tags = service.getForm().get('tags') as FormArray;
      expect(tags.at(0)?.disabled).toBe(true);
      expect(tags.disabled).toBe(false);
    });

    it('should disable a nested control without disabling its parent when onlySelf is true', () => {
      service.initialize(data);

      service.disable('profile.city', true);

      expect(service.isDisabled('profile.city')).toBe(true);
      expect(service.getForm().get('profile')?.disabled).toBe(false);
    });

    it('should disable the parent of a nested control by default', () => {
      service.initialize(data);

      service.disable('profile.city');

      expect(service.isDisabled('profile.city')).toBe(true);
      expect(service.getForm().get('profile')?.disabled).toBe(true);
    });
  });

  describe('enable', () => {
    it('should enable the control', () => {
      service.initialize(data);
      service.disable('tags');

      service.enable('tags');

      expect(service.getForm().get('tags')?.enabled).toBe(true);
    });

    it('should enable a nested control without enabling its parent when onlySelf is true', () => {
      service.initialize(data);
      service.disable('profile.city');

      service.enable('profile.city', true);

      expect(service.getForm().get('profile.city')?.enabled).toBe(true);
      expect(service.getForm().get('profile')?.disabled).toBe(true);
    });

    it('should enable the parent of a nested control by default', () => {
      service.initialize(data);
      service.disable('profile.city');

      service.enable('profile.city');

      expect(service.getForm().get('profile.city')?.enabled).toBe(true);
      expect(service.getForm().get('profile')?.enabled).toBe(true);
    });
  });

  describe('updateArrayValue', () => {
    it('should replace an array value without marking the array dirty', () => {
      service.initialize(data);

      service.updateArrayValue('items', 0, { title: 'Two', scores: [3, '4'] });

      const array = service.getForm().get('items') as FormArray;
      expect(array.getRawValue()).toEqual([{ title: 'Two', scores: [3, 4] }]);
      expect(array.dirty).toBe(false);
      expect(array.at(0).dirty).toBe(false);
    });

    it('should attach validators to a replaced primitive item', async () => {
      const validated = await createValidatedService({ validators: [minLengthValidator] });
      validated.initialize({ tags: ['ab'] });

      validated.updateArrayValue('tags', 0, 'x');

      const item = (validated.getForm().get('tags') as FormArray).at(0);
      expect(item.errors).toEqual({
        [FormValidationErrorKey.CustomValidationErrors]: [createError('minLength', 'Too short.')],
      });
    });

    it('should throw when the index does not exist', () => {
      service.initialize(data);

      expectThrownError(() => service.updateArrayValue('tags', 3, 'z'), MissingControlError, {
        propertyId: 'tags',
        message: '[json-schema-renderer] Form array "tags" does not contain index 3.',
      });
    });

    it('should throw with the indexed property id when the replacement cannot be parsed', () => {
      service.initialize(data);

      expectThrownError(
        () => service.updateArrayValue('items', 0, { title: 'Two', scores: ['nope'] }),
        JsonSchemaParserError,
        {
          propertyId: 'items.0.scores.0',
          type: JsonSchemaType.Number,
          message: '[json-schema-renderer] Unable to parse value as number.',
        },
      );
      expect(service.getValue('items')).toEqual([{ title: 'One', scores: [1.5] }]);
    });
  });

  describe('addArrayValue', () => {
    it('should append a parsed value without marking the array dirty', () => {
      service.initialize(data);

      service.addArrayValue('tags', 'b');
      service.addArrayValue('items', { title: 'Two', scores: [] });

      expect(service.getValue('tags')).toEqual(['a', 'b']);
      expect(service.getValue('items')).toEqual([
        { title: 'One', scores: [1.5] },
        { title: 'Two', scores: [] },
      ]);
      expect((service.getForm().get('tags') as FormArray).dirty).toBe(false);
    });

    it('should attach validators to an appended primitive item', async () => {
      const validated = await createValidatedService({ validators: [minLengthValidator] });
      validated.initialize({ tags: ['ab'] });

      validated.addArrayValue('tags', 'x');
      validated.addArrayValue('tags', 'abc');

      const array = validated.getForm().get('tags') as FormArray;
      expect(array.at(1).errors).toEqual({
        [FormValidationErrorKey.CustomValidationErrors]: [createError('minLength', 'Too short.')],
      });
      expect(array.at(2).errors).toBeNull();
    });

    it('should throw when the value cannot be parsed', () => {
      service.initialize(data);

      expectThrownError(
        () => service.addArrayValue('items', { title: 'Two', scores: ['nope'] }),
        JsonSchemaParserError,
        {
          propertyId: 'items.1.scores.0',
          type: JsonSchemaType.Number,
          message: '[json-schema-renderer] Unable to parse value as number.',
        },
      );
      expect((service.getForm().get('items') as FormArray).length).toBe(1);
    });

    it('should throw when the control id is not a form array', () => {
      service.initialize(data);

      expectThrownError(() => service.addArrayValue('name', 'a'), MissingControlError, {
        propertyId: 'name',
        message: '[json-schema-renderer] Control id "name" is not a form array.',
      });
    });
  });

  describe('removeArrayValue', () => {
    it('should remove the value at the index without marking the array dirty', () => {
      service.initialize({ tags: ['a', 'b'] });

      service.removeArrayValue('tags', 0);

      const array = service.getForm().get('tags') as FormArray;
      expect(array.getRawValue()).toEqual(['b']);
      expect(array.dirty).toBe(false);
    });

    it('should throw when the index does not exist', () => {
      service.initialize(data);

      expectThrownError(() => service.removeArrayValue('tags', -1), MissingControlError, {
        propertyId: 'tags',
        message: '[json-schema-renderer] Form array "tags" does not contain index -1.',
      });
    });
  });

  describe('markAsDirty', () => {
    it('should mark the control as dirty', () => {
      service.initialize(data);

      service.markAsDirty('name');

      expect(service.isDirty('name')).toBe(true);
      expect(service.getForm().get('name')?.dirty).toBe(true);
    });

    it('should mark a form array as dirty', () => {
      service.initialize(data);

      service.markAsDirty('tags');

      expect(service.isDirty('tags')).toBe(true);
    });

    it('should not mark the parent as dirty when onlySelf is true', () => {
      service.initialize(data);

      service.markAsDirty('tags.0', true);

      expect(service.isDirty('tags.0')).toBe(true);
      expect(service.getForm().get('tags')?.dirty).toBe(false);
    });

    it('should mark the parent as dirty by default', () => {
      service.initialize(data);

      service.markAsDirty('tags.0');

      expect(service.getForm().get('tags')?.dirty).toBe(true);
    });
  });

  describe('markAsPristine', () => {
    it('should mark the control as pristine', () => {
      service.initialize(data);
      service.markAsDirty('name');

      service.markAsPristine('name');

      expect(service.isDirty('name')).toBe(false);
      expect(service.getForm().get('name')?.pristine).toBe(true);
    });

    it('should mark a form array as pristine', () => {
      service.initialize(data);
      service.markAsDirty('tags');

      service.markAsPristine('tags');

      expect(service.isDirty('tags')).toBe(false);
    });

    it('should not mark the parent as pristine when onlySelf is true', () => {
      service.initialize(data);
      service.markAsDirty('tags.0');

      service.markAsPristine('tags.0', true);

      expect(service.isDirty('tags.0')).toBe(false);
      expect(service.getForm().get('tags')?.dirty).toBe(true);
    });

    it('should mark the parent as pristine by default when no sibling is dirty', () => {
      service.initialize(data);
      service.markAsDirty('tags.0');

      service.markAsPristine('tags.0');

      expect(service.getForm().get('tags')?.pristine).toBe(true);
    });
  });

  describe('markAsTouched', () => {
    it('should mark the control as touched', () => {
      service.initialize(data);

      service.markAsTouched('name');

      expect(service.isTouched('name')).toBe(true);
      expect(service.getForm().get('name')?.touched).toBe(true);
    });

    it('should mark a form array as touched', () => {
      service.initialize(data);

      service.markAsTouched('tags');

      expect(service.isTouched('tags')).toBe(true);
    });

    it('should not mark the parent as touched when onlySelf is true', () => {
      service.initialize(data);

      service.markAsTouched('tags.0', true);

      expect(service.isTouched('tags.0')).toBe(true);
      expect(service.getForm().get('tags')?.touched).toBe(false);
    });

    it('should mark the parent as touched by default', () => {
      service.initialize(data);

      service.markAsTouched('tags.0');

      expect(service.getForm().get('tags')?.touched).toBe(true);
    });
  });

  describe('markAsUntouched', () => {
    it('should mark the control as untouched', () => {
      service.initialize(data);
      service.markAsTouched('name');

      service.markAsUntouched('name');

      expect(service.isTouched('name')).toBe(false);
      expect(service.getForm().get('name')?.touched).toBe(false);
    });

    it('should mark a form array as untouched', () => {
      service.initialize(data);
      service.markAsTouched('tags');

      service.markAsUntouched('tags');

      expect(service.isTouched('tags')).toBe(false);
    });

    it('should not mark the parent as untouched when onlySelf is true', () => {
      service.initialize(data);
      service.markAsTouched('tags.0');

      service.markAsUntouched('tags.0', true);

      expect(service.isTouched('tags.0')).toBe(false);
      expect(service.getForm().get('tags')?.touched).toBe(true);
    });

    it('should mark the parent as untouched by default when no sibling is touched', () => {
      service.initialize(data);
      service.markAsTouched('tags.0');

      service.markAsUntouched('tags.0');

      expect(service.getForm().get('tags')?.touched).toBe(false);
    });
  });

  describe('isInvalid', () => {
    it('should report whether the control is invalid', async () => {
      const validated = await createValidatedService({ validators: [minLengthValidator] });
      validated.initialize({ name: 'A' });

      expect(validated.isInvalid('name')).toBe(true);

      validated.updateValue('name', 'Ada');

      expect(validated.isInvalid('name')).toBe(false);
    });
  });

  describe('isTouched', () => {
    it('should report whether the control is touched', () => {
      service.initialize(data);

      expect(service.isTouched('name')).toBe(false);

      service.markAsTouched('name');

      expect(service.isTouched('name')).toBe(true);
    });
  });

  describe('isDirty', () => {
    it('should report whether the control is dirty', () => {
      service.initialize(data);

      expect(service.isDirty('name')).toBe(false);

      service.markAsDirty('name');

      expect(service.isDirty('name')).toBe(true);
    });
  });

  describe('isDisabled', () => {
    it('should report whether the control is disabled', () => {
      service.initialize(data);

      expect(service.isDisabled('name')).toBe(false);

      service.disable('name');

      expect(service.isDisabled('name')).toBe(true);
    });
  });

  describe('getStatus', () => {
    it('should return the control status', async () => {
      const validated = await createValidatedService({ validators: [minLengthValidator] });
      validated.initialize({ name: 'Ada' });

      expect(validated.getStatus('name')).toBe(FormControlStatuses.Valid);

      validated.updateValue('name', 'A');

      expect(validated.getStatus('name')).toBe(FormControlStatuses.Invalid);

      validated.disable('name');

      expect(validated.getStatus('name')).toBe(FormControlStatuses.Disabled);
    });
  });

  describe('events', () => {
    it('should emit when the control value changes', () => {
      service.initialize(data);
      const events: unknown[] = [];
      service.events('name').subscribe((event) => events.push(event));

      service.updateValue('name', 'Grace');

      expect(events.length).toBeGreaterThan(0);
    });

    it('should emit a touched change when a touched control is marked untouched then touched', () => {
      service.initialize(data);
      const events: unknown[] = [];
      service.events('name').subscribe((event) => events.push(event));
      service.markAsTouched('name');
      const afterFirstTouch = events.length;

      service.markAsTouched('name');

      expect(events.length).toBe(afterFirstTouch);

      service.markAsUntouched('name');
      service.markAsTouched('name');

      expect(events.filter((event) => event instanceof TouchedChangeEvent)).toHaveLength(3);
    });

    it('should emit a pristine change when a dirty control is marked pristine then dirty', () => {
      service.initialize(data);
      const events: unknown[] = [];
      service.events('name').subscribe((event) => events.push(event));
      service.markAsDirty('name');
      const afterFirstDirty = events.length;

      service.markAsDirty('name');

      expect(events.length).toBe(afterFirstDirty);

      service.markAsPristine('name');
      service.markAsDirty('name');

      expect(events.filter((event) => event instanceof PristineChangeEvent)).toHaveLength(3);
    });
  });

  describe('getForm', () => {
    it('should return the root form group', () => {
      service.initialize(data);

      expect(service.getForm()).toBeInstanceOf(FormGroup);
      expect(service.getForm()).toBe(service.getForm());
    });

    it('should throw when the form has not been initialized', () => {
      expectThrownError(() => service.getForm(), JsonSchemaRendererCoreError, {
        message: '[json-schema-renderer] Form data has not been initialized.',
      });
    });
  });

  describe('applyExternalErrors', () => {
    it('should set errors on matching form controls and arrays', () => {
      service.initialize(data);

      const nameError = new CustomValidationError('server', {
        type: TranslatableType.TranslationKey,
        translation: 'Name is invalid.',
      });
      const tagsError = new CustomValidationError('server', {
        type: TranslatableType.TranslationKey,
        translation: 'Tags are invalid.',
      });

      service.applyExternalErrors([
        { controlId: 'name', error: nameError },
        { controlId: 'tags', error: tagsError },
      ]);

      expect(service.getErrors('name')).toEqual([nameError]);
      expect(service.getErrors('tags')).toEqual([tagsError]);
      expect((service.getForm().get('name') as FormControl).touched).toBe(false);
    });

    it('should omit and warn when the control id does not match a control or array', () => {
      const logger = TestBed.inject(LoggerService);
      const warn = vi.spyOn(logger, 'warn');
      service.initialize(data);

      service.applyExternalErrors([
        {
          controlId: 'profile',
          error: new CustomValidationError('server', {
            type: TranslatableType.TranslationKey,
            translation: 'Missing.',
          }),
        },
      ]);

      expect(warn).toHaveBeenCalledWith(
        'External validation error for control id "profile" was omitted because no matching form control or form array was found.',
      );
      expect(service.getForm().get('profile')?.errors).toBeNull();
    });

    it('should replace the errors produced by validators', async () => {
      const validated = await createValidatedService({ validators: [minLengthValidator] });
      validated.initialize({ name: 'A' });
      const serverError = createError('server', 'Server.');

      validated.applyExternalErrors([{ controlId: 'name', error: serverError }]);

      expect(validated.getErrors('name')).toEqual([serverError]);
    });

    it('should replace other error keys on the control', () => {
      service.initialize(data);
      const serverError = createError('server', 'Server.');
      (service.getForm().get('name') as FormControl).setErrors({ required: true });

      service.applyExternalErrors([{ controlId: 'name', error: serverError }]);

      expect(service.getErrors('name')).toEqual([serverError]);
    });

    it('should replace previously applied external errors', () => {
      service.initialize(data);
      const first = createError('first', 'First.');
      const second = createError('second', 'Second.');
      service.applyExternalErrors([{ controlId: 'name', error: first }]);

      service.applyExternalErrors([{ controlId: 'name', error: second }]);

      expect(service.getErrors('name')).toEqual([second]);
    });

    test.each([{ controlId: 'items.0.title' }, { controlId: 'tags.0' }])(
      'should set errors on the indexed control id "$controlId"',
      ({ controlId }) => {
        service.initialize(data);
        const serverError = createError('server', 'Server.');

        service.applyExternalErrors([{ controlId, error: serverError }]);

        expect(service.getErrors(controlId)).toEqual([serverError]);
        expect(service.getForm().get(controlId)?.touched).toBe(false);
      },
    );

    test.each([{ controlId: 'items.5.title' }, { controlId: 'missing' }])(
      'should warn without throwing when the control id "$controlId" has no matching control',
      ({ controlId }) => {
        const logger = TestBed.inject(LoggerService);
        const warn = vi.spyOn(logger, 'warn');
        service.initialize(data);

        const act = (): void =>
          service.applyExternalErrors([{ controlId, error: createError('server', 'Server.') }]);

        expect(act).not.toThrow();
        expect(warn).toHaveBeenCalledWith(
          `External validation error for control id "${controlId}" was omitted because no matching form control or form array was found.`,
        );
      },
    );

    test.each([
      { controlId: '0.name' },
      { controlId: 'items..title' },
      { controlId: 'items.01.title' },
    ])('should warn that the control id "$controlId" is invalid', ({ controlId }) => {
      const logger = TestBed.inject(LoggerService);
      const warn = vi.spyOn(logger, 'warn');
      service.initialize(data);

      const act = (): void =>
        service.applyExternalErrors([
          { controlId, error: createError('server', 'Server.') },
          { controlId: 'name', error: createError('taken', 'Name taken.') },
        ]);

      expect(act).not.toThrow();
      expect(warn).toHaveBeenCalledWith(
        `External validation error for control id "${controlId}" was omitted because the control id is invalid.`,
      );
      expect(service.getErrors('name')).toEqual([createError('taken', 'Name taken.')]);
    });

    it('should set errors on a nested control and mark it touched', () => {
      service.initialize(data);
      const serverError = createError('server', 'City.');

      service.applyExternalErrors([{ controlId: 'profile.city', error: serverError }]);

      expect(service.getErrors('profile.city')).toEqual([serverError]);
      expect(service.getForm().get('profile.city')?.touched).toBe(false);
    });

    it('should not change any control when the list is empty', () => {
      service.initialize(data);

      service.applyExternalErrors([]);

      expect(service.getErrors('name')).toEqual([]);
      expect(service.getForm().touched).toBe(false);
    });

    it('should accumulate multiple errors for the same control', () => {
      service.initialize(data);
      const first = createError('first', 'First.');
      const second = createError('second', 'Second.');

      service.applyExternalErrors([
        { controlId: 'name', error: first },
        { controlId: 'name', error: second },
      ]);

      expect(service.getErrors('name')).toEqual([first, second]);
    });

    it('should not mark form arrays as touched', () => {
      service.initialize(data);

      service.applyExternalErrors([{ controlId: 'tags', error: createError('server', 'Tags.') }]);

      expect(service.getForm().get('tags')?.touched).toBe(false);
    });
  });

  describe('submit', () => {
    it('should return invalid status with control errors when the form is invalid', () => {
      service.initialize(data);
      const requiredError = new CustomValidationError('required', {
        type: TranslatableType.TranslationKey,
        translation: 'Required.',
      });
      (service.getForm().get('name') as FormControl).setErrors({
        [FormValidationErrorKey.CustomValidationErrors]: [requiredError],
      });

      expect(service.submit()).toEqual({
        status: FormSubmitStatus.Invalid,
        errors: [{ controlId: 'name', error: requiredError }],
      });
    });

    it('should return cleaned data when valid and cleanup is enabled', () => {
      service.initialize(data);
      service.clearValue('age');
      (service.getForm().get('profile.city') as FormControl).setValue('');
      service.addArrayValue('tags', '');
      (service.getForm().get('Property.ChildProperty.ChildProperty') as FormControl).setValue('');

      expect(service.submit()).toEqual({
        status: FormSubmitStatus.Valid,
        data: {
          name: 'Ada',
          profile: {},
          tags: ['a'],
          items: [{ title: 'One', scores: [1.5] }],
          Property: { ChildProperty: {} },
        },
      });
    });

    it('should omit disabled controls from submitted data', () => {
      service.initialize(data);

      service.disable('name');

      expect(service.submit()).toEqual({
        status: FormSubmitStatus.Valid,
        data: {
          age: 36,
          profile: { city: 'London' },
          tags: ['a'],
          items: [{ title: 'One', scores: [1.5] }],
          Property: { ChildProperty: { ChildProperty: 'nested' } },
        },
      });
    });

    it('should return invalid status with errors from real validators including nested controls', async () => {
      const validated = await createValidatedService({ validators: [minLengthValidator] });
      validated.initialize({
        name: 'A',
        profile: { city: 'ab' },
        Property: { ChildProperty: { ChildProperty: 'x' } },
      });

      const result = validated.submit();

      expect(result).toEqual({
        status: FormSubmitStatus.Invalid,
        errors: [
          { controlId: 'name', error: createError('minLength', 'Too short.') },
          { controlId: 'profile.city', error: createError('minLength', 'Too short.') },
          {
            controlId: 'Property.ChildProperty.ChildProperty',
            error: createError('minLength', 'Too short.'),
          },
        ],
      });
    });

    it('should include array item paths in the collected errors', async () => {
      const validated = await createValidatedService({ validators: [minLengthValidator] });
      validated.initialize({
        name: 'Ada',
        profile: { city: 'London' },
        tags: ['ok', 'x'],
        items: [{ title: 'x' }],
        Property: { ChildProperty: { ChildProperty: 'ok' } },
      });

      const result = validated.submit();

      expect(result).toEqual({
        status: FormSubmitStatus.Invalid,
        errors: [
          { controlId: 'tags.1', error: createError('minLength', 'Too short.') },
          { controlId: 'items.0.title', error: createError('minLength', 'Too short.') },
        ],
      });
    });

    it('should update value and validity of nested controls and arrays without emitting events', () => {
      service.initialize(data);
      const tagsEvents: unknown[] = [];
      const itemsEvents: unknown[] = [];
      service.events('tags').subscribe((event) => tagsEvents.push(event));
      service.events('items').subscribe((event) => itemsEvents.push(event));

      service.submit();

      expect(tagsEvents).toEqual([]);
      expect(itemsEvents).toEqual([]);
    });

    it('should recompute form and group validity when nested controls were updated with onlySelf', async () => {
      const validated = await createValidatedService({ validators: [minLengthValidator] });
      validated.initialize({
        name: 'Ada',
        profile: { city: 'London' },
        tags: ['ok'],
        items: [{ title: 'One', scores: [1] }],
        Property: { ChildProperty: { ChildProperty: 'nested' } },
      });
      expect(validated.getForm().valid).toBe(true);

      (validated.getForm().get('profile.city') as FormControl).setValue('ab', {
        onlySelf: true,
        emitEvent: false,
      });

      expect(validated.getForm().get('profile.city')?.invalid).toBe(true);
      expect(validated.getForm().get('profile')?.valid).toBe(true);
      expect(validated.getForm().valid).toBe(true);

      const result = validated.submit();

      expect(validated.getForm().get('profile')?.invalid).toBe(true);
      expect(validated.getForm().invalid).toBe(true);
      expect(result).toEqual({
        status: FormSubmitStatus.Invalid,
        errors: [{ controlId: 'profile.city', error: createError('minLength', 'Too short.') }],
      });
    });

    it('should emit a form submitted event', async () => {
      service.initialize(data);
      const submitted = firstValueFrom(service.formSubmittedEvents());

      service.submit();

      await expect(submitted).resolves.toBeInstanceOf(FormSubmittedEvent);
    });

    it('should not mark controls as touched', async () => {
      const validated = await createValidatedService({ validators: [minLengthValidator] });
      validated.initialize({ name: 'A', tags: ['ab'] });

      validated.submit();

      expect(validated.getForm().touched).toBe(false);
      expect(validated.getForm().get('name')?.touched).toBe(false);
      expect(validated.getForm().get('tags')?.touched).toBe(false);
      expect(validated.getForm().get('tags.0')?.touched).toBe(false);
    });

    it('should not include data when the result is invalid', async () => {
      const validated = await createValidatedService({ validators: [minLengthValidator] });
      validated.initialize({ name: 'A' });

      const result = validated.submit();

      expect(result.status).toBe(FormSubmitStatus.Invalid);
      expect(result).not.toHaveProperty('data');
    });

    it('should return data when valid and cleanup is disabled', async () => {
      const validated = await createValidatedService({
        validators: [minLengthValidator],
        enableFormDataCleanup: false,
      });
      validated.initialize({ name: 'Ada', profile: { city: 'London' }, tags: ['ab'] });

      const result = validated.submit();

      expect(result).toEqual({
        status: FormSubmitStatus.Valid,
        data: {
          name: 'Ada',
          profile: { city: 'London' },
          tags: ['ab'],
          items: [],
          Property: { ChildProperty: { ChildProperty: null } },
        },
      });
    });

    it('should keep externally applied errors when submitting afterwards', async () => {
      const validated = await createValidatedService({ validators: [minLengthValidator] });
      validated.initialize({ name: 'Ada' });
      const serverError = createError('server', 'Server.');
      validated.applyExternalErrors([{ controlId: 'name', error: serverError }]);

      const result = validated.submit();

      expect(result).toEqual({
        status: FormSubmitStatus.Invalid,
        errors: [{ controlId: 'name', error: serverError }],
      });
    });

    it('should keep external errors alongside validator errors of a different type when submitting', async () => {
      const validated = await createValidatedService({ validators: [minLengthValidator] });
      validated.initialize({ name: 'A' });
      const serverError = createError('server', 'Server.');
      validated.applyExternalErrors([{ controlId: 'name', error: serverError }]);

      const result = validated.submit();

      expect(result).toEqual({
        status: FormSubmitStatus.Invalid,
        errors: [
          { controlId: 'name', error: createError('minLength', 'Too short.') },
          { controlId: 'name', error: serverError },
        ],
      });
    });

    it('should not duplicate errors of the same type when submitting', async () => {
      const validated = await createValidatedService({ validators: [minLengthValidator] });
      validated.initialize({ name: 'A' });
      validated.applyExternalErrors([
        { controlId: 'name', error: createError('minLength', 'External.') },
      ]);

      const result = validated.submit();

      expect(result).toEqual({
        status: FormSubmitStatus.Invalid,
        errors: [{ controlId: 'name', error: createError('minLength', 'Too short.') }],
      });
    });
  });
});
