import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { type Mocked, vi } from 'vitest';
import { LogLevel } from '../../../domain/constants';
import {
  ElementType,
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

describe('JsonSchemaViewTests', () => {
  let component: JsonSchemaView;
  let fixture: ComponentFixture<JsonSchemaView>;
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
      imports: [JsonSchemaView],
      schemas: [NO_ERRORS_SCHEMA],
    })
      .overrideComponent(JsonSchemaView, {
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

    fixture = TestBed.createComponent(JsonSchemaView);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('viewDefinition', viewDefinition);
    fixture.componentRef.setInput('systemConfiguration', systemConfiguration);
    fixture.detectChanges();
  });

  describe('ngOnInit', () => {
    it('should initialize configuration, schemas, and ready tracking for a view render', () => {
      expect(systemConfigurationService.initialize).toHaveBeenCalledWith(
        systemConfiguration,
        RenderType.View,
      );
      expect(schemaService.initialize).toHaveBeenCalledWith(instanceId, viewDefinition);
      expect(supplementalDataService.initialize).toHaveBeenCalledWith(undefined, undefined);
      expect(viewDataService.initialize).toHaveBeenCalledWith(undefined);
      expect(bindingEvaluationService.register).toHaveBeenCalledWith(undefined);
      expect(controlReadyService.initialize).toHaveBeenCalledWith(viewDefinition.uiSchema);
      expect(bindingEvaluationService.start).toHaveBeenCalledOnce();
      expect(schemaService.initialize.mock.invocationCallOrder[0]).toBeLessThan(
        supplementalDataService.initialize.mock.invocationCallOrder[0]!,
      );
      expect(supplementalDataService.initialize.mock.invocationCallOrder[0]).toBeLessThan(
        viewDataService.initialize.mock.invocationCallOrder[0]!,
      );
      expect(viewDataService.initialize.mock.invocationCallOrder[0]).toBeLessThan(
        bindingEvaluationService.register.mock.invocationCallOrder[0]!,
      );
      expect(bindingEvaluationService.register.mock.invocationCallOrder[0]).toBeLessThan(
        controlReadyService.initialize.mock.invocationCallOrder[0]!,
      );
      expect(logger.debug).toHaveBeenNthCalledWith(1, 'Configuration validated.');
      expect(logger.debug).toHaveBeenNthCalledWith(2, 'Schemas validated.');
      expect(logger.debug).toHaveBeenNthCalledWith(3, 'Supplemental data parsed.');
      expect(logger.debug).toHaveBeenNthCalledWith(4, 'View data parsed.');
      expect(logger.debug).toHaveBeenNthCalledWith(5, 'View model bindings registered.');
      expect(logger.debug).toHaveBeenNthCalledWith(6, 'View model bindings started.');
      expect(logger.debug).toHaveBeenNthCalledWith(7, 'View initialization completed.');
      expect(component).toBeTruthy();
    });
  });

  describe('ngOnDestroy', () => {
    it('should clear the cached schema for the instance id', () => {
      fixture.destroy();

      expect(schemaService.clear).toHaveBeenCalledWith(instanceId);
    });
  });
});
