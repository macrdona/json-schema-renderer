import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  FormControl,
  FormSubmittedEvent,
  PristineChangeEvent,
  StatusChangeEvent,
  TouchedChangeEvent,
  ValueChangeEvent,
} from '@angular/forms';
import { firstValueFrom, of, Subject } from 'rxjs';
import { type Mocked, vi } from 'vitest';
import { FormControlEventType, FormControlStatuses, TranslatableType } from '../../constants';
import { CustomValidationError } from '../../models';
import { FormService } from '../form-service/form-service';
import { FormDataApi } from './form-data-api';

describe('FormDataApiTests', () => {
  let service: FormDataApi;
  let formService: Mocked<FormService>;
  let formSubmitted$: Subject<FormSubmittedEvent>;

  beforeEach(async () => {
    formSubmitted$ = new Subject<FormSubmittedEvent>();
    formService = {
      hasControl: vi.fn(),
      isFormControl: vi.fn(),
      isFormArrayOfControls: vi.fn(),
      getValue: vi.fn(),
      getErrors: vi.fn(),
      events: vi.fn(),
      formSubmittedEvents: vi.fn().mockReturnValue(formSubmitted$.asObservable()),
      updateValue: vi.fn(),
      clearValue: vi.fn(),
      disable: vi.fn(),
      enable: vi.fn(),
      markAsDirty: vi.fn(),
      markAsPristine: vi.fn(),
      markAsTouched: vi.fn(),
      markAsUntouched: vi.fn(),
      isInvalid: vi.fn(),
      isTouched: vi.fn(),
      isDirty: vi.fn(),
      isDisabled: vi.fn(),
      getStatus: vi.fn(),
      updateArrayValue: vi.fn(),
      addArrayValue: vi.fn(),
      removeArrayValue: vi.fn(),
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

  describe('events', () => {
    const control = new FormControl('Ada');

    test.each([
      {
        event: new ValueChangeEvent('Grace', control),
        expected: { type: FormControlEventType.ValueChange, value: 'Grace' },
      },
      {
        event: new StatusChangeEvent(FormControlStatuses.Invalid, control),
        expected: { type: FormControlEventType.StatusChange, status: FormControlStatuses.Invalid },
      },
      {
        event: new TouchedChangeEvent(true, control),
        expected: { type: FormControlEventType.TouchedChange, touched: true },
      },
      {
        event: new PristineChangeEvent(false, control),
        expected: { type: FormControlEventType.PristineChange, pristine: false },
      },
    ])(
      'should map $expected.type events without exposing the form control',
      async ({ event, expected }) => {
        formService.events.mockReturnValue(of(event));

        const mapped = await firstValueFrom(service.events('name'));

        expect(formService.events).toHaveBeenCalledWith('name');
        expect(mapped).toEqual(expected);
        expect(mapped).not.toHaveProperty('source');
      },
    );

    it('should map form submission events from the form submitted subject', () => {
      formService.events.mockReturnValue(of());
      const events: unknown[] = [];

      service.events('name').subscribe((entry) => events.push(entry));
      formSubmitted$.next(new FormSubmittedEvent(control));

      expect(formService.formSubmittedEvents).toHaveBeenCalledOnce();
      expect(events).toEqual([{ type: FormControlEventType.FormSubmit }]);
    });

    it('should merge control events with form submission events', () => {
      formService.events.mockReturnValue(of(new ValueChangeEvent('Grace', control)));
      const events: unknown[] = [];

      service.events('name').subscribe((entry) => events.push(entry));
      formSubmitted$.next(new FormSubmittedEvent(control));

      expect(events).toEqual([
        { type: FormControlEventType.ValueChange, value: 'Grace' },
        { type: FormControlEventType.FormSubmit },
      ]);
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

      expect(formService.disable).toHaveBeenCalledWith('name', false);
    });

    it('should pass onlySelf to FormService', () => {
      service.disable('name', true);

      expect(formService.disable).toHaveBeenCalledWith('name', true);
    });
  });

  describe('enable', () => {
    it('should delegate to FormService', () => {
      service.enable('name');

      expect(formService.enable).toHaveBeenCalledWith('name', false);
    });

    it('should pass onlySelf to FormService', () => {
      service.enable('name', true);

      expect(formService.enable).toHaveBeenCalledWith('name', true);
    });
  });

  describe('markAsDirty', () => {
    it('should delegate to FormService', () => {
      service.markAsDirty('name');

      expect(formService.markAsDirty).toHaveBeenCalledWith('name', false);
    });

    it('should pass onlySelf to FormService', () => {
      service.markAsDirty('name', true);

      expect(formService.markAsDirty).toHaveBeenCalledWith('name', true);
    });
  });

  describe('markAsPristine', () => {
    it('should delegate to FormService', () => {
      service.markAsPristine('name');

      expect(formService.markAsPristine).toHaveBeenCalledWith('name', false);
    });

    it('should pass onlySelf to FormService', () => {
      service.markAsPristine('name', true);

      expect(formService.markAsPristine).toHaveBeenCalledWith('name', true);
    });
  });

  describe('markAsTouched', () => {
    it('should delegate to FormService', () => {
      service.markAsTouched('name');

      expect(formService.markAsTouched).toHaveBeenCalledWith('name', false);
    });

    it('should pass onlySelf to FormService', () => {
      service.markAsTouched('name', true);

      expect(formService.markAsTouched).toHaveBeenCalledWith('name', true);
    });
  });

  describe('markAsUntouched', () => {
    it('should delegate to FormService', () => {
      service.markAsUntouched('name');

      expect(formService.markAsUntouched).toHaveBeenCalledWith('name', false);
    });

    it('should pass onlySelf to FormService', () => {
      service.markAsUntouched('name', true);

      expect(formService.markAsUntouched).toHaveBeenCalledWith('name', true);
    });
  });

  describe('isInvalid', () => {
    it('should delegate to FormService', () => {
      formService.isInvalid.mockReturnValue(true);

      expect(service.isInvalid('name')).toBe(true);
      expect(formService.isInvalid).toHaveBeenCalledWith('name');
    });
  });

  describe('isTouched', () => {
    it('should delegate to FormService', () => {
      formService.isTouched.mockReturnValue(true);

      expect(service.isTouched('name')).toBe(true);
      expect(formService.isTouched).toHaveBeenCalledWith('name');
    });
  });

  describe('isDirty', () => {
    it('should delegate to FormService', () => {
      formService.isDirty.mockReturnValue(true);

      expect(service.isDirty('name')).toBe(true);
      expect(formService.isDirty).toHaveBeenCalledWith('name');
    });
  });

  describe('isDisabled', () => {
    it('should delegate to FormService', () => {
      formService.isDisabled.mockReturnValue(true);

      expect(service.isDisabled('name')).toBe(true);
      expect(formService.isDisabled).toHaveBeenCalledWith('name');
    });
  });

  describe('getStatus', () => {
    it('should delegate to FormService', () => {
      formService.getStatus.mockReturnValue(FormControlStatuses.Valid);

      expect(service.getStatus('name')).toBe(FormControlStatuses.Valid);
      expect(formService.getStatus).toHaveBeenCalledWith('name');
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
});
