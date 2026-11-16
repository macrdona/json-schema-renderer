import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { type Mocked, vi } from 'vitest';
import { TriggerEvent } from '../../constants';
import {
  BindingType,
  ControlAction,
  JsonSchemaRendererError,
  RenderType,
  ViewModelSchema,
} from '../../models';
import { ConditionEvaluationService } from '../condition-evaluation-service/condition-evaluation-service';
import { ControlActionService } from '../control-action-service/control-action-service';
import { ElementChangeService } from '../element-change-service/element-change-service';
import { FormService } from '../form-service/form-service';
import { LoggerService } from '../logger-service/logger-service';
import { SystemConfigurationService } from '../system-configuration-service/system-configuration-service';
import { ViewDataService } from '../view-data-service/view-data-service';
import { BindingEvaluationService } from './binding-evaluation-service';

describe('BindingEvaluationServiceTests', () => {
  let service: BindingEvaluationService;
  let conditionEvaluationService: Mocked<ConditionEvaluationService>;
  let elementChangeService: Mocked<ElementChangeService>;
  let controlActionService: Mocked<ControlActionService>;
  let formService: Mocked<FormService>;
  let viewDataService: Mocked<ViewDataService>;
  let systemConfigurationService: Mocked<SystemConfigurationService>;
  let logger: Mocked<LoggerService>;
  let employmentTypeChanges: Subject<unknown>;

  const formSchema: ViewModelSchema = {
    controls: [
      {
        controlId: 'hoursPerWeek',
        bindings: [
          {
            type: BindingType.ElementChange,
            change: 'disabled',
            rule: {
              trigger: { event: TriggerEvent.OnInit },
              condition: { const: true },
            },
          },
          {
            type: BindingType.ElementChange,
            change: 'hidden',
            rule: {
              trigger: {
                event: TriggerEvent.OnChange,
                watchFields: ['employmentType'],
              },
              condition: {
                propertyId: 'employmentType',
                operator: 'ne',
                value: 'partTime',
              },
            },
          },
          {
            type: BindingType.ControlAction,
            action: ControlAction.ClearValue,
            rule: {
              trigger: {
                event: TriggerEvent.Always,
                watchFields: ['employmentType'],
              },
              condition: {
                propertyId: 'employmentType',
                operator: 'ne',
                value: 'partTime',
              },
            },
          },
        ],
      },
    ],
  };

  beforeEach(async () => {
    employmentTypeChanges = new Subject<unknown>();
    conditionEvaluationService = {
      evaluate: vi.fn().mockReturnValue(true),
    } as unknown as Mocked<ConditionEvaluationService>;
    elementChangeService = {
      emit: vi.fn(),
      changes: vi.fn(),
    } as unknown as Mocked<ElementChangeService>;
    controlActionService = {
      execute: vi.fn(),
    } as unknown as Mocked<ControlActionService>;
    formService = {
      hasControl: vi.fn().mockReturnValue(true),
      valueChanges: vi.fn().mockReturnValue(employmentTypeChanges.asObservable()),
    } as unknown as Mocked<FormService>;
    viewDataService = {
      hasProperty: vi.fn().mockReturnValue(true),
    } as unknown as Mocked<ViewDataService>;
    systemConfigurationService = {
      getRenderType: vi.fn().mockReturnValue(RenderType.Form),
    } as unknown as Mocked<SystemConfigurationService>;
    logger = {
      error: vi.fn(),
      warn: vi.fn(),
      debug: vi.fn(),
      trace: vi.fn(),
    } as unknown as Mocked<LoggerService>;

    await TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        BindingEvaluationService,
        { provide: ConditionEvaluationService, useValue: conditionEvaluationService },
        { provide: ElementChangeService, useValue: elementChangeService },
        { provide: ControlActionService, useValue: controlActionService },
        { provide: FormService, useValue: formService },
        { provide: ViewDataService, useValue: viewDataService },
        { provide: SystemConfigurationService, useValue: systemConfigurationService },
        { provide: LoggerService, useValue: logger },
      ],
    }).compileComponents();

    service = TestBed.inject(BindingEvaluationService);
  });

  describe('register', () => {
    it('should warn and omit bindings when the control id is missing', () => {
      formService.hasControl.mockReturnValue(false);

      service.register(formSchema);
      service.start();

      expect(logger.warn).toHaveBeenCalledWith(
        'Control id "hoursPerWeek" was not found. All bindings for this control were omitted.',
      );
      expect(elementChangeService.emit).not.toHaveBeenCalled();
      expect(controlActionService.execute).not.toHaveBeenCalled();
    });

    it('should do nothing when the schema is undefined', () => {
      service.register(undefined);
      service.start();

      expect(formService.hasControl).not.toHaveBeenCalled();
      expect(formService.valueChanges).not.toHaveBeenCalled();
      expect(elementChangeService.emit).not.toHaveBeenCalled();
      expect(controlActionService.execute).not.toHaveBeenCalled();
      expect(logger.warn).not.toHaveBeenCalled();
    });

    it('should throw when registered again', () => {
      service.register(undefined);

      expect(() => service.register(formSchema)).toThrow(
        new JsonSchemaRendererError('View model bindings have already been registered.'),
      );
    });

    it('should warn and skip value change registration when onChange has no watchFields', () => {
      const schema = {
        controls: [
          {
            controlId: 'hoursPerWeek',
            bindings: [
              {
                type: BindingType.ElementChange,
                change: 'hidden',
                rule: {
                  trigger: { event: TriggerEvent.OnChange },
                  condition: { const: true },
                },
              },
            ],
          },
        ],
      } as unknown as ViewModelSchema;

      service.register(schema);
      service.start();

      expect(logger.warn).toHaveBeenCalledWith(
        'Binding for "hoursPerWeek" is missing watchFields and was not registered for value changes.',
      );
      expect(formService.valueChanges).not.toHaveBeenCalled();
      expect(elementChangeService.emit).not.toHaveBeenCalled();
    });

    it('should warn for always without watchFields but still run it on start', () => {
      const schema = {
        controls: [
          {
            controlId: 'hoursPerWeek',
            bindings: [
              {
                type: BindingType.ElementChange,
                change: 'hidden',
                rule: {
                  trigger: { event: TriggerEvent.Always },
                  condition: { const: true },
                },
              },
            ],
          },
        ],
      } as unknown as ViewModelSchema;

      service.register(schema);
      service.start();

      expect(logger.warn).toHaveBeenCalledWith(
        'Binding for "hoursPerWeek" is missing watchFields and was not registered for value changes.',
      );
      expect(formService.valueChanges).not.toHaveBeenCalled();
      expect(elementChangeService.emit).toHaveBeenCalledTimes(1);
    });

    it('should omit all bindings for a missing control in a view', () => {
      systemConfigurationService.getRenderType.mockReturnValue(RenderType.View);
      viewDataService.hasProperty.mockReturnValue(false);

      service.register(formSchema);
      service.start();

      expect(formService.hasControl).not.toHaveBeenCalled();
      expect(logger.warn).toHaveBeenCalledWith(
        'Control id "hoursPerWeek" was not found. All bindings for this control were omitted.',
      );
      expect(elementChangeService.emit).not.toHaveBeenCalled();
    });

    it('should throw when a control action watches itself', () => {
      expect(() =>
        service.register({
          controls: [
            {
              controlId: 'name',
              bindings: [
                {
                  type: BindingType.ControlAction,
                  action: ControlAction.ClearValue,
                  rule: {
                    trigger: {
                      event: TriggerEvent.OnChange,
                      watchFields: ['name'],
                    },
                    condition: { const: true },
                  },
                },
              ],
            },
          ],
        }),
      ).toThrow(
        new JsonSchemaRendererError('Control action binding for "name" cannot watch itself.'),
      );
    });

    it('should throw when a watched property is missing from the form', () => {
      formService.hasControl.mockImplementation((controlId: string) => controlId === 'name');

      expect(() =>
        service.register({
          controls: [
            {
              controlId: 'name',
              bindings: [
                {
                  type: BindingType.ElementChange,
                  change: 'hidden',
                  rule: {
                    trigger: {
                      event: TriggerEvent.OnChange,
                      watchFields: ['missing'],
                    },
                    condition: { const: true },
                  },
                },
              ],
            },
          ],
        }),
      ).toThrow(
        new JsonSchemaRendererError('Watched property "missing" was not found in the form.'),
      );
    });
  });

  describe('start', () => {
    it('should execute initial form bindings in FIFO order and emit null watched fields', () => {
      conditionEvaluationService.evaluate.mockReturnValue(true);

      service.register(formSchema);
      service.start();

      expect(elementChangeService.emit).toHaveBeenCalledWith(
        expect.objectContaining({
          controlId: 'hoursPerWeek',
          change: 'disabled',
          watchedField: null,
          conditionMet: true,
          bindingId: 1,
        }),
      );
      expect(controlActionService.execute).toHaveBeenCalledWith(
        'hoursPerWeek',
        expect.objectContaining({ action: ControlAction.ClearValue }),
        expect.any(String),
      );
      expect(elementChangeService.emit.mock.invocationCallOrder[0]).toBeLessThan(
        controlActionService.execute.mock.invocationCallOrder[0]!,
      );
    });

    it('should not execute a control action when its condition is not met', () => {
      conditionEvaluationService.evaluate.mockReturnValue(false);

      service.register({
        controls: [
          {
            controlId: 'hoursPerWeek',
            bindings: [
              {
                type: BindingType.ControlAction,
                action: ControlAction.ClearValue,
                rule: {
                  trigger: { event: TriggerEvent.OnInit },
                  condition: { const: true },
                },
              },
            ],
          },
        ],
      });
      service.start();

      expect(conditionEvaluationService.evaluate).toHaveBeenCalledTimes(1);
      expect(controlActionService.execute).not.toHaveBeenCalled();
      expect(elementChangeService.emit).not.toHaveBeenCalled();
      expect(logger.debug).not.toHaveBeenCalled();
    });

    it('should not execute a watched control action when its condition is not met', () => {
      conditionEvaluationService.evaluate.mockReturnValue(false);
      service.register({
        controls: [
          {
            controlId: 'hoursPerWeek',
            bindings: [
              {
                type: BindingType.ControlAction,
                action: ControlAction.ClearValue,
                rule: {
                  trigger: {
                    event: TriggerEvent.OnChange,
                    watchFields: ['employmentType'],
                  },
                  condition: { const: true },
                },
              },
            ],
          },
        ],
      });
      service.start();

      employmentTypeChanges.next('fullTime');

      expect(conditionEvaluationService.evaluate).toHaveBeenCalledTimes(1);
      expect(controlActionService.execute).not.toHaveBeenCalled();
    });

    it('should execute a control action when its condition is met', () => {
      conditionEvaluationService.evaluate.mockReturnValue(true);

      service.register({
        controls: [
          {
            controlId: 'hoursPerWeek',
            bindings: [
              {
                type: BindingType.ControlAction,
                action: ControlAction.ClearValue,
                rule: {
                  trigger: { event: TriggerEvent.OnInit },
                  condition: { const: true },
                },
              },
            ],
          },
        ],
      });
      service.start();

      expect(controlActionService.execute).toHaveBeenCalledTimes(1);
    });

    it('should throw when started again', () => {
      service.register({
        controls: [
          {
            controlId: 'hoursPerWeek',
            bindings: [
              {
                type: BindingType.ElementChange,
                change: 'disabled',
                rule: {
                  trigger: { event: TriggerEvent.OnInit },
                  condition: { const: true },
                },
              },
            ],
          },
        ],
      });

      service.start();

      expect(() => service.start()).toThrow(
        new JsonSchemaRendererError('View model bindings have already been started.'),
      );
      expect(elementChangeService.emit).toHaveBeenCalledTimes(1);
    });

    it('should stop reacting to watched fields after the destroy ref is destroyed', () => {
      service.register(formSchema);
      service.start();
      elementChangeService.emit.mockClear();
      controlActionService.execute.mockClear();

      TestBed.resetTestingModule();
      employmentTypeChanges.next('partTime');

      expect(employmentTypeChanges.observed).toBe(false);
      expect(elementChangeService.emit).not.toHaveBeenCalled();
      expect(controlActionService.execute).not.toHaveBeenCalled();
    });

    it('should emit element changes with the condition result when the condition is not met', () => {
      conditionEvaluationService.evaluate.mockReturnValue(false);

      service.register({
        controls: [
          {
            controlId: 'hoursPerWeek',
            bindings: [
              {
                type: BindingType.ElementChange,
                change: 'hidden',
                rule: {
                  trigger: { event: TriggerEvent.OnInit },
                  condition: { const: true },
                },
              },
            ],
          },
        ],
      });
      service.start();

      expect(elementChangeService.emit).toHaveBeenCalledWith(
        expect.objectContaining({
          conditionMet: false,
          watchedField: null,
        }),
      );
    });

    it('should log binding execution errors without interrupting other bindings', () => {
      service.register(formSchema);
      service.start();
      elementChangeService.emit.mockClear();
      controlActionService.execute.mockClear();
      logger.error.mockClear();
      conditionEvaluationService.evaluate
        .mockReset()
        .mockImplementationOnce(() => {
          throw new Error('condition failed');
        })
        .mockReturnValue(true);

      employmentTypeChanges.next('partTime');

      expect(logger.error).toHaveBeenCalledWith(
        'Failed to process binding 2 for control "hoursPerWeek": condition failed',
        expect.any(String),
      );
      expect(controlActionService.execute).toHaveBeenCalledWith(
        'hoursPerWeek',
        expect.objectContaining({ action: ControlAction.ClearValue }),
        expect.any(String),
      );
    });

    it('should evaluate watched bindings when a watched field changes', () => {
      service.register(formSchema);
      service.start();
      elementChangeService.emit.mockClear();
      controlActionService.execute.mockClear();
      conditionEvaluationService.evaluate.mockClear();
      logger.debug.mockClear();

      employmentTypeChanges.next('partTime');

      expect(conditionEvaluationService.evaluate).toHaveBeenCalledWith(
        expect.anything(),
        expect.any(String),
        { employmentType: 'partTime' },
      );
      expect(elementChangeService.emit).toHaveBeenCalledWith(
        expect.objectContaining({
          change: 'hidden',
          watchedField: 'employmentType',
        }),
      );
      expect(controlActionService.execute).toHaveBeenCalledWith(
        'hoursPerWeek',
        expect.objectContaining({ action: ControlAction.ClearValue }),
        expect.any(String),
      );
      expect(logger.debug).toHaveBeenCalledWith(
        'Executing elementChange "hidden" for control "hoursPerWeek" (bindingId=2, watchedField=employmentType).',
        expect.any(String),
      );
      expect(logger.debug).toHaveBeenCalledWith(
        'Executing controlAction "clearValue" for control "hoursPerWeek" (bindingId=3, watchedField=employmentType).',
        expect.any(String),
      );
    });

    it('should evaluate view initial bindings in FIFO order and ignore unsupported bindings', () => {
      systemConfigurationService.getRenderType.mockReturnValue(RenderType.View);
      const emits: string[] = [];
      elementChangeService.emit.mockImplementation((event) => {
        emits.push(event.change);
      });

      service.register({
        controls: [
          {
            controlId: 'hoursPerWeek',
            bindings: [
              {
                type: BindingType.ElementChange,
                change: 'first',
                rule: {
                  trigger: { event: TriggerEvent.OnInit },
                  condition: { const: true },
                },
              },
              {
                type: BindingType.ElementChange,
                change: 'second',
                rule: {
                  trigger: {
                    event: TriggerEvent.Always,
                    watchFields: ['employmentType'],
                  },
                  condition: { const: true },
                },
              },
              {
                type: BindingType.ElementChange,
                change: 'ignored-on-change',
                rule: {
                  trigger: {
                    event: TriggerEvent.OnChange,
                    watchFields: ['employmentType'],
                  },
                  condition: { const: true },
                },
              },
              {
                type: BindingType.ControlAction,
                action: ControlAction.ClearValue,
                rule: {
                  trigger: { event: TriggerEvent.OnInit },
                  condition: { const: true },
                },
              },
            ],
          },
        ],
      });
      service.start();

      expect(emits).toEqual(['first', 'second']);
      expect(controlActionService.execute).not.toHaveBeenCalled();
      expect(formService.valueChanges).not.toHaveBeenCalled();
      expect(logger.debug).toHaveBeenCalledWith(
        'Control action binding for "hoursPerWeek" is not supported in a view and was omitted.',
      );
      expect(logger.debug).toHaveBeenCalledWith(
        'OnChange trigger for "hoursPerWeek" is not supported in a view and was omitted.',
      );
    });
  });
});
