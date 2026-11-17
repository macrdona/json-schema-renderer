import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { type Mocked, vi } from 'vitest';
import { TriggerEvent } from '../../constants';
import {
  BindingType,
  ControlAction,
  ControlActionBinding,
  JsonSchemaRendererError,
} from '../../models';
import { FormService } from '../form-service/form-service';
import { LoggerService } from '../logger-service/logger-service';
import { ControlActionService } from './control-action-service';

const buildBinding = (
  action: ControlAction,
  payload?: Record<string, unknown>,
): ControlActionBinding => ({
  type: BindingType.ControlAction,
  action,
  payload,
  rule: { trigger: { event: TriggerEvent.OnInit }, condition: { const: true } },
});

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
      ).toThrow(new JsonSchemaRendererError('Control action setValue requires a payload value.'));
    });

    it('should throw when setValue has a payload without a value', () => {
      const binding = buildBinding(ControlAction.SetValue, {});

      expect(() => service.execute('name', binding, 'corr-1')).toThrow(
        new JsonSchemaRendererError('Control action setValue requires a payload value.'),
      );
      expect(formService.updateValue).not.toHaveBeenCalled();
    });

    test.each([
      { payload: undefined },
      { payload: {} },
      { payload: { controlId: '' } },
      { payload: { controlId: 12 } },
      { payload: { controlId: null } },
    ])('should throw when copyValue has an invalid payload $payload', ({ payload }) => {
      const binding = buildBinding(ControlAction.CopyValue, payload);

      expect(() => service.execute('name', binding, 'corr-1')).toThrow(
        new JsonSchemaRendererError('Control action copyValue requires a payload controlId.'),
      );
      expect(formService.getValue).not.toHaveBeenCalled();
    });

    it('should throw with the action name when the action is unsupported', () => {
      const binding = buildBinding('explode' as ControlAction);

      expect(() => service.execute('name', binding, 'corr-1')).toThrow(
        new JsonSchemaRendererError('Unsupported control action "explode".'),
      );
    });

    it('should update the control with null when setValue payload is null', () => {
      formService.isFormControl.mockReturnValue(true);
      const binding = buildBinding(ControlAction.SetValue, { value: null });

      service.execute('name', binding, 'corr-1');

      expect(formService.updateValue).toHaveBeenCalledWith('name', null);
      expect(logger.warn).not.toHaveBeenCalled();
    });

    test.each([{ value: 0 }, { value: false }, { value: '' }, { value: 42 }, { value: true }])(
      'should update the control with the falsy or primitive value $value',
      ({ value }) => {
        formService.isFormControl.mockReturnValue(true);
        const binding = buildBinding(ControlAction.SetValue, { value });

        service.execute('name', binding, 'corr-1');

        expect(formService.updateValue).toHaveBeenCalledWith('name', value);
      },
    );

    test.each([{ value: { nested: true } }, { value: {} }])(
      'should warn and not update when setValue payload is the object $value',
      ({ value }) => {
        formService.isFormControl.mockReturnValue(true);
        const binding = buildBinding(ControlAction.SetValue, { value });

        service.execute('name', binding, 'corr-obj');

        expect(logger.warn).toHaveBeenCalledWith(
          'Unable to setValue on "name" because it is not a form control.',
          'corr-obj',
        );
        expect(formService.updateValue).not.toHaveBeenCalled();
      },
    );

    test.each([
      { value: [{ a: 1 }] },
      { value: ['a', { a: 1 }] },
      { value: [['nested']] },
      { value: [undefined] },
    ])(
      'should warn and not update when setValue payload is the non-primitive array $value',
      ({ value }) => {
        formService.isFormArrayOfControls.mockReturnValue(true);
        const binding = buildBinding(ControlAction.SetValue, { value });

        service.execute('tags', binding, 'corr-arr');

        expect(logger.warn).toHaveBeenCalledWith(
          'Unable to setValue on "tags" because it is not a form array of form controls.',
          'corr-arr',
        );
        expect(formService.updateValue).not.toHaveBeenCalled();
        expect(formService.clearValue).not.toHaveBeenCalled();
        expect(formService.addArrayValue).not.toHaveBeenCalled();
      },
    );

    it('should clear the array and add nothing when setValue payload is an empty array', () => {
      formService.isFormArrayOfControls.mockReturnValue(true);
      const binding = buildBinding(ControlAction.SetValue, { value: [] });

      service.execute('tags', binding, 'corr-1');

      expect(formService.clearValue).toHaveBeenCalledWith('tags');
      expect(formService.addArrayValue).not.toHaveBeenCalled();
      expect(logger.warn).not.toHaveBeenCalled();
    });

    it('should not call updateValue when setting an array of primitives', () => {
      formService.isFormArrayOfControls.mockReturnValue(true);
      const binding = buildBinding(ControlAction.SetValue, { value: [1, null, true] });

      service.execute('tags', binding, 'corr-1');

      expect(formService.addArrayValue).toHaveBeenNthCalledWith(1, 'tags', 1);
      expect(formService.addArrayValue).toHaveBeenNthCalledWith(2, 'tags', null);
      expect(formService.addArrayValue).toHaveBeenNthCalledWith(3, 'tags', true);
      expect(formService.updateValue).not.toHaveBeenCalled();
    });

    it('should route a copied array through the array value path', () => {
      formService.getValue.mockReturnValue(['a', 'b']);
      formService.isFormArrayOfControls.mockReturnValue(true);
      const binding = buildBinding(ControlAction.CopyValue, { controlId: 'sourceTags' });

      service.execute('targetTags', binding, 'corr-1');

      expect(formService.getValue).toHaveBeenCalledWith('sourceTags');
      expect(formService.clearValue).toHaveBeenCalledWith('targetTags');
      expect(formService.addArrayValue).toHaveBeenNthCalledWith(1, 'targetTags', 'a');
      expect(formService.addArrayValue).toHaveBeenNthCalledWith(2, 'targetTags', 'b');
      expect(formService.updateValue).not.toHaveBeenCalled();
    });

    it('should warn when a copied array targets a control that is not a form array', () => {
      formService.getValue.mockReturnValue(['a']);
      formService.isFormArrayOfControls.mockReturnValue(false);
      const binding = buildBinding(ControlAction.CopyValue, { controlId: 'sourceTags' });

      service.execute('name', binding, 'corr-copy');

      expect(logger.warn).toHaveBeenCalledWith(
        'Unable to setValue on "name" because it is not a form array of form controls.',
        'corr-copy',
      );
      expect(formService.clearValue).not.toHaveBeenCalled();
    });

    it('should warn and not update when a copied value is an object', () => {
      formService.getValue.mockReturnValue({ nested: true });
      formService.isFormControl.mockReturnValue(true);
      const binding = buildBinding(ControlAction.CopyValue, { controlId: 'source' });

      service.execute('target', binding, 'corr-copy');

      expect(logger.warn).toHaveBeenCalledWith(
        'Unable to setValue on "target" because it is not a form control.',
        'corr-copy',
      );
      expect(formService.updateValue).not.toHaveBeenCalled();
    });

    it('should throw when the copied source value is undefined', () => {
      formService.getValue.mockReturnValue(undefined);
      const binding = buildBinding(ControlAction.CopyValue, { controlId: 'source' });

      expect(() => service.execute('target', binding, 'corr-1')).toThrow(
        new JsonSchemaRendererError('Control action setValue requires a payload value.'),
      );
      expect(formService.updateValue).not.toHaveBeenCalled();
    });

    it('should copy a null source value onto the target control', () => {
      formService.getValue.mockReturnValue(null);
      formService.isFormControl.mockReturnValue(true);
      const binding = buildBinding(ControlAction.CopyValue, { controlId: 'source' });

      service.execute('target', binding, 'corr-1');

      expect(formService.updateValue).toHaveBeenCalledWith('target', null);
    });
  });
});
