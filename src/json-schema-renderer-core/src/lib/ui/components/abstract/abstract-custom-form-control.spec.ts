import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject, Subscription } from 'rxjs';
import { type Mocked, vi } from 'vitest';
import {
  ElementRegistryKind,
  FormControlEventType,
  FormControlStatuses,
  TranslatableType,
} from '../../../domain/constants';
import {
  ControlElement,
  CustomValidationError,
  ElementType,
  FormControlEvent,
  InvalidPropertyIdError,
  JsonSchema,
  JsonSchemaType,
} from '../../../domain/models';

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
import {
  ControlReadyApi,
  FormDataApi,
  LoggerService,
  SchemaApi,
  SystemConfigurationApi,
} from '../../../domain/services';
import { AbstractCustomFormControl } from './abstract-custom-form-control';

@Component({
  selector: 'test-custom-form-control',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class TestCustomFormControl extends AbstractCustomFormControl {
  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    properties: {
      label: { type: JsonSchemaType.String },
    },
  };

  readonly exposedFormDataApi = this.formDataApi;
  readonly exposedControlErrors = this.controlErrors;
  readonly exposedControlValue = this.controlValue;
  readonly exposedControlSynced = this.controlSynced;
  readonly exposedControlEvents$ = this.controlEvents$;

  enableOverrideStateManagement(): void {
    this.overrideStateManagement = true;
  }
}

describe('AbstractCustomFormControlTests', () => {
  let fixture: ComponentFixture<TestCustomFormControl>;
  let formDataApi: Mocked<FormDataApi>;
  let schemaApi: Mocked<SchemaApi>;
  let controlReadyApi: Mocked<ControlReadyApi>;
  let systemConfigurationApi: Mocked<SystemConfigurationApi>;
  let logger: Mocked<LoggerService>;
  let events$: Subject<FormControlEvent>;

  const emitValueChange = (): FormControlEvent => ({
    type: FormControlEventType.ValueChange,
    value: null,
  });

  const emitTouchedChange = (touched = true): FormControlEvent => ({
    type: FormControlEventType.TouchedChange,
    touched,
  });

  const emitStatusChange = (): FormControlEvent => ({
    type: FormControlEventType.StatusChange,
    status: FormControlStatuses.Invalid,
  });

  const emitFormSubmit = (): FormControlEvent => ({
    type: FormControlEventType.FormSubmit,
  });

  const buildElement = (overrides: Partial<ControlElement> = {}): ControlElement => ({
    elementType: ElementType.Control,
    controlId: 'name',
    controlSelector: 'text-input',
    ...overrides,
  });

  const buildError = (): CustomValidationError =>
    new CustomValidationError('required', {
      type: TranslatableType.TranslationKey,
      translation: 'required',
    });

  beforeEach(async () => {
    events$ = new Subject<FormControlEvent>();
    formDataApi = {
      hasControl: vi.fn().mockReturnValue(true),
      getValue: vi.fn().mockReturnValue(null),
      getErrors: vi.fn().mockReturnValue([]),
      isInvalid: vi.fn().mockReturnValue(false),
      isTouched: vi.fn().mockReturnValue(false),
      isDisabled: vi.fn().mockReturnValue(false),
      events: vi.fn().mockReturnValue(events$),
    } as unknown as Mocked<FormDataApi>;
    schemaApi = {
      validateElementOptions: vi.fn(),
    } as unknown as Mocked<SchemaApi>;
    controlReadyApi = {
      markReady: vi.fn(),
    } as unknown as Mocked<ControlReadyApi>;
    systemConfigurationApi = {
      getLanguageCode: vi.fn().mockReturnValue('en'),
    } as unknown as Mocked<SystemConfigurationApi>;
    logger = {
      debug: vi.fn(),
      error: vi.fn(),
      warn: vi.fn(),
      trace: vi.fn(),
    } as unknown as Mocked<LoggerService>;

    await TestBed.configureTestingModule({
      imports: [TestCustomFormControl],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: FormDataApi, useValue: formDataApi },
        { provide: SchemaApi, useValue: schemaApi },
        { provide: ControlReadyApi, useValue: controlReadyApi },
        { provide: SystemConfigurationApi, useValue: systemConfigurationApi },
        { provide: LoggerService, useValue: logger },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TestCustomFormControl);
  });

  describe('ngAfterViewInit', () => {
    it('should mark the control ready', () => {
      fixture.componentRef.setInput('uiElement', buildElement({ controlId: 'name' }));

      fixture.detectChanges();

      expect(controlReadyApi.markReady).toHaveBeenCalledWith('name');
    });

    it('should expose the form data api', () => {
      fixture.componentRef.setInput('uiElement', buildElement());

      fixture.detectChanges();

      expect(fixture.componentInstance.exposedFormDataApi).toBe(formDataApi);
    });

    it('should validate element options when options are present', () => {
      const options = { label: 'Name' };
      fixture.componentRef.setInput(
        'uiElement',
        buildElement({ controlSelector: 'text-input', options }),
      );

      fixture.detectChanges();

      expect(schemaApi.validateElementOptions).toHaveBeenCalledWith(
        ElementRegistryKind.FormControl,
        'text-input',
        fixture.componentInstance.optionsSchema,
        options,
      );
    });

    test.each([
      { label: 'undefined', options: undefined },
      { label: 'null', options: null },
      { label: 'empty', options: {} },
    ])(
      'should validate element options as an empty object when options are $label',
      ({ options }) => {
        fixture.componentRef.setInput(
          'uiElement',
          buildElement({ options: options as Record<string, unknown> | undefined }),
        );

        fixture.detectChanges();

        expect(schemaApi.validateElementOptions).toHaveBeenCalledWith(
          ElementRegistryKind.FormControl,
          'text-input',
          fixture.componentInstance.optionsSchema,
          {},
        );
      },
    );

    it('should check that the control id exists', () => {
      fixture.componentRef.setInput('uiElement', buildElement({ controlId: 'name' }));

      fixture.detectChanges();

      expect(formDataApi.hasControl).toHaveBeenCalledWith('name');
    });

    it('should throw when the control id is not a form control or form array', () => {
      formDataApi.hasControl.mockReturnValue(false);
      fixture.componentRef.setInput('uiElement', buildElement({ controlId: 'profile' }));

      expectThrownError(() => fixture.detectChanges(), InvalidPropertyIdError, {
        propertyId: 'profile',
        message:
          '[json-schema-renderer] Control id "profile" was not found as a form control or form array.',
      });
    });

    it('should sync control errors from getErrors on initial sync', () => {
      const errors = [buildError()];
      formDataApi.getErrors.mockReturnValue(errors);
      fixture.componentRef.setInput('uiElement', buildElement({ controlId: 'name' }));

      fixture.detectChanges();

      expect(formDataApi.getErrors).toHaveBeenCalledWith('name');
      expect(fixture.componentInstance.exposedControlErrors()).toEqual(errors);
    });

    it('should keep control errors empty on initial sync when getErrors returns none', () => {
      fixture.componentRef.setInput('uiElement', buildElement());

      fixture.detectChanges();

      expect(formDataApi.getErrors).toHaveBeenCalledWith('name');
      expect(fixture.componentInstance.exposedControlErrors()).toEqual([]);
    });

    it('should sync the control value', () => {
      formDataApi.getValue.mockReturnValue('Ada');
      fixture.componentRef.setInput('uiElement', buildElement());

      fixture.detectChanges();

      expect(fixture.componentInstance.exposedControlValue()).toBe('Ada');
    });

    it('should bump controlSynced on initial sync and later events', () => {
      fixture.componentRef.setInput('uiElement', buildElement());

      fixture.detectChanges();
      expect(fixture.componentInstance.exposedControlSynced()).toBe(1);

      events$.next(emitValueChange());

      expect(fixture.componentInstance.exposedControlSynced()).toBe(2);
    });

    test.each([
      { label: 'touched change', event: (): FormControlEvent => emitTouchedChange() },
      { label: 'status change', event: (): FormControlEvent => emitStatusChange() },
      { label: 'form submit', event: (): FormControlEvent => emitFormSubmit() },
      { label: 'value change', event: (): FormControlEvent => emitValueChange() },
    ])('should sync control errors on $label', ({ event }) => {
      const errors = [buildError()];
      formDataApi.getErrors.mockReturnValue(errors);
      fixture.componentRef.setInput('uiElement', buildElement({ controlId: 'name' }));
      fixture.detectChanges();
      formDataApi.getErrors.mockClear();

      events$.next(event());

      expect(formDataApi.getErrors).toHaveBeenCalledWith('name');
      expect(fixture.componentInstance.exposedControlErrors()).toEqual(errors);
    });

    it('should sync the control value on value change', () => {
      formDataApi.getValue.mockReturnValue('Ada');
      fixture.componentRef.setInput('uiElement', buildElement());
      fixture.detectChanges();
      formDataApi.getValue.mockReturnValue('Grace');

      events$.next(emitValueChange());

      expect(fixture.componentInstance.exposedControlValue()).toBe('Grace');
    });

    it('should relay form submit through controlEvents$ synchronously', () => {
      fixture.componentRef.setInput('uiElement', buildElement());
      fixture.detectChanges();
      const event = emitFormSubmit();
      const received: FormControlEvent[] = [];
      const subscription = fixture.componentInstance.exposedControlEvents$.subscribe((next) => {
        received.push(next);
      });

      events$.next(event);

      expect(received).toEqual([event]);
      subscription.unsubscribe();
    });

    test.each([
      {
        label: 'value change',
        event: (): FormControlEvent => emitValueChange(),
      },
      {
        label: 'touched change',
        event: (): FormControlEvent => emitTouchedChange(),
      },
      {
        label: 'status change',
        event: (): FormControlEvent => emitStatusChange(),
      },
      {
        label: 'form submit',
        event: (): FormControlEvent => emitFormSubmit(),
      },
    ])('should debug log after handling a $label event', ({ event }) => {
      fixture.componentRef.setInput('uiElement', buildElement({ controlId: 'name' }));
      fixture.detectChanges();
      logger.debug.mockClear();
      const nextEvent = event();

      events$.next(nextEvent);

      expect(logger.debug).toHaveBeenCalledTimes(1);
      expect(logger.debug).toHaveBeenCalledWith(`Control "name" handled ${nextEvent.type}.`);
    });

    it('should unsubscribe from control events when destroyed', () => {
      fixture.componentRef.setInput('uiElement', buildElement());
      fixture.detectChanges();
      let observed = false;
      const subscription: Subscription = events$.subscribe(() => {
        observed = true;
      });
      subscription.unsubscribe();

      fixture.destroy();
      formDataApi.getErrors.mockReturnValue([buildError()]);
      events$.next(emitTouchedChange());

      expect(observed).toBe(false);
      expect(fixture.componentInstance.exposedControlErrors()).toEqual([]);
    });

    it('should resubscribe to control events when the control id changes', () => {
      const nameEvents$ = new Subject<FormControlEvent>();
      const emailEvents$ = new Subject<FormControlEvent>();
      const errors = [buildError()];
      formDataApi.events.mockImplementation((controlId: string) =>
        controlId === 'name' ? nameEvents$ : emailEvents$,
      );
      formDataApi.getErrors.mockReturnValue([]);
      fixture.componentRef.setInput('uiElement', buildElement({ controlId: 'name' }));
      fixture.detectChanges();

      fixture.componentRef.setInput('uiElement', buildElement({ controlId: 'email' }));
      fixture.detectChanges();

      formDataApi.getErrors.mockReturnValue(errors);
      nameEvents$.next(emitTouchedChange());
      expect(fixture.componentInstance.exposedControlErrors()).toEqual([]);

      emailEvents$.next(emitTouchedChange());
      expect(formDataApi.getErrors).toHaveBeenLastCalledWith('email');
      expect(fixture.componentInstance.exposedControlErrors()).toEqual(errors);
    });

    it('should not subscribe to control events when override state management is enabled', () => {
      fixture.componentInstance.enableOverrideStateManagement();
      fixture.componentRef.setInput('uiElement', buildElement());

      fixture.detectChanges();

      expect(formDataApi.events).not.toHaveBeenCalled();
    });

    it('should not sync the control value when override state management is enabled', () => {
      formDataApi.getValue.mockReturnValue('Ada');
      fixture.componentInstance.enableOverrideStateManagement();
      fixture.componentRef.setInput('uiElement', buildElement());

      fixture.detectChanges();

      expect(formDataApi.getValue).not.toHaveBeenCalled();
      expect(fixture.componentInstance.exposedControlValue()).toBeUndefined();
    });

    it('should not sync control errors when override state management is enabled', () => {
      const errors = [buildError()];
      formDataApi.getErrors.mockReturnValue(errors);
      fixture.componentInstance.enableOverrideStateManagement();
      fixture.componentRef.setInput('uiElement', buildElement({ controlId: 'name' }));

      fixture.detectChanges();

      expect(formDataApi.getErrors).not.toHaveBeenCalled();
      expect(fixture.componentInstance.exposedControlErrors()).toEqual([]);
    });

    it('should not bump controlSynced when override state management is enabled', () => {
      fixture.componentInstance.enableOverrideStateManagement();
      fixture.componentRef.setInput('uiElement', buildElement());

      fixture.detectChanges();

      expect(fixture.componentInstance.exposedControlSynced()).toBe(0);
    });

    it('should ignore control events when override state management is enabled', () => {
      const errors = [buildError()];
      formDataApi.getErrors.mockReturnValue(errors);
      fixture.componentInstance.enableOverrideStateManagement();
      fixture.componentRef.setInput('uiElement', buildElement({ controlId: 'name' }));
      fixture.detectChanges();

      events$.next(emitTouchedChange());

      expect(fixture.componentInstance.exposedControlErrors()).toEqual([]);
      expect(logger.debug).not.toHaveBeenCalled();
    });

    it('should still throw when override state management is enabled and the control id is missing', () => {
      formDataApi.hasControl.mockReturnValue(false);
      fixture.componentInstance.enableOverrideStateManagement();
      fixture.componentRef.setInput('uiElement', buildElement({ controlId: 'profile' }));

      expectThrownError(() => fixture.detectChanges(), InvalidPropertyIdError, {
        propertyId: 'profile',
        message:
          '[json-schema-renderer] Control id "profile" was not found as a form control or form array.',
      });
    });

    it('should revalidate options when the element options change', () => {
      const initialOptions = { label: 'Name' };
      const updatedOptions = { label: 'Full name' };
      fixture.componentRef.setInput(
        'uiElement',
        buildElement({ controlSelector: 'text-input', options: initialOptions }),
      );
      fixture.detectChanges();

      fixture.componentRef.setInput(
        'uiElement',
        buildElement({ controlSelector: 'text-input', options: updatedOptions }),
      );
      fixture.detectChanges();

      expect(schemaApi.validateElementOptions).toHaveBeenCalledTimes(2);
      expect(schemaApi.validateElementOptions).toHaveBeenNthCalledWith(
        1,
        ElementRegistryKind.FormControl,
        'text-input',
        fixture.componentInstance.optionsSchema,
        initialOptions,
      );
      expect(schemaApi.validateElementOptions).toHaveBeenNthCalledWith(
        2,
        ElementRegistryKind.FormControl,
        'text-input',
        fixture.componentInstance.optionsSchema,
        updatedOptions,
      );
    });
  });
});
