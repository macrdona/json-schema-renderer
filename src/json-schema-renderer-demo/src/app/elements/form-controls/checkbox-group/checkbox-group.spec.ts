import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  ControlElement,
  ControlReadyApi,
  CustomValidationError,
  ElementChangeApi,
  ElementRegistryKind,
  ElementType,
  FormControlEventType,
  FormControlStatuses,
  FormDataApi,
  JsonSchemaType,
  LoggerApi,
  SchemaApi,
  SystemConfigurationApi,
  TranslatableType,
} from '@macrdona/json-schema-renderer-core';
import { of, Subject } from 'rxjs';
import { type Mocked, vi } from 'vitest';
import {
  ChoiceSource,
  DataSourceApi,
  KitFormControlOption,
} from '@macrdona/json-schema-renderer-kit';
import { JsonSchemaRendererDemoError } from '../../../errors/json-schema-renderer-demo-error';
import { CheckboxGroup } from './checkbox-group';

describe('CheckboxGroupTests', () => {
  let fixture: ComponentFixture<CheckboxGroup>;
  let formDataApi: Mocked<FormDataApi>;
  let schemaApi: Mocked<SchemaApi>;
  let systemConfigurationApi: Mocked<SystemConfigurationApi>;
  let controlReadyApi: Mocked<ControlReadyApi>;
  let dataSourceApi: Mocked<DataSourceApi>;
  let elementChangeApi: Mocked<ElementChangeApi>;
  let events$: Subject<unknown>;
  let selected: unknown[];
  let touched: boolean;
  let logger: { warn: ReturnType<typeof vi.fn> };

  const controlId = 'topics';

  const buildError = (type: string, translation: string): CustomValidationError =>
    new CustomValidationError(type, { type: TranslatableType.TranslationKey, translation });

  const translationKey = (translation: string) => ({
    type: TranslatableType.TranslationKey,
    translation,
  });

  const toOptions = (values: readonly string[]) =>
    new Map(values.map((value) => [value, translationKey(value)]));

  const render = (
    config: {
      options?: Record<string, unknown>;
      choices?: readonly string[];
      values?: unknown[];
      errors?: CustomValidationError[];
    } = {},
  ): void => {
    if (config.choices !== undefined) {
      dataSourceApi.getAsync.mockReturnValue(of(toOptions(config.choices)));
    }
    selected = [...(config.values ?? [])];
    formDataApi.getValue.mockImplementation(() => selected);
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
      touched = true;
      formDataApi.getErrors.mockReturnValue(config.errors);
      formDataApi.isInvalid.mockReturnValue(true);
      events$.next({ type: FormControlEventType.TouchedChange, touched: true });
      fixture.detectChanges();
    }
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

  const focusCheckbox = (index: number): void => {
    checkboxes()[index].dispatchEvent(new FocusEvent('focus', { bubbles: true }));
    fixture.detectChanges();
  };

  const blurCheckbox = (index: number): void => {
    checkboxes()[index].dispatchEvent(new FocusEvent('blur', { bubbles: true }));
    fixture.detectChanges();
  };

  beforeEach(async () => {
    events$ = new Subject<unknown>();
    selected = [];
    touched = false;
    logger = { warn: vi.fn() };
    formDataApi = {
      hasControl: vi.fn().mockReturnValue(true),
      getValue: vi.fn().mockImplementation(() => selected),
      getErrors: vi.fn().mockReturnValue([]),
      isInvalid: vi.fn().mockReturnValue(false),
      isTouched: vi.fn().mockImplementation(() => touched),
      isDisabled: vi.fn().mockReturnValue(false),
      events: vi.fn().mockReturnValue(events$),
      disable: vi.fn(),
      enable: vi.fn(),
      addArrayValue: vi.fn().mockImplementation((_id: string, value: unknown) => {
        selected = [...selected, value];
        events$.next({ type: FormControlEventType.ValueChange, value: selected });
      }),
      removeArrayValue: vi.fn().mockImplementation((_id: string, index: number) => {
        selected = selected.filter((_, entryIndex) => entryIndex !== index);
        events$.next({ type: FormControlEventType.ValueChange, value: selected });
      }),
      markAsDirty: vi.fn(),
      markAsUntouched: vi.fn().mockImplementation(() => {
        touched = false;
      }),
      markAsTouched: vi.fn().mockImplementation(() => {
        touched = true;
      }),
    } as unknown as Mocked<FormDataApi>;
    schemaApi = {
      validateElementOptions: vi.fn(),
      getPropertySchema: vi.fn().mockReturnValue({
        type: JsonSchemaType.Array,
        items: { type: JsonSchemaType.String },
      }),
      getDataSchema: vi.fn().mockReturnValue({ type: JsonSchemaType.Object }),
    } as unknown as Mocked<SchemaApi>;
    systemConfigurationApi = {
      getInstanceId: vi.fn().mockReturnValue('instance-1'),
      getLanguageCode: vi.fn().mockReturnValue('en'),
    } as unknown as Mocked<SystemConfigurationApi>;
    controlReadyApi = {
      markReady: vi.fn(),
    } as unknown as Mocked<ControlReadyApi>;
    dataSourceApi = {
      getAsync: vi.fn().mockReturnValue(undefined),
      getMulti: vi.fn().mockReturnValue(undefined),
    } as unknown as Mocked<DataSourceApi>;
    elementChangeApi = {
      changes: vi.fn().mockReturnValue(new Subject()),
    } as unknown as Mocked<ElementChangeApi>;

    await TestBed.configureTestingModule({
      imports: [CheckboxGroup],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: FormDataApi, useValue: formDataApi },
        { provide: SchemaApi, useValue: schemaApi },
        { provide: ControlReadyApi, useValue: controlReadyApi },
        { provide: SystemConfigurationApi, useValue: systemConfigurationApi },
        { provide: DataSourceApi, useValue: dataSourceApi },
        { provide: ElementChangeApi, useValue: elementChangeApi },
        {
          provide: LoggerApi,
          useValue: { debug: vi.fn(), error: vi.fn(), warn: logger.warn, trace: vi.fn() },
        },
      ],
    }).compileComponents();
  });

  describe('validateSchemaTypeCompatibility', () => {
    it('should accept an array of strings', () => {
      expect(() => render()).not.toThrow();
    });

    it('should throw when array items are not strings', () => {
      schemaApi.getPropertySchema.mockReturnValue({
        type: JsonSchemaType.Array,
        items: { type: JsonSchemaType.Boolean },
      });

      expect(() => render()).toThrow(JsonSchemaRendererDemoError);
    });

    it('should throw when array items are missing', () => {
      schemaApi.getPropertySchema.mockReturnValue({ type: JsonSchemaType.Array });

      expect(() => render()).toThrow(JsonSchemaRendererDemoError);
    });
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
    render({ options: { label: translationKey('Topics') } });

    expect(query('legend')?.textContent?.trim()).toBe('Topics');
  });

  it('should render no choices when no data source is registered', () => {
    render();

    expect(checkboxes().length).toBe(0);
  });

  it('should render choices from a registered async data source', () => {
    render({ choices: ['News', 'Sports', 'Music'] });

    expect(checkboxes().map((checkbox) => checkbox.value)).toEqual(['News', 'Sports', 'Music']);
  });

  it('should give each checkbox an indexed id, the group name and a linked label', () => {
    render({ choices: ['News', 'Sports'] });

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
    render({ options: { helpText: translationKey('Pick any') } });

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
    render({
      choices: ['News', 'Sports'],
      errors: [buildError('minItems', 'Select at least one.')],
    });

    expect(checkboxes().every((checkbox) => checkbox.classList.contains('is-invalid'))).toBe(true);
    expect(checkboxes().every((checkbox) => checkbox.getAttribute('aria-invalid') === 'true')).toBe(
      true,
    );
  });

  it('should render a single error container after the last choice', () => {
    render({
      choices: ['News', 'Sports'],
      errors: [buildError('minItems', 'Select at least one.')],
    });

    const errors = queryAll(`#${controlId}-error`);
    const lastChoice = queryAll('.form-check').at(-1);

    expect(errors.length).toBe(1);
    expect(lastChoice?.contains(errors[0])).toBe(true);
    expect(errors[0].classList.contains('invalid-feedback')).toBe(true);
  });

  it('should render every error message', () => {
    render({
      choices: ['News', 'Sports'],
      errors: [
        buildError('minItems', 'Select at least one.'),
        buildError('uniqueItems', 'Items must be unique.'),
      ],
    });

    const messages = queryAll(`#${controlId}-error > div`).map((node) => node.textContent?.trim());

    expect(messages).toEqual(['Select at least one.', 'Items must be unique.']);
  });

  it('should remove the errors when the control becomes valid', () => {
    render({
      choices: ['News', 'Sports'],
      errors: [buildError('minItems', 'Select at least one.')],
    });

    formDataApi.isInvalid.mockReturnValue(false);
    formDataApi.getErrors.mockReturnValue([]);
    events$.next({ type: FormControlEventType.ValueChange, value: null });
    fixture.detectChanges();

    expect(query(`#${controlId}-error`)).toBeNull();
    expect(queryAll('[aria-invalid]').length).toBe(0);
  });

  test.each([
    { helpText: undefined, invalid: false, expected: null },
    { helpText: translationKey('Help'), invalid: false, expected: `${controlId}-help` },
    { helpText: undefined, invalid: true, expected: `${controlId}-error` },
    {
      helpText: translationKey('Help'),
      invalid: true,
      expected: `${controlId}-help ${controlId}-error`,
    },
  ])(
    'should set aria-describedby on the fieldset to $expected when helpText is $helpText and invalid is $invalid',
    ({ helpText, invalid, expected }) => {
      render({
        choices: ['News', 'Sports'],
        options: helpText ? { helpText } : undefined,
        errors: invalid ? [buildError('minItems', 'Select at least one.')] : undefined,
      });

      expect(query('fieldset')?.getAttribute('aria-describedby')).toBe(expected);
    },
  );

  it('should validate the element options against the options schema', () => {
    const options = { label: translationKey('Topics') };

    render({ options });

    expect(schemaApi.validateElementOptions).toHaveBeenCalledWith(
      ElementRegistryKind.FormControl,
      CheckboxGroup.controlSelector,
      fixture.componentInstance.optionsSchema,
      options,
    );
  });

  it('should render no checkboxes when the async data source is empty', () => {
    render({ choices: [] });

    expect(checkboxes().length).toBe(0);
    expect(query('legend')).not.toBeNull();
  });

  it('should not render the error container when the async data source is empty and the control is invalid', () => {
    render({
      choices: [],
      errors: [buildError('minItems', 'Select at least one.')],
    });

    expect(query(`#${controlId}-error`)).toBeNull();
    expect(query('fieldset')?.getAttribute('aria-describedby')).toBe(`${controlId}-error`);
  });

  it('should check the checkboxes whose choices are present in the form array', () => {
    render({
      choices: ['News', 'Sports', 'Music'],
      values: ['Sports', 'Music'],
    });

    expect(checkboxes().map((checkbox) => checkbox.checked)).toEqual([false, true, true]);
  });

  it('should leave every choice unchecked when the form array is empty', () => {
    render({ choices: ['News', 'Sports'] });

    expect(checkboxes().map((checkbox) => checkbox.checked)).toEqual([false, false]);
  });

  it('should ignore non-string values in the form array', () => {
    render({
      choices: ['News', 'Sports'],
      values: [1, null, 'Sports'],
    });

    expect(checkboxes().map((checkbox) => checkbox.checked)).toEqual([false, true]);
  });

  it('should ignore form array values that are not choices', () => {
    render({ choices: ['News', 'Sports'], values: ['Other'] });

    expect(checkboxes().map((checkbox) => checkbox.checked)).toEqual([false, false]);
  });

  it('should add the choice to the form array when the checkbox is checked', () => {
    render({ choices: ['News', 'Sports'] });

    toggle(1, true);

    expect(formDataApi.markAsDirty).toHaveBeenCalledWith(controlId);
    expect(formDataApi.addArrayValue).toHaveBeenCalledWith(controlId, 'Sports');
    expect(selected).toEqual(['Sports']);
  });

  it('should mark the form array as untouched when a checkbox is focused', () => {
    render({ choices: ['News', 'Sports'] });

    focusCheckbox(0);

    expect(formDataApi.markAsUntouched).toHaveBeenCalledWith(controlId);
  });

  it('should mark the form array as touched on blur', () => {
    render({ choices: ['News', 'Sports'] });

    focusCheckbox(0);
    blurCheckbox(0);

    expect(formDataApi.markAsTouched).toHaveBeenCalledWith(controlId);
  });

  it('should not mark the form array as touched while a checkbox is focused', () => {
    render({ choices: ['News', 'Sports'] });

    focusCheckbox(0);
    focusCheckbox(1);

    expect(formDataApi.markAsTouched).not.toHaveBeenCalled();
  });

  it('should hide errors while a checkbox is focused', () => {
    render({
      choices: ['News', 'Sports'],
      errors: [buildError('minItems', 'Select at least one.')],
    });

    focusCheckbox(0);

    expect(query(`#${controlId}-error`)).toBeNull();
    expect(queryAll('.is-invalid').length).toBe(0);
  });

  it('should render errors when the last focused checkbox blurs', () => {
    render({
      choices: ['News', 'Sports'],
      errors: [buildError('minItems', 'Select at least one.')],
    });
    focusCheckbox(0);
    formDataApi.isInvalid.mockReturnValue(true);

    blurCheckbox(0);

    expect(query(`#${controlId}-error`)?.textContent?.trim()).toBe('Select at least one.');
  });

  it('should not render errors after a value change while a checkbox is focused', () => {
    render({
      choices: ['News', 'Sports'],
      errors: [buildError('minItems', 'Select at least one.')],
    });
    focusCheckbox(0);
    formDataApi.isInvalid.mockReturnValue(true);

    events$.next({ type: FormControlEventType.ValueChange, value: ['News'] });
    fixture.detectChanges();

    expect(query(`#${controlId}-error`)).toBeNull();
    expect(queryAll('.is-invalid').length).toBe(0);
  });

  it('should render errors after a value change when every checkbox is blurred', () => {
    render({ choices: ['News', 'Sports'] });
    touched = true;
    formDataApi.getErrors.mockReturnValue([buildError('minItems', 'Select at least one.')]);
    formDataApi.isInvalid.mockReturnValue(true);

    events$.next({ type: FormControlEventType.ValueChange, value: [] });
    fixture.detectChanges();

    expect(query(`#${controlId}-error`)?.textContent?.trim()).toBe('Select at least one.');
  });

  it('should render errors after a status change when every checkbox is blurred', () => {
    render({ choices: ['News', 'Sports'] });
    touched = true;
    formDataApi.getErrors.mockReturnValue([buildError('minItems', 'Select at least one.')]);
    formDataApi.isInvalid.mockReturnValue(true);

    events$.next({ type: FormControlEventType.StatusChange, status: FormControlStatuses.Invalid });
    fixture.detectChanges();

    expect(query(`#${controlId}-error`)?.textContent?.trim()).toBe('Select at least one.');
  });

  it('should mark the control as touched on form submit', () => {
    render({ choices: ['News', 'Sports'] });

    events$.next({ type: FormControlEventType.FormSubmit });
    fixture.detectChanges();

    expect(formDataApi.markAsTouched).toHaveBeenCalledWith(controlId);
  });

  it('should not add the choice again when it is already selected and the checkbox is checked', () => {
    render({ choices: ['News', 'Sports'], values: ['Sports'] });

    toggle(1, true);

    expect(formDataApi.addArrayValue).not.toHaveBeenCalled();
    expect(selected).toEqual(['Sports']);
  });

  it('should remove the choice from the form array when the checkbox is unchecked', () => {
    render({
      choices: ['News', 'Sports', 'Music'],
      values: ['News', 'Sports'],
    });

    toggle(1, false);

    expect(formDataApi.removeArrayValue).toHaveBeenCalledWith(controlId, 1);
    expect(selected).toEqual(['News']);
  });

  it('should remove by the form array index when non-string entries are present', () => {
    render({
      choices: ['News', 'Sports'],
      values: ['News', 1, 'Sports'],
    });

    toggle(1, false);

    expect(formDataApi.removeArrayValue).toHaveBeenCalledWith(controlId, 2);
    expect(selected).toEqual(['News', 1]);
  });

  it('should not remove anything when an unselected checkbox is unchecked', () => {
    render({ choices: ['News', 'Sports'], values: ['News'] });

    toggle(1, false);

    expect(formDataApi.removeArrayValue).not.toHaveBeenCalled();
    expect(selected).toEqual(['News']);
  });

  it('should refresh the checked state after the selection changes', () => {
    render({ choices: ['News', 'Sports'] });

    toggle(0, true);
    toggle(1, true);
    toggle(0, false);

    expect(checkboxes().map((checkbox) => checkbox.checked)).toEqual([false, true]);
  });

  it('should render choices from items enum and enumNames when choicesSource is enum', () => {
    schemaApi.getPropertySchema.mockReturnValue({
      type: JsonSchemaType.Array,
      items: {
        type: JsonSchemaType.String,
        enum: ['news', 'sports'],
        enumNames: ['News', 'Sports'],
      },
    });
    dataSourceApi.getAsync.mockReturnValue(of(toOptions(['Music'])));

    render({ options: { [KitFormControlOption.ChoicesSource]: ChoiceSource.Enum } });

    expect(checkboxes().map((checkbox) => checkbox.value)).toEqual(['news', 'sports']);
    expect(queryAll('label').map((label) => label.textContent?.trim())).toEqual(['News', 'Sports']);
    expect(dataSourceApi.getAsync).not.toHaveBeenCalled();
  });

  it('should render no checkboxes and warn when items enum and enumNames have different lengths', () => {
    schemaApi.getPropertySchema.mockReturnValue({
      type: JsonSchemaType.Array,
      items: {
        type: JsonSchemaType.String,
        enum: ['news', 'sports'],
        enumNames: ['News'],
      },
    });

    render({ options: { [KitFormControlOption.ChoicesSource]: ChoiceSource.Enum } });

    expect(checkboxes().length).toBe(0);
    expect(logger.warn).toHaveBeenCalledWith(
      'Control "topics" enum and enumNames must have the same length.',
    );
  });
});
