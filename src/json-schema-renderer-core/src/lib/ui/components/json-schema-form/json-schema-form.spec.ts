import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject } from 'rxjs';
import { type Mocked, vi } from 'vitest';
import { FormSubmitStatus, LogLevel, TranslatableType } from '../../../domain/constants';
import {
  CustomValidationError,
  ElementType,
  FormDefinition,
  FormSubmitResult,
  JsonSchemaRendererCoreError,
  JsonSchemaType,
  RenderType,
  SystemConfiguration,
} from '../../../domain/models';
import {
  BindingEvaluationService,
  ControlReadyService,
  FormDataApi,
  FormService,
  LoggerService,
  SchemaApi,
  SchemaService,
  SupplementalDataService,
  SystemConfigurationService,
} from '../../../domain/services';
import { JsonSchemaForm } from './json-schema-form';

@Component({
  selector: 'test-json-schema-form',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class TestJsonSchemaForm extends JsonSchemaForm {
  override ngOnInit(): void {
    super.ngOnInit();
  }
}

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

describe('JsonSchemaFormTests', () => {
  let component: TestJsonSchemaForm;
  let fixture: ComponentFixture<TestJsonSchemaForm>;
  let systemConfigurationService: Mocked<SystemConfigurationService>;
  let schemaService: Mocked<SchemaService>;
  let supplementalDataService: Mocked<SupplementalDataService>;
  let formService: Mocked<FormService>;
  let controlReadyService: Mocked<ControlReadyService>;
  let bindingEvaluationService: Mocked<BindingEvaluationService>;
  let logger: Mocked<LoggerService>;

  const instanceId = 'instance-1';

  const formDefinition: FormDefinition = {
    jsonSchema: {
      type: JsonSchemaType.Object,
      properties: {
        name: { type: JsonSchemaType.String },
      },
    },
    supplementalDataSchema: {
      type: JsonSchemaType.Object,
      properties: {
        locale: { type: JsonSchemaType.String },
      },
    },
    viewModelSchema: { controls: [{ controlId: 'name', bindings: [] }] },
    uiSchema: {
      elementType: ElementType.Layout,
      layoutSelector: 'column-layout',
      elements: [],
    },
  };

  const systemConfiguration: Partial<SystemConfiguration> = {
    languageCode: 'en',
    logLevel: LogLevel.Warn,
  };

  const formData = { name: 'Ada' };
  const supplementalData = { locale: 'en' };

  const initialize = (): void => {
    fixture.componentRef.setInput('formDefinition', formDefinition);
    fixture.componentRef.setInput('systemConfiguration', systemConfiguration);
    fixture.componentRef.setInput('formData', formData);
    fixture.componentRef.setInput('supplementalData', supplementalData);
    fixture.detectChanges();
  };

  beforeEach(async () => {
    systemConfigurationService = {
      initialize: vi.fn(),
      getInstanceId: vi.fn().mockReturnValue(instanceId),
      getLogLevel: vi.fn(),
      getLanguageCode: vi.fn(),
      getEnableFormDataValidation: vi.fn(),
      getEnableFormDataCleanup: vi.fn(),
      getRenderType: vi.fn(),
    } as unknown as Mocked<SystemConfigurationService>;
    schemaService = {
      initialize: vi.fn(),
      getDataSchema: vi.fn(),
      clear: vi.fn(),
      validateElementOptions: vi.fn(),
    } as unknown as Mocked<SchemaService>;
    supplementalDataService = {
      initialize: vi.fn(),
      getValue: vi.fn(),
    } as unknown as Mocked<SupplementalDataService>;
    formService = {
      initialize: vi.fn(),
      hasControl: vi.fn(),
      getValue: vi.fn(),
      valueChanges: vi.fn(),
      statusChanges: vi.fn(),
      updateValue: vi.fn(),
      clearValue: vi.fn(),
      disable: vi.fn(),
      enable: vi.fn(),
      updateArrayValue: vi.fn(),
      addArrayValue: vi.fn(),
      removeArrayValue: vi.fn(),
      applyExternalErrors: vi.fn(),
      submit: vi.fn(),
    } as unknown as Mocked<FormService>;
    controlReadyService = {
      initialize: vi.fn(),
      markReady: vi.fn(),
      whenAllReady: vi.fn().mockReturnValue(of(undefined)),
    } as unknown as Mocked<ControlReadyService>;
    bindingEvaluationService = {
      register: vi.fn(),
      start: vi.fn(),
    } as unknown as Mocked<BindingEvaluationService>;
    logger = {
      error: vi.fn(),
      warn: vi.fn(),
      debug: vi.fn(),
      trace: vi.fn(),
    } as unknown as Mocked<LoggerService>;

    await TestBed.configureTestingModule({
      imports: [TestJsonSchemaForm],
      schemas: [NO_ERRORS_SCHEMA],
    })
      .overrideComponent(TestJsonSchemaForm, {
        set: {
          template: '',
          providers: [
            { provide: SystemConfigurationService, useValue: systemConfigurationService },
            { provide: SchemaService, useValue: schemaService },
            { provide: SchemaApi, useValue: {} },
            { provide: LoggerService, useValue: logger },
            { provide: ControlReadyService, useValue: controlReadyService },
            { provide: SupplementalDataService, useValue: supplementalDataService },
            { provide: FormService, useValue: formService },
            { provide: FormDataApi, useValue: {} },
            { provide: BindingEvaluationService, useValue: bindingEvaluationService },
          ],
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(TestJsonSchemaForm);
    component = fixture.componentInstance;
  });

  describe('ngOnInit', () => {
    it('should initialize the system configuration for a form render', () => {
      initialize();

      expect(systemConfigurationService.initialize).toHaveBeenCalledWith(
        systemConfiguration,
        RenderType.Form,
      );
    });

    it('should initialize the schemas with the instance id and form definition', () => {
      initialize();

      expect(schemaService.initialize).toHaveBeenCalledWith(instanceId, formDefinition);
    });

    it('should initialize supplemental data with its schema and the supplied data', () => {
      initialize();

      expect(supplementalDataService.initialize).toHaveBeenCalledWith(
        formDefinition.supplementalDataSchema,
        supplementalData,
      );
    });

    it('should initialize the form with the supplied form data', () => {
      initialize();

      expect(formService.initialize).toHaveBeenCalledWith(formData);
    });

    it('should register the view model bindings from the form definition', () => {
      initialize();

      expect(bindingEvaluationService.register).toHaveBeenCalledWith(
        formDefinition.viewModelSchema,
      );
    });

    it('should initialize control ready tracking with the ui schema', () => {
      initialize();

      expect(controlReadyService.initialize).toHaveBeenCalledWith(formDefinition.uiSchema);
    });

    it('should initialize services in dependency order', () => {
      initialize();

      const order = [
        systemConfigurationService.initialize,
        schemaService.initialize,
        supplementalDataService.initialize,
        formService.initialize,
        bindingEvaluationService.register,
        controlReadyService.initialize,
      ].map((mock) => mock.mock.invocationCallOrder[0]!);
      expect(order).toEqual([...order].sort((left, right) => left - right));
    });

    it('should log each initialization step', () => {
      initialize();

      expect(logger.debug).toHaveBeenNthCalledWith(1, 'Configuration validated.');
      expect(logger.debug).toHaveBeenNthCalledWith(2, 'Schemas validated.');
      expect(logger.debug).toHaveBeenNthCalledWith(3, 'Supplemental data parsed.');
      expect(logger.debug).toHaveBeenNthCalledWith(4, 'Form data parsed.');
      expect(logger.debug).toHaveBeenNthCalledWith(5, 'View model bindings registered.');
      expect(logger.debug).toHaveBeenNthCalledWith(6, 'View model bindings started.');
      expect(logger.debug).toHaveBeenNthCalledWith(7, 'Form initialization completed.');
    });

    it('should rethrow when initialization fails', () => {
      schemaService.initialize.mockImplementation(() => {
        throw new Error('boom');
      });

      expect(() => initialize()).toThrow('boom');
      expect(logger.error).not.toHaveBeenCalled();
    });

    it('should throw when the form has already been initialized', () => {
      initialize();

      expectThrownError(() => component.ngOnInit(), JsonSchemaRendererCoreError, {
        message: '[json-schema-renderer] Form has already been initialized.',
      });
    });

    it('should start bindings and emit formReady when all controls are ready', () => {
      const ready$ = new Subject<void>();
      controlReadyService.whenAllReady.mockReturnValue(ready$);
      const formReady = vi.fn();
      component.formReady.subscribe(formReady);
      initialize();

      ready$.next();

      expect(bindingEvaluationService.start).toHaveBeenCalledOnce();
      expect(formReady).toHaveBeenCalledOnce();
    });

    it('should not start bindings or emit formReady before all controls are ready', () => {
      const ready$ = new Subject<void>();
      controlReadyService.whenAllReady.mockReturnValue(ready$);
      const formReady = vi.fn();
      component.formReady.subscribe(formReady);

      initialize();
      fixture.detectChanges();

      expect(bindingEvaluationService.start).not.toHaveBeenCalled();
      expect(formReady).not.toHaveBeenCalled();
    });

    it('should stop listening for readiness once the component is destroyed', () => {
      const ready$ = new Subject<void>();
      controlReadyService.whenAllReady.mockReturnValue(ready$);
      const formReady = vi.fn();
      component.formReady.subscribe(formReady);
      initialize();

      fixture.destroy();
      ready$.next();

      expect(ready$.observed).toBe(false);
      expect(formReady).not.toHaveBeenCalled();
    });

    it('should apply external errors after initialization', () => {
      const payload = {
        errors: [
          {
            controlId: 'name',
            error: {
              type: 'server',
              message: { type: TranslatableType.TranslationKey, translation: 'Nope' },
            },
          },
        ],
      };
      initialize();

      fixture.componentRef.setInput('externalErrors', payload);
      fixture.detectChanges();

      expect(formService.applyExternalErrors).toHaveBeenCalledWith(payload.errors);
    });

    it('should not apply external errors when externalErrors is null', () => {
      initialize();

      fixture.componentRef.setInput('externalErrors', null);
      fixture.detectChanges();

      expect(formService.applyExternalErrors).not.toHaveBeenCalled();
    });
  });

  describe('ngOnDestroy', () => {
    it('should clear the cached schema for the instance id', () => {
      initialize();

      fixture.destroy();

      expect(schemaService.clear).toHaveBeenCalledWith(instanceId);
    });

    it('should throw when the form has not been initialized', () => {
      expectThrownError(() => fixture.destroy(), JsonSchemaRendererCoreError, {
        message: '[json-schema-renderer] Form has not been initialized.',
      });
    });
  });

  describe('submit', () => {
    it('should delegate to FormService', () => {
      const result = { status: 'VALID' as const, data: { name: 'Ada' } };
      formService.submit.mockReturnValue(result);
      initialize();

      expect(component.submit()).toEqual(result);
      expect(formService.submit).toHaveBeenCalledOnce();
    });

    it('should return the INVALID result from FormService', () => {
      const result: FormSubmitResult = {
        status: FormSubmitStatus.Invalid,
        errors: [
          {
            controlId: 'name',
            error: new CustomValidationError('required', {
              type: TranslatableType.TranslationKey,
              translation: 'required',
            }),
          },
        ],
      };
      formService.submit.mockReturnValue(result);
      initialize();

      const submitted = component.submit();

      expect(submitted).toBe(result);
      expect(formService.submit).toHaveBeenCalledOnce();
    });
  });
});
