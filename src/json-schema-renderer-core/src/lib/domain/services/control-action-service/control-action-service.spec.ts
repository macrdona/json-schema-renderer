import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type Mocked, vi } from 'vitest';
import { BindingType, ControlAction, JsonSchemaRendererError } from '../../models';
import { FormService } from '../form-service/form-service';
import { LoggerService } from '../logger-service/logger-service';
import { ControlActionService } from './control-action-service';

describe('ControlActionServiceTests', () => {
  let service: ControlActionService;
  let formService: Mocked<FormService>;
  let logger: Mocked<LoggerService>;

  beforeEach(async () => {
    formService = {
      clearValue: vi.fn(),
      disable: vi.fn(),
      enable: vi.fn(),
      updateValue: vi.fn(),
      addArrayValue: vi.fn(),
      isFormControl: vi.fn(),
      isFormArrayOfControls: vi.fn(),
      getValue: vi.fn(),
    } as unknown as Mocked<FormService>;
    logger = {
      error: vi.fn(),
      warn: vi.fn(),
      debug: vi.fn(),
      trace: vi.fn(),
    } as unknown as Mocked<LoggerService>;

    await TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        ControlActionService,
        { provide: FormService, useValue: formService },
        { provide: LoggerService, useValue: logger },
      ],
    }).compileComponents();

    service = TestBed.inject(ControlActionService);
  });

  describe('execute', () => {
    it('should clear the target control value', () => {
      service.execute(
        'name',
        {
          type: BindingType.ControlAction,
          action: ControlAction.ClearValue,
          rule: { trigger: { event: 'onInit' }, condition: { const: true } },
        },
        'corr-1',
      );

      expect(formService.clearValue).toHaveBeenCalledWith('name');
    });

    it('should disable the target control', () => {
      service.execute(
        'name',
        {
          type: BindingType.ControlAction,
          action: ControlAction.DisableControl,
          rule: { trigger: { event: 'onInit' }, condition: { const: true } },
        },
        'corr-1',
      );

      expect(formService.disable).toHaveBeenCalledWith('name');
    });

    it('should enable the target control', () => {
      service.execute(
        'name',
        {
          type: BindingType.ControlAction,
          action: ControlAction.EnableControl,
          rule: { trigger: { event: 'onInit' }, condition: { const: true } },
        },
        'corr-1',
      );

      expect(formService.enable).toHaveBeenCalledWith('name');
    });

    it('should set a primitive value on a form control', () => {
      formService.isFormControl.mockReturnValue(true);

      service.execute(
        'name',
        {
          type: BindingType.ControlAction,
          action: ControlAction.SetValue,
          payload: { value: 'Ada' },
          rule: { trigger: { event: 'onInit' }, condition: { const: true } },
        },
        'corr-1',
      );

      expect(formService.updateValue).toHaveBeenCalledWith('name', 'Ada');
    });

    it('should warn and abort when setting a primitive on a non form control', () => {
      formService.isFormControl.mockReturnValue(false);

      service.execute(
        'tags',
        {
          type: BindingType.ControlAction,
          action: ControlAction.SetValue,
          payload: { value: 'Ada' },
          rule: { trigger: { event: 'onInit' }, condition: { const: true } },
        },
        'corr-1',
      );

      expect(logger.warn).toHaveBeenCalledWith(
        'Unable to setValue on "tags" because it is not a form control.',
        'corr-1',
      );
      expect(formService.updateValue).not.toHaveBeenCalled();
    });

    it('should replace a form array of controls with primitive values', () => {
      formService.isFormArrayOfControls.mockReturnValue(true);

      service.execute(
        'tags',
        {
          type: BindingType.ControlAction,
          action: ControlAction.SetValue,
          payload: { value: ['a', 'b'] },
          rule: { trigger: { event: 'onInit' }, condition: { const: true } },
        },
        'corr-1',
      );

      expect(formService.clearValue).toHaveBeenCalledWith('tags');
      expect(formService.addArrayValue).toHaveBeenNthCalledWith(1, 'tags', 'a');
      expect(formService.addArrayValue).toHaveBeenNthCalledWith(2, 'tags', 'b');
    });

    it('should warn and abort when setting an array on an unsupported control', () => {
      formService.isFormArrayOfControls.mockReturnValue(false);

      service.execute(
        'name',
        {
          type: BindingType.ControlAction,
          action: ControlAction.SetValue,
          payload: { value: ['a'] },
          rule: { trigger: { event: 'onInit' }, condition: { const: true } },
        },
        'corr-1',
      );

      expect(logger.warn).toHaveBeenCalledWith(
        'Unable to setValue on "name" because it is not a form array of form controls.',
        'corr-1',
      );
      expect(formService.clearValue).not.toHaveBeenCalled();
    });

    it('should copy a source control value onto the target control', () => {
      formService.getValue.mockReturnValue('Grace');
      formService.isFormControl.mockReturnValue(true);

      service.execute(
        'preferredName',
        {
          type: BindingType.ControlAction,
          action: ControlAction.CopyValue,
          payload: { controlId: 'firstName' },
          rule: { trigger: { event: 'onInit' }, condition: { const: true } },
        },
        'corr-1',
      );

      expect(formService.getValue).toHaveBeenCalledWith('firstName');
      expect(formService.updateValue).toHaveBeenCalledWith('preferredName', 'Grace');
    });

    it('should throw when setValue is missing a payload value', () => {
      expect(() =>
        service.execute(
          'name',
          {
            type: BindingType.ControlAction,
            action: ControlAction.SetValue,
            rule: { trigger: { event: 'onInit' }, condition: { const: true } },
          },
          'corr-1',
        ),
      ).toThrow(JsonSchemaRendererError);
    });

    it('should throw when copyValue is missing a payload controlId', () => {
      expect(() =>
        service.execute(
          'name',
          {
            type: BindingType.ControlAction,
            action: ControlAction.CopyValue,
            payload: {},
            rule: { trigger: { event: 'onInit' }, condition: { const: true } },
          },
          'corr-1',
        ),
      ).toThrow(JsonSchemaRendererError);
    });
  });
});
