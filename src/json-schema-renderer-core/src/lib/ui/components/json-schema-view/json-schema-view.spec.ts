import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject } from 'rxjs';
import { type Mocked, vi } from 'vitest';
import { LogLevel } from '../../../domain/constants';
import {
  ElementType,
  JsonSchemaRendererCoreError,
  JsonSchemaType,
  RenderType,
  SystemConfiguration,
  ViewDefinition,
} from '../../../domain/models';
import {
  BindingEvaluationService,
  ControlReadyService,
  LoggerService,
  SchemaApi,
  SchemaService,
  SupplementalDataService,
  SystemConfigurationService,
  ViewDataApi,
  ViewDataService,
} from '../../../domain/services';
import { JsonSchemaView } from './json-schema-view';

@Component({
  selector: 'test-json-schema-view',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class TestJsonSchemaView extends JsonSchemaView {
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

describe('JsonSchemaViewTests', () => {
  let component: TestJsonSchemaView;
  let fixture: ComponentFixture<TestJsonSchemaView>;
  let systemConfigurationService: Mocked<SystemConfigurationService>;
  let schemaService: Mocked<SchemaService>;
  let supplementalDataService: Mocked<SupplementalDataService>;
  let viewDataService: Mocked<ViewDataService>;
  let controlReadyService: Mocked<ControlReadyService>;
  let bindingEvaluationService: Mocked<BindingEvaluationService>;
  let logger: Mocked<LoggerService>;

  const instanceId = 'instance-1';

  const viewDefinition: ViewDefinition = {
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
    logLevel: LogLevel.Error,
  };

  const viewData = { name: 'Ada' };
  const supplementalData = { locale: 'en' };

  const initialize = (): void => {
    fixture.componentRef.setInput('viewDefinition', viewDefinition);
    fixture.componentRef.setInput('systemConfiguration', systemConfiguration);
    fixture.componentRef.setInput('viewData', viewData);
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
    viewDataService = {
      initialize: vi.fn(),
      getValue: vi.fn(),
    } as unknown as Mocked<ViewDataService>;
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
      imports: [TestJsonSchemaView],
      schemas: [NO_ERRORS_SCHEMA],
    })
      .overrideComponent(TestJsonSchemaView, {
        set: {
          template: '',
          providers: [
            { provide: SystemConfigurationService, useValue: systemConfigurationService },
            { provide: SchemaService, useValue: schemaService },
            { provide: SchemaApi, useValue: {} },
            { provide: LoggerService, useValue: logger },
            { provide: ControlReadyService, useValue: controlReadyService },
            { provide: SupplementalDataService, useValue: supplementalDataService },
            { provide: ViewDataService, useValue: viewDataService },
            { provide: ViewDataApi, useValue: {} },
            { provide: BindingEvaluationService, useValue: bindingEvaluationService },
          ],
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(TestJsonSchemaView);
    component = fixture.componentInstance;
  });

  describe('ngOnInit', () => {
    it('should initialize the system configuration for a view render', () => {
      initialize();

      expect(systemConfigurationService.initialize).toHaveBeenCalledWith(
        systemConfiguration,
        RenderType.View,
      );
    });

    it('should initialize the schemas with the instance id and view definition', () => {
      initialize();

      expect(schemaService.initialize).toHaveBeenCalledWith(instanceId, viewDefinition);
    });

    it('should initialize supplemental data with its schema and the supplied data', () => {
      initialize();

      expect(supplementalDataService.initialize).toHaveBeenCalledWith(
        viewDefinition.supplementalDataSchema,
        supplementalData,
      );
    });

    it('should initialize the view data service with the supplied view data', () => {
      initialize();

      expect(viewDataService.initialize).toHaveBeenCalledWith(viewData);
    });

    it('should register the view model bindings from the view definition', () => {
      initialize();

      expect(bindingEvaluationService.register).toHaveBeenCalledWith(
        viewDefinition.viewModelSchema,
      );
    });

    it('should initialize control ready tracking with the ui schema', () => {
      initialize();

      expect(controlReadyService.initialize).toHaveBeenCalledWith(viewDefinition.uiSchema);
    });

    it('should initialize services in dependency order', () => {
      initialize();

      const order = [
        systemConfigurationService.initialize,
        schemaService.initialize,
        supplementalDataService.initialize,
        viewDataService.initialize,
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
      expect(logger.debug).toHaveBeenNthCalledWith(4, 'View data parsed.');
      expect(logger.debug).toHaveBeenNthCalledWith(5, 'View model bindings registered.');
      expect(logger.debug).toHaveBeenNthCalledWith(6, 'View model bindings started.');
      expect(logger.debug).toHaveBeenNthCalledWith(7, 'View initialization completed.');
    });

    it('should rethrow when initialization fails', () => {
      schemaService.initialize.mockImplementation(() => {
        throw new Error('boom');
      });

      expect(() => initialize()).toThrow('boom');
      expect(logger.error).not.toHaveBeenCalled();
    });

    it('should throw when the view has already been initialized', () => {
      initialize();

      expectThrownError(() => component.ngOnInit(), JsonSchemaRendererCoreError, {
        message: '[json-schema-renderer] View has already been initialized.',
      });
    });

    it('should start bindings and emit viewReady when all controls are ready', () => {
      const ready$ = new Subject<void>();
      controlReadyService.whenAllReady.mockReturnValue(ready$);
      const viewReady = vi.fn();
      component.viewReady.subscribe(viewReady);
      initialize();

      ready$.next();

      expect(bindingEvaluationService.start).toHaveBeenCalledOnce();
      expect(viewReady).toHaveBeenCalledOnce();
    });

    it('should not start bindings or emit viewReady before all controls are ready', () => {
      const ready$ = new Subject<void>();
      controlReadyService.whenAllReady.mockReturnValue(ready$);
      const viewReady = vi.fn();
      component.viewReady.subscribe(viewReady);

      initialize();
      fixture.detectChanges();

      expect(bindingEvaluationService.start).not.toHaveBeenCalled();
      expect(viewReady).not.toHaveBeenCalled();
    });

    it('should stop listening for readiness once the component is destroyed', () => {
      const ready$ = new Subject<void>();
      controlReadyService.whenAllReady.mockReturnValue(ready$);
      const viewReady = vi.fn();
      component.viewReady.subscribe(viewReady);
      initialize();

      fixture.destroy();
      ready$.next();

      expect(ready$.observed).toBe(false);
      expect(viewReady).not.toHaveBeenCalled();
    });
  });

  describe('ngOnDestroy', () => {
    it('should clear the cached schema for the instance id', () => {
      initialize();

      fixture.destroy();

      expect(schemaService.clear).toHaveBeenCalledWith(instanceId);
    });

    it('should throw when the view has not been initialized', () => {
      expectThrownError(() => fixture.destroy(), JsonSchemaRendererCoreError, {
        message: '[json-schema-renderer] View has not been initialized.',
      });
    });
  });
});
