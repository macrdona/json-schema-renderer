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
  JsonSchema,
  FormControlEvent,
  JsonSchemaRendererError,
  JsonSchemaType,
} from '../../../domain/models';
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
  readonly exposedIsInvalid = this.isInvalid;
  readonly exposedControlValue = this.controlValue;
  readonly exposedControlSynced = this.controlSynced;

  enableOverrideStateManagement(): void {
    this.overideStateManagement = true;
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

      expect(() => fixture.detectChanges()).toThrow(
        new JsonSchemaRendererError(
          'Control id "profile" was not found as a form control or form array.',
        ),
      );
    });

    it('should keep control errors empty when the control is invalid but untouched', () => {
      const errors = [buildError()];
      formDataApi.isInvalid.mockReturnValue(true);
      formDataApi.isTouched.mockReturnValue(false);
      formDataApi.getErrors.mockReturnValue(errors);
      fixture.componentRef.setInput('uiElement', buildElement({ controlId: 'name' }));

      fixture.detectChanges();

      expect(formDataApi.getErrors).not.toHaveBeenCalled();
      expect(fixture.componentInstance.exposedControlErrors()).toEqual([]);
      expect(fixture.componentInstance.exposedIsInvalid()).toBe(false);
    });

    it('should sync control errors on initial sync when the control is invalid and touched', () => {
      const errors = [buildError()];
      formDataApi.isInvalid.mockReturnValue(true);
      formDataApi.isTouched.mockReturnValue(true);
      formDataApi.getErrors.mockReturnValue(errors);
      fixture.componentRef.setInput('uiElement', buildElement({ controlId: 'name' }));

      fixture.detectChanges();

      expect(formDataApi.getErrors).toHaveBeenCalledWith('name');
      expect(fixture.componentInstance.exposedControlErrors()).toEqual(errors);
      expect(fixture.componentInstance.exposedIsInvalid()).toBe(true);
    });

    it('should keep control errors empty on initial sync when the control is valid', () => {
      fixture.componentRef.setInput('uiElement', buildElement());

      fixture.detectChanges();

      expect(formDataApi.getErrors).not.toHaveBeenCalled();
      expect(fixture.componentInstance.exposedControlErrors()).toEqual([]);
      expect(fixture.componentInstance.exposedIsInvalid()).toBe(false);
    });

    it('should sync the control value', () => {
      formDataApi.getValue.mockReturnValue('Ada');
      fixture.componentRef.setInput('uiElement', buildElement());

      fixture.detectChanges();

      expect(fixture.componentInstance.exposedControlValue()).toBe('Ada');
    });

    it('should bump controlSynced on initial sync and when the value changes', () => {
      fixture.componentRef.setInput('uiElement', buildElement());

      fixture.detectChanges();
      const afterInitialSync = fixture.componentInstance.exposedControlSynced();
      events$.next(emitValueChange());

      expect(afterInitialSync).toBeGreaterThan(0);
      expect(fixture.componentInstance.exposedControlSynced()).toBeGreaterThan(afterInitialSync);
    });

    test.each([
      { label: 'touched change', event: (): FormControlEvent => emitTouchedChange() },
      { label: 'status change', event: (): FormControlEvent => emitStatusChange() },
    ])('should bump controlSynced on $label', ({ event }) => {
      fixture.componentRef.setInput('uiElement', buildElement());

      fixture.detectChanges();
      const afterInitialSync = fixture.componentInstance.exposedControlSynced();
      events$.next(event());

      expect(fixture.componentInstance.exposedControlSynced()).toBeGreaterThan(afterInitialSync);
    });

    it('should sync control errors when an invalid control becomes touched', () => {
      const errors = [buildError()];
      formDataApi.getErrors.mockReturnValue(errors);
      formDataApi.isInvalid.mockReturnValue(true);
      formDataApi.isTouched.mockReturnValue(false);
      fixture.componentRef.setInput('uiElement', buildElement({ controlId: 'name' }));
      fixture.detectChanges();

      formDataApi.isTouched.mockReturnValue(true);
      events$.next(emitTouchedChange());

      expect(formDataApi.getErrors).toHaveBeenCalledWith('name');
      expect(fixture.componentInstance.exposedControlErrors()).toEqual(errors);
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
    ])('should debug log after handling a $label event', ({ event }) => {
      fixture.componentRef.setInput('uiElement', buildElement({ controlId: 'name' }));
      fixture.detectChanges();
      logger.debug.mockClear();
      const nextEvent = event();

      events$.next(nextEvent);

      expect(logger.debug).toHaveBeenCalledTimes(1);
      expect(logger.debug).toHaveBeenCalledWith(`Control "name" handled ${nextEvent.type}.`);
    });

    it('should hide control errors on value change even when the control is already touched', () => {
      const errors = [buildError()];
      formDataApi.getErrors.mockReturnValue(errors);
      formDataApi.isTouched.mockReturnValue(true);
      formDataApi.isInvalid.mockReturnValue(true);
      fixture.componentRef.setInput('uiElement', buildElement({ controlId: 'name' }));
      fixture.detectChanges();

      events$.next(emitValueChange());

      expect(fixture.componentInstance.exposedControlErrors()).toEqual([]);
      expect(fixture.componentInstance.exposedIsInvalid()).toBe(false);
    });

    it('should show control errors again after a touched change when the control is still invalid', () => {
      const errors = [buildError()];
      formDataApi.getErrors.mockReturnValue(errors);
      formDataApi.isTouched.mockReturnValue(true);
      formDataApi.isInvalid.mockReturnValue(true);
      fixture.componentRef.setInput('uiElement', buildElement({ controlId: 'name' }));
      fixture.detectChanges();
      events$.next(emitValueChange());

      events$.next(emitTouchedChange());

      expect(fixture.componentInstance.exposedControlErrors()).toEqual(errors);
    });

    it('should hide control errors when the control becomes untouched', () => {
      const errors = [buildError()];
      formDataApi.getErrors.mockReturnValue(errors);
      formDataApi.isInvalid.mockReturnValue(true);
      formDataApi.isTouched.mockReturnValue(true);
      fixture.componentRef.setInput('uiElement', buildElement());
      fixture.detectChanges();

      formDataApi.isTouched.mockReturnValue(false);
      events$.next(emitTouchedChange(false));

      expect(fixture.componentInstance.exposedControlErrors()).toEqual([]);
    });

    it('should clear control errors when the control is disabled', () => {
      const errors = [buildError()];
      formDataApi.getErrors.mockReturnValue(errors);
      formDataApi.isInvalid.mockReturnValue(true);
      formDataApi.isTouched.mockReturnValue(true);
      fixture.componentRef.setInput('uiElement', buildElement());
      fixture.detectChanges();

      formDataApi.isDisabled.mockReturnValue(true);
      events$.next(emitStatusChange());

      expect(fixture.componentInstance.exposedControlErrors()).toEqual([]);
    });

    it('should update isInvalid based on control errors', () => {
      formDataApi.getErrors.mockReturnValue([buildError()]);
      fixture.componentRef.setInput('uiElement', buildElement());
      fixture.detectChanges();
      const initial = fixture.componentInstance.exposedIsInvalid();

      formDataApi.isInvalid.mockReturnValue(true);
      formDataApi.isTouched.mockReturnValue(true);
      events$.next(emitTouchedChange());
      const afterInvalid = fixture.componentInstance.exposedIsInvalid();
      events$.next(emitValueChange());
      const afterTyping = fixture.componentInstance.exposedIsInvalid();

      expect(initial).toBe(false);
      expect(afterInvalid).toBe(true);
      expect(afterTyping).toBe(false);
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
      formDataApi.isInvalid.mockReturnValue(true);
      formDataApi.isTouched.mockReturnValue(true);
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
      formDataApi.getErrors.mockReturnValue(errors);
      formDataApi.isInvalid.mockReturnValue(true);
      formDataApi.isTouched.mockReturnValue(false);
      fixture.componentRef.setInput('uiElement', buildElement({ controlId: 'name' }));
      fixture.detectChanges();

      fixture.componentRef.setInput('uiElement', buildElement({ controlId: 'email' }));
      fixture.detectChanges();

      formDataApi.isTouched.mockReturnValue(true);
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
      formDataApi.isInvalid.mockReturnValue(true);
      formDataApi.isTouched.mockReturnValue(true);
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
      formDataApi.isInvalid.mockReturnValue(true);
      formDataApi.isTouched.mockReturnValue(true);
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

      expect(() => fixture.detectChanges()).toThrow(
        new JsonSchemaRendererError(
          'Control id "profile" was not found as a form control or form array.',
        ),
      );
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
