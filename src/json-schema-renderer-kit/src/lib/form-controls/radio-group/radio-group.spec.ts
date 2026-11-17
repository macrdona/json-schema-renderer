import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup } from '@angular/forms';
import {
  ControlElement,
  ControlReadyApi,
  CustomValidationError,
  ElementType,
  FormControlStatuses,
  FormDataApi,
  SchemaApi,
  SystemConfigurationApi,
  TranslatableType,
} from '@macrdona/json-schema-renderer-core';
import { Subject } from 'rxjs';
import { type Mocked, vi } from 'vitest';
import { RadioGroup } from './radio-group';

describe('RadioGroupTests', () => {
  let fixture: ComponentFixture<RadioGroup>;
  let formDataApi: Mocked<FormDataApi>;
  let schemaApi: Mocked<SchemaApi>;
  let systemConfigurationApi: Mocked<SystemConfigurationApi>;
  let controlReadyApi: Mocked<ControlReadyApi>;
  let statusChanges$: Subject<string>;

  const controlId = 'plan';

  const buildError = (type: string, translation: string): CustomValidationError =>
    new CustomValidationError(type, { type: TranslatableType.TranslationKey, translation });

  const render = (
    config: {
      options?: Record<string, unknown>;
      value?: string | null;
      errors?: CustomValidationError[];
    } = {},
  ): FormControl => {
    const control = new FormControl(config.value ?? null);
    formDataApi.getForm.mockReturnValue(new FormGroup({ [controlId]: control }));
    const element: ControlElement = {
      elementType: ElementType.Control,
      controlId,
      controlSelector: RadioGroup.controlSelector,
      options: config.options,
    };
    fixture = TestBed.createComponent(RadioGroup);
    fixture.componentRef.setInput('uiElement', element);
    fixture.detectChanges();

    if (config.errors) {
      formDataApi.getErrors.mockReturnValue(config.errors);
      control.setErrors({ invalid: true });
      control.markAsTouched();
      fixture.detectChanges();
    }

    return control;
  };

  const query = <T extends Element>(selector: string): T | null =>
    (fixture.nativeElement as HTMLElement).querySelector<T>(selector);

  const queryAll = <T extends Element>(selector: string): T[] =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<T>(selector));

  beforeEach(async () => {
    statusChanges$ = new Subject<string>();
    formDataApi = {
      hasControl: vi.fn().mockReturnValue(true),
      getForm: vi.fn(),
      getErrors: vi.fn().mockReturnValue([]),
      statusChanges: vi.fn().mockReturnValue(statusChanges$),
    } as unknown as Mocked<FormDataApi>;
    schemaApi = {
      validateElementOptions: vi.fn(),
    } as unknown as Mocked<SchemaApi>;
    systemConfigurationApi = {
      getLanguageCode: vi.fn().mockReturnValue('en'),
    } as unknown as Mocked<SystemConfigurationApi>;
    controlReadyApi = {
      markReady: vi.fn(),
    } as unknown as Mocked<ControlReadyApi>;

    await TestBed.configureTestingModule({
      imports: [RadioGroup],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: FormDataApi, useValue: formDataApi },
        { provide: SchemaApi, useValue: schemaApi },
        { provide: ControlReadyApi, useValue: controlReadyApi },
        { provide: SystemConfigurationApi, useValue: systemConfigurationApi },
      ],
    }).compileComponents();
  });

  describe('ngAfterViewInit', () => {
    it('should mark the control ready with the control id', () => {
      render();

      expect(controlReadyApi.markReady).toHaveBeenCalledWith(controlId);
    });
  });

  it('should default the legend to the control id when no label option is provided', () => {
    render();

    expect(query('legend')?.textContent?.trim()).toBe(controlId);
  });

  it('should render the label option as the legend when provided', () => {
    render({ options: { label: 'Plan' } });

    expect(query('legend')?.textContent?.trim()).toBe('Plan');
  });

  it('should render the default choices when no choices option is provided', () => {
    render();

    const labels = queryAll('label').map((label) => label.textContent?.trim());

    expect(labels).toEqual(['Option 1', 'Option 2']);
  });

  it('should render the custom choices when provided', () => {
    render({ options: { choices: ['Free', 'Pro', 'Team'] } });

    const labels = queryAll('label').map((label) => label.textContent?.trim());

    expect(queryAll('input[type="radio"]').length).toBe(3);
    expect(labels).toEqual(['Free', 'Pro', 'Team']);
  });

  it('should fall back to the default choices when choices are not strings', () => {
    render({ options: { choices: [1, 2] } });

    expect(queryAll('input[type="radio"]').length).toBe(2);
  });

  it('should give each radio an indexed id linked to its label', () => {
    render({ options: { choices: ['Free', 'Pro'] } });

    const radios = queryAll<HTMLInputElement>('input[type="radio"]');
    const labels = queryAll<HTMLLabelElement>('label');

    expect(radios.map((radio) => radio.id)).toEqual([`${controlId}-0`, `${controlId}-1`]);
    expect(labels.map((label) => label.getAttribute('for'))).toEqual([
      `${controlId}-0`,
      `${controlId}-1`,
    ]);
  });

  it('should reflect the form control value in the checked radio', () => {
    render({ options: { choices: ['Free', 'Pro'] }, value: 'Pro' });

    const checked = queryAll<HTMLInputElement>('input[type="radio"]').map((radio) => radio.checked);

    expect(checked).toEqual([false, true]);
  });

  it('should write radio selection to the form control', () => {
    const control = render({ options: { choices: ['Free', 'Pro'] } });
    const radio = queryAll<HTMLInputElement>('input[type="radio"]')[1];

    radio.checked = true;
    radio.dispatchEvent(new Event('change'));

    expect(control.value).toBe('Pro');
  });

  it('should render the help text when provided', () => {
    render({ options: { helpText: 'Pick a plan' } });

    expect(query(`#${controlId}-help`)?.textContent?.trim()).toBe('Pick a plan');
  });

  it('should not render the help text when it is empty', () => {
    render({ options: { helpText: '' } });

    expect(query(`#${controlId}-help`)).toBeNull();
  });

  it('should not render errors when the control is valid', () => {
    render();

    expect(query(`#${controlId}-error`)).toBeNull();
    expect(queryAll('.is-invalid').length).toBe(0);
    expect(queryAll('[aria-invalid]').length).toBe(0);
  });

  it('should flag every radio as invalid when the control is invalid', () => {
    render({ errors: [buildError('required', 'Choose a plan.')] });

    const radios = queryAll<HTMLInputElement>('input[type="radio"]');

    expect(radios.every((radio) => radio.classList.contains('is-invalid'))).toBe(true);
    expect(radios.every((radio) => radio.getAttribute('aria-invalid') === 'true')).toBe(true);
  });

  it('should render a single error container after the last choice', () => {
    render({ errors: [buildError('required', 'Choose a plan.')] });

    const errors = queryAll(`#${controlId}-error`);
    const lastChoice = queryAll('.form-check').at(-1);

    expect(errors.length).toBe(1);
    expect(lastChoice?.contains(errors[0])).toBe(true);
    expect(errors[0].classList.contains('invalid-feedback')).toBe(true);
  });

  it('should render every error message', () => {
    render({
      errors: [buildError('required', 'Choose a plan.'), buildError('enum', 'Not allowed.')],
    });

    const messages = queryAll(`#${controlId}-error > div`).map((node) => node.textContent?.trim());

    expect(messages).toEqual(['Choose a plan.', 'Not allowed.']);
  });

  it('should remove the errors when the control becomes valid', () => {
    const control = render({ errors: [buildError('required', 'Choose a plan.')] });

    control.setErrors(null);
    fixture.detectChanges();

    expect(query(`#${controlId}-error`)).toBeNull();
    expect(queryAll('[aria-invalid]').length).toBe(0);
  });

  test.each([
    { helpText: undefined, invalid: false, expected: null },
    { helpText: 'Help', invalid: false, expected: `${controlId}-help` },
    { helpText: undefined, invalid: true, expected: `${controlId}-error` },
    { helpText: 'Help', invalid: true, expected: `${controlId}-help ${controlId}-error` },
  ])(
    'should set aria-describedby on the fieldset to $expected when helpText is $helpText and invalid is $invalid',
    ({ helpText, invalid, expected }) => {
      render({
        options: helpText ? { helpText } : undefined,
        errors: invalid ? [buildError('required', 'Choose a plan.')] : undefined,
      });

      expect(query('fieldset')?.getAttribute('aria-describedby')).toBe(expected);
    },
  );

  it('should validate the element options against the options schema', () => {
    const options = { label: 'Plan' };

    render({ options });

    expect(schemaApi.validateElementOptions).toHaveBeenCalledWith(
      RadioGroup.controlSelector,
      fixture.componentInstance.optionsSchema,
      options,
    );
  });

  it('should render no radios when choices is empty', () => {
    render({ options: { choices: [] } });

    expect(queryAll('input[type="radio"]').length).toBe(0);
    expect(query('legend')).not.toBeNull();
  });

  it('should not render the error container when choices is empty and the control is invalid', () => {
    render({
      options: { choices: [] },
      errors: [buildError('required', 'Choose a plan.')],
    });

    expect(query(`#${controlId}-error`)).toBeNull();
    expect(query('fieldset')?.getAttribute('aria-describedby')).toBe(`${controlId}-error`);
  });
});
