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
  ControlReadyService,
  LoggerService,
  SchemaApi,
  SchemaService,
  SystemConfigurationService,
} from '../../../domain/services';
import { JsonSchemaView } from './json-schema-view';

describe('JsonSchemaViewTests', () => {
  let component: JsonSchemaView;
  let fixture: ComponentFixture<JsonSchemaView>;
  let systemConfigurationService: Mocked<SystemConfigurationService>;
  let schemaService: Mocked<SchemaService>;
  let controlReadyService: Mocked<ControlReadyService>;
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
    controlReadyService = {
      initialize: vi.fn(),
      markReady: vi.fn(),
      whenAllReady: vi.fn().mockReturnValue(of(undefined)),
    } as unknown as Mocked<ControlReadyService>;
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
      expect(controlReadyService.initialize).toHaveBeenCalledWith(viewDefinition.uiSchema);
      expect(logger.debug).toHaveBeenNthCalledWith(1, 'Configuration validated.');
      expect(logger.debug).toHaveBeenNthCalledWith(2, 'Schemas validated.');
      expect(logger.debug).toHaveBeenNthCalledWith(3, 'View initialization completed.');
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
