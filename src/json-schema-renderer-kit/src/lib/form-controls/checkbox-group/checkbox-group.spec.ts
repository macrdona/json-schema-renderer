import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormArray, FormControl, FormGroup } from '@angular/forms';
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
import { CheckboxGroup } from './checkbox-group';

describe('CheckboxGroupTests', () => {
  let fixture: ComponentFixture<CheckboxGroup>;
  let formDataApi: Mocked<FormDataApi>;
  let schemaApi: Mocked<SchemaApi>;
  let systemConfigurationApi: Mocked<SystemConfigurationApi>;
  let controlReadyApi: Mocked<ControlReadyApi>;
  let statusChanges$: Subject<string>;

  const controlId = 'topics';

  const buildError = (type: string, translation: string): CustomValidationError =>
    new CustomValidationError(type, { type: TranslatableType.TranslationKey, translation });

  const render = (
    config: {
      options?: Record<string, unknown>;
      values?: unknown[];
      errors?: CustomValidationError[];
    } = {},
  ): FormArray => {
    const array = new FormArray((config.values ?? []).map((value) => new FormControl(value)));
    formDataApi.getForm.mockReturnValue(new FormGroup({ [controlId]: array }));
    formDataApi.addArrayValue.mockImplementation((_id, value) => {
      array.push(new FormControl(value));
    });
    formDataApi.removeArrayValue.mockImplementation((_id, index) => {
      array.removeAt(index);
    });
    const element: ControlElement = {
      elementType: ElementType.Control,
      controlId,
      controlSelector: CheckboxGroup.controlSelector,
      options: config.options,
    };
    fixture = TestBed.createComponent(CheckboxGroup);
    fixture.componentRef.setInput('uiElement', element);
    fixture.detectChanges();

    if (config.errors) {
      formDataApi.getErrors.mockReturnValue(config.errors);
      array.setErrors({ invalid: true });
      array.markAsTouched();
      fixture.detectChanges();
    }

    return array;
  };

  const query = <T extends Element>(selector: string): T | null =>
    (fixture.nativeElement as HTMLElement).querySelector<T>(selector);

  const queryAll = <T extends Element>(selector: string): T[] =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<T>(selector));

  const checkboxes = (): HTMLInputElement[] => queryAll<HTMLInputElement>('input[type="checkbox"]');

  const toggle = (index: number, checked: boolean): void => {
    const checkbox = checkboxes()[index];
    checkbox.checked = checked;
    checkbox.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  };

  beforeEach(async () => {
    statusChanges$ = new Subject<string>();
    formDataApi = {
      hasControl: vi.fn().mockReturnValue(true),
      getForm: vi.fn(),
      getErrors: vi.fn().mockReturnValue([]),
      statusChanges: vi.fn().mockReturnValue(statusChanges$),
      addArrayValue: vi.fn(),
      removeArrayValue: vi.fn(),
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
      imports: [CheckboxGroup],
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
    render({ options: { label: 'Topics' } });

    expect(query('legend')?.textContent?.trim()).toBe('Topics');
  });

  it('should render the default choices when no choices option is provided', () => {
    render();

    const labels = queryAll('label').map((label) => label.textContent?.trim());

    expect(labels).toEqual(['Option 1', 'Option 2']);
  });

  it('should render the custom choices when provided', () => {
    render({ options: { choices: ['News', 'Sports', 'Music'] } });

    expect(checkboxes().map((checkbox) => checkbox.value)).toEqual(['News', 'Sports', 'Music']);
  });

  it('should fall back to the default choices when choices are not strings', () => {
    render({ options: { choices: [1, 2] } });

    expect(checkboxes().length).toBe(2);
  });

  it('should give each checkbox an indexed id, the group name and a linked label', () => {
    render({ options: { choices: ['News', 'Sports'] } });

    const labels = queryAll<HTMLLabelElement>('label');

    expect(checkboxes().map((checkbox) => checkbox.id)).toEqual([
      `${controlId}-0`,
      `${controlId}-1`,
    ]);
    expect(checkboxes().every((checkbox) => checkbox.name === controlId)).toBe(true);
    expect(labels.map((label) => label.getAttribute('for'))).toEqual([
      `${controlId}-0`,
      `${controlId}-1`,
    ]);
  });

  it('should render the help text when provided', () => {
    render({ options: { helpText: 'Pick any' } });

    expect(query(`#${controlId}-help`)?.textContent?.trim()).toBe('Pick any');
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

  it('should flag every checkbox as invalid when the control is invalid', () => {
    render({ errors: [buildError('minItems', 'Select at least one.')] });

    expect(checkboxes().every((checkbox) => checkbox.classList.contains('is-invalid'))).toBe(true);
    expect(checkboxes().every((checkbox) => checkbox.getAttribute('aria-invalid') === 'true')).toBe(
      true,
    );
  });

  it('should render a single error container after the last choice', () => {
    render({ errors: [buildError('minItems', 'Select at least one.')] });

    const errors = queryAll(`#${controlId}-error`);
    const lastChoice = queryAll('.form-check').at(-1);

    expect(errors.length).toBe(1);
    expect(lastChoice?.contains(errors[0])).toBe(true);
    expect(errors[0].classList.contains('invalid-feedback')).toBe(true);
  });

  it('should render every error message', () => {
    render({
      errors: [
        buildError('minItems', 'Select at least one.'),
        buildError('uniqueItems', 'Items must be unique.'),
      ],
    });

    const messages = queryAll(`#${controlId}-error > div`).map((node) => node.textContent?.trim());

    expect(messages).toEqual(['Select at least one.', 'Items must be unique.']);
  });

  it('should remove the errors when the control becomes valid', () => {
    const array = render({ errors: [buildError('minItems', 'Select at least one.')] });

    array.setErrors(null);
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
        errors: invalid ? [buildError('minItems', 'Select at least one.')] : undefined,
      });

      expect(query('fieldset')?.getAttribute('aria-describedby')).toBe(expected);
    },
  );

  it('should validate the element options against the options schema', () => {
    const options = { label: 'Topics' };

    render({ options });

    expect(schemaApi.validateElementOptions).toHaveBeenCalledWith(
      CheckboxGroup.controlSelector,
      fixture.componentInstance.optionsSchema,
      options,
    );
  });

  it('should render no checkboxes when choices is empty', () => {
    render({ options: { choices: [] } });

    expect(checkboxes().length).toBe(0);
    expect(query('legend')).not.toBeNull();
  });

  it('should not render the error container when choices is empty and the control is invalid', () => {
    render({
      options: { choices: [] },
      errors: [buildError('minItems', 'Select at least one.')],
    });

    expect(query(`#${controlId}-error`)).toBeNull();
    expect(query('fieldset')?.getAttribute('aria-describedby')).toBe(`${controlId}-error`);
  });

  it('should check the checkboxes whose choices are present in the form array', () => {
    render({ options: { choices: ['News', 'Sports', 'Music'] }, values: ['Sports', 'Music'] });

    expect(checkboxes().map((checkbox) => checkbox.checked)).toEqual([false, true, true]);
  });

  it('should leave every choice unchecked when the form array is empty', () => {
    render({ options: { choices: ['News', 'Sports'] } });

    expect(checkboxes().map((checkbox) => checkbox.checked)).toEqual([false, false]);
  });

  it('should ignore non-string values in the form array', () => {
    render({ options: { choices: ['News', 'Sports'] }, values: [1, null, 'Sports'] });

    expect(checkboxes().map((checkbox) => checkbox.checked)).toEqual([false, true]);
  });

  it('should ignore form array values that are not choices', () => {
    render({ options: { choices: ['News', 'Sports'] }, values: ['Other'] });

    expect(checkboxes().map((checkbox) => checkbox.checked)).toEqual([false, false]);
  });

  it('should add the choice to the form array when the checkbox is checked', () => {
    const array = render({ options: { choices: ['News', 'Sports'] } });

    toggle(1, true);

    expect(formDataApi.addArrayValue).toHaveBeenCalledWith(controlId, 'Sports');
    expect(array.value).toEqual(['Sports']);
  });

  it('should mark the form array as touched when a checkbox changes', () => {
    const array = render({ options: { choices: ['News', 'Sports'] } });

    toggle(0, true);

    expect(array.touched).toBe(true);
  });

  it('should not add the choice again when it is already selected and the checkbox is checked', () => {
    const array = render({ options: { choices: ['News', 'Sports'] }, values: ['Sports'] });

    toggle(1, true);

    expect(formDataApi.addArrayValue).not.toHaveBeenCalled();
    expect(array.value).toEqual(['Sports']);
  });

  it('should remove the choice from the form array when the checkbox is unchecked', () => {
    const array = render({
      options: { choices: ['News', 'Sports', 'Music'] },
      values: ['News', 'Sports'],
    });

    toggle(1, false);

    expect(formDataApi.removeArrayValue).toHaveBeenCalledWith(controlId, 1);
    expect(array.value).toEqual(['News']);
  });

  it('should not remove anything when an unselected checkbox is unchecked', () => {
    const array = render({ options: { choices: ['News', 'Sports'] }, values: ['News'] });

    toggle(1, false);

    expect(formDataApi.removeArrayValue).not.toHaveBeenCalled();
    expect(array.value).toEqual(['News']);
  });

  it('should refresh the checked state after the selection changes', () => {
    render({ options: { choices: ['News', 'Sports'] } });

    toggle(0, true);
    toggle(1, true);
    toggle(0, false);

    expect(checkboxes().map((checkbox) => checkbox.checked)).toEqual([false, true]);
  });
});
