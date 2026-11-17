import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup } from '@angular/forms';
import { of } from 'rxjs';
import { type Mocked, vi } from 'vitest';
import { TranslatableType } from '../../constants';
import { CustomValidationError } from '../../models';
import { FormService } from '../form-service/form-service';
import { FormDataApi } from './form-data-api';

describe('FormDataApiTests', () => {
  let service: FormDataApi;
  let formService: Mocked<FormService>;

  const form = new FormGroup({ name: new FormControl('Ada') });

  beforeEach(async () => {
    formService = {
      hasControl: vi.fn(),
      isFormControl: vi.fn(),
      isFormArrayOfControls: vi.fn(),
      getValue: vi.fn(),
      getError: vi.fn(),
      getErrors: vi.fn(),
      valueChanges: vi.fn(),
      statusChanges: vi.fn(),
      updateValue: vi.fn(),
      clearValue: vi.fn(),
      disable: vi.fn(),
      enable: vi.fn(),
      updateArrayValue: vi.fn(),
      addArrayValue: vi.fn(),
      removeArrayValue: vi.fn(),
      getForm: vi.fn(),
      applyExternalErrors: vi.fn(),
    } as unknown as Mocked<FormService>;

    await TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
      providers: [FormDataApi, { provide: FormService, useValue: formService }],
    }).compileComponents();

    service = TestBed.inject(FormDataApi);
  });

  describe('hasControl', () => {
    it('should delegate to FormService', () => {
      formService.hasControl.mockReturnValue(true);

      expect(service.hasControl('name')).toBe(true);
      expect(formService.hasControl).toHaveBeenCalledWith('name');
    });
  });

  describe('isFormControl', () => {
    it('should delegate to FormService', () => {
      formService.isFormControl.mockReturnValue(true);

      expect(service.isFormControl('name')).toBe(true);
      expect(formService.isFormControl).toHaveBeenCalledWith('name');
    });
  });

  describe('isFormArrayOfControls', () => {
    it('should delegate to FormService', () => {
      formService.isFormArrayOfControls.mockReturnValue(true);

      expect(service.isFormArrayOfControls('tags')).toBe(true);
      expect(formService.isFormArrayOfControls).toHaveBeenCalledWith('tags');
    });
  });

  describe('getValue', () => {
    it('should delegate to FormService', () => {
      formService.getValue.mockReturnValue('Ada');

      expect(service.getValue('name')).toBe('Ada');
      expect(formService.getValue).toHaveBeenCalledWith('name');
    });
  });

  describe('getError', () => {
    it('should delegate to FormService', () => {
      formService.getError.mockReturnValue({ required: true });

      expect(service.getError('name')).toEqual({ required: true });
      expect(formService.getError).toHaveBeenCalledWith('name');
    });
  });

  describe('getErrors', () => {
    it('should delegate to FormService', () => {
      const errors = [
        new CustomValidationError('required', {
          type: TranslatableType.TranslationKey,
          translation: 'Required.',
        }),
      ];
      formService.getErrors.mockReturnValue(errors);

      expect(service.getErrors('name')).toEqual(errors);
      expect(formService.getErrors).toHaveBeenCalledWith('name');
    });
  });

  describe('valueChanges', () => {
    it('should delegate to FormService', () => {
      const changes = of('Ada');
      formService.valueChanges.mockReturnValue(changes);

      expect(service.valueChanges('name')).toBe(changes);
      expect(formService.valueChanges).toHaveBeenCalledWith('name');
    });
  });

  describe('statusChanges', () => {
    it('should delegate to FormService', () => {
      const changes = of('VALID' as const);
      formService.statusChanges.mockReturnValue(changes);

      expect(service.statusChanges('name')).toBe(changes);
      expect(formService.statusChanges).toHaveBeenCalledWith('name');
    });
  });

  describe('updateValue', () => {
    it('should delegate to FormService', () => {
      service.updateValue('name', 'Grace');

      expect(formService.updateValue).toHaveBeenCalledWith('name', 'Grace');
    });
  });

  describe('clearValue', () => {
    it('should delegate to FormService', () => {
      service.clearValue('name');

      expect(formService.clearValue).toHaveBeenCalledWith('name');
    });
  });

  describe('disable', () => {
    it('should delegate to FormService', () => {
      service.disable('name');

      expect(formService.disable).toHaveBeenCalledWith('name');
    });
  });

  describe('enable', () => {
    it('should delegate to FormService', () => {
      service.enable('name');

      expect(formService.enable).toHaveBeenCalledWith('name');
    });
  });

  describe('updateArrayValue', () => {
    it('should delegate to FormService', () => {
      service.updateArrayValue('tags', 1, 'b');

      expect(formService.updateArrayValue).toHaveBeenCalledWith('tags', 1, 'b');
    });
  });

  describe('addArrayValue', () => {
    it('should delegate to FormService', () => {
      service.addArrayValue('tags', 'c');

      expect(formService.addArrayValue).toHaveBeenCalledWith('tags', 'c');
    });
  });

  describe('removeArrayValue', () => {
    it('should delegate to FormService', () => {
      service.removeArrayValue('tags', 0);

      expect(formService.removeArrayValue).toHaveBeenCalledWith('tags', 0);
    });
  });

  describe('getForm', () => {
    it('should delegate to FormService', () => {
      formService.getForm.mockReturnValue(form);

      expect(service.getForm()).toBe(form);
      expect(formService.getForm).toHaveBeenCalledOnce();
    });
  });

  describe('applyExternalErrors', () => {
    it('should delegate to FormService', () => {
      const errors = [
        {
          controlId: 'name',
          error: {
            type: 'server',
            message: { type: TranslatableType.TranslationKey, translation: 'Nope' },
          },
        },
      ];

      service.applyExternalErrors(errors);

      expect(formService.applyExternalErrors).toHaveBeenCalledWith(errors);
    });
  });
});
