import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { Subject } from 'rxjs';
import { type Mocked, vi } from 'vitest';
import { FormControlStatuses, TranslatableType } from '../../../domain/constants';
import {
  ControlElement,
  CustomValidationError,
  ElementType,
  JsonSchema,
  JsonSchemaRendererError,
  JsonSchemaType,
} from '../../../domain/models';
import { ControlReadyApi, FormDataApi, SchemaApi } from '../../../domain/services';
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

  readonly exposedControlErrors = this.controlErrors;
  readonly exposedIsInvalid = this.isInvalid;
}

describe('AbstractCustomFormControlTests', () => {
  let fixture: ComponentFixture<TestCustomFormControl>;
  let formDataApi: Mocked<FormDataApi>;
  let schemaApi: Mocked<SchemaApi>;
  let controlReadyApi: Mocked<ControlReadyApi>;
  let statusChanges$: Subject<string>;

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

  const buildInvalidControl = (): FormControl => {
    const control = new FormControl(null);
    control.setErrors({ required: true });
    return control;
  };

  beforeEach(async () => {
    statusChanges$ = new Subject<string>();
    formDataApi = {
      hasControl: vi.fn().mockReturnValue(true),
      getForm: vi.fn().mockReturnValue({
        get: vi.fn().mockReturnValue(new FormControl(null)),
      }),
      getErrors: vi.fn().mockReturnValue([]),
      statusChanges: vi.fn().mockReturnValue(statusChanges$),
    } as unknown as Mocked<FormDataApi>;
    schemaApi = {
      validateElementOptions: vi.fn(),
    } as unknown as Mocked<SchemaApi>;
    controlReadyApi = {
      markReady: vi.fn(),
    } as unknown as Mocked<ControlReadyApi>;

    await TestBed.configureTestingModule({
      imports: [TestCustomFormControl],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: FormDataApi, useValue: formDataApi },
        { provide: SchemaApi, useValue: schemaApi },
        { provide: ControlReadyApi, useValue: controlReadyApi },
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

      expect(fixture.componentInstance.formDataApi).toBe(formDataApi);
    });

    it('should validate element options when options are present', () => {
      const options = { label: 'Name' };
      fixture.componentRef.setInput(
        'uiElement',
        buildElement({ controlSelector: 'text-input', options }),
      );

      fixture.detectChanges();

      expect(schemaApi.validateElementOptions).toHaveBeenCalledWith(
        'text-input',
        fixture.componentInstance.optionsSchema,
        options,
      );
    });

    test.each([
      { label: 'undefined', options: undefined },
      { label: 'null', options: null },
      { label: 'empty', options: {} },
    ])('should skip options validation when options are $label', ({ options }) => {
      fixture.componentRef.setInput(
        'uiElement',
        buildElement({ options: options as Record<string, unknown> | undefined }),
      );

      fixture.detectChanges();

      expect(schemaApi.validateElementOptions).not.toHaveBeenCalled();
    });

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

    it('should not subscribe to status changes when the control id is missing', () => {
      formDataApi.hasControl.mockReturnValue(false);
      fixture.componentRef.setInput('uiElement', buildElement({ controlId: 'profile' }));

      expect(() => fixture.detectChanges()).toThrow();

      expect(formDataApi.statusChanges).not.toHaveBeenCalled();
    });

    it('should sync control errors on initial sync when the control is INVALID', () => {
      const errors = [buildError()];
      formDataApi.getForm.mockReturnValue({
        get: vi.fn().mockReturnValue(buildInvalidControl()),
      } as never);
      formDataApi.getErrors.mockReturnValue(errors);
      fixture.componentRef.setInput('uiElement', buildElement({ controlId: 'name' }));

      fixture.detectChanges();

      expect(formDataApi.getErrors).toHaveBeenCalledWith('name');
      expect(fixture.componentInstance.exposedControlErrors()).toEqual(errors);
      expect(fixture.componentInstance.exposedIsInvalid()).toBe(true);
    });

    it('should keep control errors empty on initial sync when the control is VALID', () => {
      fixture.componentRef.setInput('uiElement', buildElement());

      fixture.detectChanges();

      expect(formDataApi.getErrors).not.toHaveBeenCalled();
      expect(fixture.componentInstance.exposedControlErrors()).toEqual([]);
      expect(fixture.componentInstance.exposedIsInvalid()).toBe(false);
    });

    it('should skip initial sync when getForm().get returns null', () => {
      formDataApi.getForm.mockReturnValue({
        get: vi.fn().mockReturnValue(null),
      } as never);
      fixture.componentRef.setInput('uiElement', buildElement());

      fixture.detectChanges();

      expect(formDataApi.getErrors).not.toHaveBeenCalled();
      expect(formDataApi.statusChanges).toHaveBeenCalledWith('name');
      expect(fixture.componentInstance.exposedControlErrors()).toEqual([]);
    });

    it('should sync control errors when status changes to INVALID', () => {
      const errors = [buildError()];
      formDataApi.getErrors.mockReturnValue(errors);
      fixture.componentRef.setInput('uiElement', buildElement({ controlId: 'name' }));
      fixture.detectChanges();

      statusChanges$.next(FormControlStatuses.Invalid);

      expect(formDataApi.getErrors).toHaveBeenCalledWith('name');
      expect(fixture.componentInstance.exposedControlErrors()).toEqual(errors);
    });

    it('should clear control errors when status changes to VALID', () => {
      formDataApi.getErrors.mockReturnValue([buildError()]);
      fixture.componentRef.setInput('uiElement', buildElement());
      fixture.detectChanges();
      statusChanges$.next(FormControlStatuses.Invalid);

      statusChanges$.next(FormControlStatuses.Valid);

      expect(fixture.componentInstance.exposedControlErrors()).toEqual([]);
    });

    test.each([{ status: FormControlStatuses.Pending }, { status: FormControlStatuses.Disabled }])(
      'should clear control errors when status changes to $status',
      ({ status }) => {
        formDataApi.getErrors.mockReturnValue([buildError()]);
        fixture.componentRef.setInput('uiElement', buildElement());
        fixture.detectChanges();
        statusChanges$.next(FormControlStatuses.Invalid);

        statusChanges$.next(status);

        expect(fixture.componentInstance.exposedControlErrors()).toEqual([]);
      },
    );

    it('should update isInvalid based on control errors', () => {
      formDataApi.getErrors.mockReturnValue([buildError()]);
      fixture.componentRef.setInput('uiElement', buildElement());
      fixture.detectChanges();
      const initial = fixture.componentInstance.exposedIsInvalid();

      statusChanges$.next(FormControlStatuses.Invalid);
      const afterInvalid = fixture.componentInstance.exposedIsInvalid();
      statusChanges$.next(FormControlStatuses.Valid);
      const afterValid = fixture.componentInstance.exposedIsInvalid();

      expect(initial).toBe(false);
      expect(afterInvalid).toBe(true);
      expect(afterValid).toBe(false);
    });

    it('should unsubscribe from status changes when destroyed', () => {
      formDataApi.getErrors.mockReturnValue([buildError()]);
      fixture.componentRef.setInput('uiElement', buildElement());
      fixture.detectChanges();

      fixture.destroy();

      expect(statusChanges$.observed).toBe(false);
    });

    it('should resubscribe to status changes when the control id changes', () => {
      const nameStatus$ = new Subject<string>();
      const emailStatus$ = new Subject<string>();
      const errors = [buildError()];
      formDataApi.statusChanges.mockImplementation(
        (controlId: string) => (controlId === 'name' ? nameStatus$ : emailStatus$) as never,
      );
      formDataApi.getErrors.mockReturnValue(errors);
      fixture.componentRef.setInput('uiElement', buildElement({ controlId: 'name' }));
      fixture.detectChanges();

      fixture.componentRef.setInput('uiElement', buildElement({ controlId: 'email' }));
      fixture.detectChanges();

      expect(nameStatus$.observed).toBe(false);
      expect(emailStatus$.observed).toBe(true);
      expect(formDataApi.statusChanges).toHaveBeenLastCalledWith('email');

      nameStatus$.next(FormControlStatuses.Invalid);
      expect(fixture.componentInstance.exposedControlErrors()).toEqual([]);

      emailStatus$.next(FormControlStatuses.Invalid);
      expect(formDataApi.getErrors).toHaveBeenLastCalledWith('email');
      expect(fixture.componentInstance.exposedControlErrors()).toEqual(errors);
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
        'text-input',
        fixture.componentInstance.optionsSchema,
        initialOptions,
      );
      expect(schemaApi.validateElementOptions).toHaveBeenNthCalledWith(
        2,
        'text-input',
        fixture.componentInstance.optionsSchema,
        updatedOptions,
      );
    });
  });
});
