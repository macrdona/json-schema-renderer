import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  ControlElement,
  ControlReadyApi,
  CustomValidationError,
  ElementChangeApi,
  ElementChangeEvent,
  ElementRegistryKind,
  ElementType,
  FormControlEventType,
  FormDataApi,
  JsonSchemaType,
  LoggerApi,
  SchemaApi,
  SystemConfigurationApi,
  TranslatableType,
} from '@macrdona/json-schema-renderer-core';
import { of, Subject, throwError } from 'rxjs';
import { type Mocked, vi } from 'vitest';
import { ElementChange, ElementChangePayloadKey } from '../../constants';
import { DataSourceApi } from '../../domain/services';
import { ChoiceSource, KitFormControlOption } from '../abstract';
import { Dropdown } from './dropdown';

describe('DropdownTests', () => {
  let fixture: ComponentFixture<Dropdown>;
  let formDataApi: Mocked<FormDataApi>;
  let schemaApi: Mocked<SchemaApi>;
  let systemConfigurationApi: Mocked<SystemConfigurationApi>;
  let controlReadyApi: Mocked<ControlReadyApi>;
  let elementChangeApi: Mocked<ElementChangeApi>;
  let dataSourceApi: Mocked<DataSourceApi>;
  let events$: Subject<unknown>;
  let elementChanges$: Subject<ElementChangeEvent>;
  let logger: { warn: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  const controlId = 'country';

  const buildError = (type: string, translation: string): CustomValidationError =>
    new CustomValidationError(type, { type: TranslatableType.TranslationKey, translation });

  const translationKey = (translation: string) => ({
    type: TranslatableType.TranslationKey,
    translation,
  });

  const toOptions = (values: readonly string[]) =>
    new Map(values.map((value) => [value, translationKey(value)]));

  const optionalDataSchema = {
    type: JsonSchemaType.Object,
    properties: {
      country: { type: JsonSchemaType.String },
    },
  };

  const requiredDataSchema = {
    type: JsonSchemaType.Object,
    properties: {
      country: { type: JsonSchemaType.String },
    },
    required: ['country'],
  };

  const render = (
    config: {
      options?: Record<string, unknown>;
      choices?: readonly string[];
      value?: string | null;
      errors?: CustomValidationError[];
      required?: boolean;
    } = {},
  ): void => {
    if (config.choices !== undefined) {
      dataSourceApi.getAsync.mockReturnValue(of(toOptions(config.choices)));
    }
    schemaApi.getDataSchema.mockReturnValue(
      config.required === true ? requiredDataSchema : optionalDataSchema,
    );
    formDataApi.getValue.mockReturnValue(config.value ?? null);
    const element: ControlElement = {
      elementType: ElementType.Control,
      controlId,
      controlSelector: Dropdown.controlSelector,
      options: config.options,
    };
    fixture = TestBed.createComponent(Dropdown);
    fixture.componentRef.setInput('uiElement', element);
    fixture.detectChanges();

    if (config.errors) {
      formDataApi.getErrors.mockReturnValue(config.errors);
      formDataApi.isInvalid.mockReturnValue(true);
      formDataApi.isTouched.mockReturnValue(true);
      events$.next({ type: FormControlEventType.TouchedChange, touched: true });
      fixture.detectChanges();
    }
  };

  const query = <T extends Element>(selector: string): T | null =>
    (fixture.nativeElement as HTMLElement).querySelector<T>(selector);

  const optionTexts = (): (string | undefined)[] =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('option')).map((option) =>
      option.textContent?.trim(),
    );

  const visibleOptionTexts = (): (string | undefined)[] =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('option:not([hidden])')).map(
      (option) => option.textContent?.trim(),
    );

  const hiddenEvent = (conditionMet: boolean, bindingId = 1): ElementChangeEvent => ({
    controlId,
    watchedField: null,
    conditionMet,
    change: ElementChange.Hidden,
    correlationId: 'corr-1',
    bindingId,
  });

  const valueChangedEvent = (overrides: Partial<ElementChangeEvent> = {}): ElementChangeEvent => ({
    controlId,
    watchedField: 'region',
    conditionMet: true,
    change: ElementChange.ValueChanged,
    correlationId: 'corr-1',
    bindingId: 4,
    ...overrides,
  });

  beforeEach(async () => {
    events$ = new Subject<unknown>();
    elementChanges$ = new Subject<ElementChangeEvent>();
    logger = { warn: vi.fn(), error: vi.fn() };
    formDataApi = {
      hasControl: vi.fn().mockReturnValue(true),
      getValue: vi.fn().mockReturnValue(null),
      getErrors: vi.fn().mockReturnValue([]),
      isInvalid: vi.fn().mockReturnValue(false),
      isTouched: vi.fn().mockReturnValue(false),
      isDisabled: vi.fn().mockReturnValue(false),
      events: vi.fn().mockReturnValue(events$),
      updateValue: vi.fn(),
      clearValue: vi.fn(),
      disable: vi.fn(),
      enable: vi.fn(),
      markAsDirty: vi.fn(),
      markAsUntouched: vi.fn(),
      markAsTouched: vi.fn(),
    } as unknown as Mocked<FormDataApi>;
    schemaApi = {
      validateElementOptions: vi.fn(),
      getPropertySchema: vi.fn().mockReturnValue({ type: JsonSchemaType.String }),
      getDataSchema: vi.fn().mockReturnValue(optionalDataSchema),
    } as unknown as Mocked<SchemaApi>;
    systemConfigurationApi = {
      getInstanceId: vi.fn().mockReturnValue('instance-1'),
      getLanguageCode: vi.fn().mockReturnValue('en'),
    } as unknown as Mocked<SystemConfigurationApi>;
    controlReadyApi = {
      markReady: vi.fn(),
    } as unknown as Mocked<ControlReadyApi>;
    elementChangeApi = {
      changes: vi.fn().mockReturnValue(elementChanges$),
    } as unknown as Mocked<ElementChangeApi>;
    dataSourceApi = {
      getAsync: vi.fn().mockReturnValue(undefined),
      getMulti: vi.fn().mockReturnValue(undefined),
    } as unknown as Mocked<DataSourceApi>;

    await TestBed.configureTestingModule({
      imports: [Dropdown],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: FormDataApi, useValue: formDataApi },
        { provide: SchemaApi, useValue: schemaApi },
        { provide: ControlReadyApi, useValue: controlReadyApi },
        { provide: SystemConfigurationApi, useValue: systemConfigurationApi },
        { provide: ElementChangeApi, useValue: elementChangeApi },
        { provide: DataSourceApi, useValue: dataSourceApi },
        {
          provide: LoggerApi,
          useValue: { debug: vi.fn(), error: logger.error, warn: logger.warn, trace: vi.fn() },
        },
      ],
    }).compileComponents();
  });

  describe('ngAfterViewInit', () => {
    it('should mark the control ready with the control id', () => {
      render();

      expect(controlReadyApi.markReady).toHaveBeenCalledWith(controlId);
    });
  });

  it('should render the select using the control id', () => {
    render();

    expect(query<HTMLSelectElement>('select')?.id).toBe(controlId);
  });

  it('should default the label to the control id when no label option is provided', () => {
    render();

    expect(query('label')?.textContent?.trim()).toBe(controlId);
    expect(query('label')?.getAttribute('for')).toBe(controlId);
  });

  it('should render the label option when provided', () => {
    render({ options: { label: translationKey('Country') } });

    expect(query('label')?.textContent?.trim()).toBe('Country');
  });

  it('should render No Selection when the property is optional and no data source is registered', () => {
    render();

    expect(optionTexts()).toEqual(['No Selection']);
  });

  it('should not render a visible empty option when the property is required and no data source is registered', () => {
    render({ required: true });

    expect(visibleOptionTexts()).toEqual([]);
  });

  it('should render the custom placeholder and async data source choices', () => {
    render({
      options: { placeholder: translationKey('Pick one') },
      choices: ['Peru', 'Chile', 'Brazil'],
    });

    expect(optionTexts()).toEqual(['Pick one', 'Peru', 'Chile', 'Brazil']);
  });

  it('should translate choice labels using the current language', () => {
    systemConfigurationApi.getLanguageCode.mockReturnValue('es');
    dataSourceApi.getAsync.mockReturnValue(
      of(
        new Map([
          [
            'us',
            {
              type: TranslatableType.TranslationObject,
              translation: { en: 'United States', es: 'Estados Unidos' },
            },
          ],
        ]),
      ),
    );
    render();

    expect(optionTexts()).toEqual(['No Selection', 'Estados Unidos']);
  });

  it('should render only No Selection when the async data source is empty for an optional property', () => {
    render({ choices: [] });

    expect(optionTexts()).toEqual(['No Selection']);
  });

  it('should keep the empty option enabled for optional properties', () => {
    render();

    expect(query<HTMLOptionElement>('option')?.disabled).toBe(false);
  });

  it('should not render a visible empty option for required properties', () => {
    render({ required: true, choices: ['Peru', 'Chile'] });

    expect(visibleOptionTexts()).toEqual(['Peru', 'Chile']);
  });

  it('should not pre-select a choice when a required property has no value', () => {
    render({ required: true, choices: ['Peru', 'Chile'] });

    const select = query<HTMLSelectElement>('select');
    const selected = select?.selectedOptions[0];

    expect(select?.value).toBe('');
    expect(selected?.textContent?.trim()).toBe('');
    expect(selected?.hidden).toBe(true);
  });

  it('should not pre-select a choice when an optional property has no value', () => {
    render({ choices: ['Peru', 'Chile'] });

    const select = query<HTMLSelectElement>('select');
    const selected = select?.selectedOptions[0];

    expect(select?.value).toBe('');
    expect(selected?.textContent?.trim()).toBe('No Selection');
    expect(selected?.disabled).toBe(false);
  });

  it('should reflect the form control value in the select', () => {
    render({ choices: ['Peru', 'Chile'], value: 'Chile' });

    const selected = query<HTMLSelectElement>('select')?.selectedOptions[0];

    expect(selected?.textContent?.trim()).toBe('Chile');
  });

  it('should write select changes through the form data api', () => {
    render({ choices: ['Peru', 'Chile'] });
    const select = query<HTMLSelectElement>('select') as HTMLSelectElement;

    select.value = 'Peru';
    select.dispatchEvent(new Event('change'));

    expect(formDataApi.markAsDirty).toHaveBeenCalledWith(controlId);
    expect(formDataApi.updateValue).toHaveBeenCalledWith(controlId, 'Peru');
  });

  it('should clear the value when No Selection is selected for an optional property', () => {
    render({ choices: ['Peru', 'Chile'], value: 'Peru' });
    const select = query<HTMLSelectElement>('select') as HTMLSelectElement;

    select.value = '';
    select.dispatchEvent(new Event('change'));

    expect(formDataApi.markAsDirty).toHaveBeenCalledWith(controlId);
    expect(formDataApi.clearValue).toHaveBeenCalledWith(controlId);
  });

  it('should mark the control as untouched on focus', () => {
    render();
    const select = query<HTMLSelectElement>('select') as HTMLSelectElement;

    select.dispatchEvent(new Event('focus'));

    expect(formDataApi.markAsUntouched).toHaveBeenCalledWith(controlId);
  });

  it('should mark the control as touched on blur', () => {
    render();
    const select = query<HTMLSelectElement>('select') as HTMLSelectElement;

    select.dispatchEvent(new Event('blur'));

    expect(formDataApi.markAsTouched).toHaveBeenCalledWith(controlId);
  });

  it('should render the help text when provided', () => {
    render({ options: { helpText: translationKey('Where you live') } });

    expect(query(`#${controlId}-help`)?.textContent?.trim()).toBe('Where you live');
  });

  it('should not render the help text when it is empty', () => {
    render({ options: { helpText: '' } });

    expect(query(`#${controlId}-help`)).toBeNull();
  });

  it('should not render errors when the control is valid', () => {
    render();

    const select = query('select');

    expect(query(`#${controlId}-error`)).toBeNull();
    expect(select?.classList.contains('is-invalid')).toBe(false);
    expect(select?.hasAttribute('aria-invalid')).toBe(false);
  });

  it('should flag the select as invalid when the control is invalid', () => {
    render({ errors: [buildError('required', 'Select a country.')] });

    const select = query('select');

    expect(select?.classList.contains('is-invalid')).toBe(true);
    expect(select?.getAttribute('aria-invalid')).toBe('true');
  });

  it('should render the error container with the error id', () => {
    render({ errors: [buildError('required', 'Select a country.')] });

    const error = query(`#${controlId}-error`);

    expect(error).not.toBeNull();
    expect(error?.classList.contains('invalid-feedback')).toBe(true);
  });

  it('should render every error message', () => {
    render({
      errors: [
        buildError('required', 'Select a country.'),
        buildError('enum', 'Value is not allowed.'),
      ],
    });

    const messages = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll(`#${controlId}-error > div`),
    ).map((node) => node.textContent?.trim());

    expect(messages).toEqual(['Select a country.', 'Value is not allowed.']);
  });

  it('should mark the control as touched on form submit', () => {
    render();

    events$.next({ type: FormControlEventType.FormSubmit });
    fixture.detectChanges();

    expect(formDataApi.markAsTouched).toHaveBeenCalledWith(controlId);
  });

  it('should remove the errors when the control becomes valid', () => {
    render({ errors: [buildError('required', 'Select a country.')] });

    formDataApi.isInvalid.mockReturnValue(false);
    formDataApi.getErrors.mockReturnValue([]);
    events$.next({ type: FormControlEventType.ValueChange, value: null });
    fixture.detectChanges();

    expect(query(`#${controlId}-error`)).toBeNull();
    expect(query('select')?.hasAttribute('aria-invalid')).toBe(false);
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
    'should set aria-describedby to $expected when helpText is $helpText and invalid is $invalid',
    ({ helpText, invalid, expected }) => {
      render({
        options: helpText ? { helpText } : undefined,
        errors: invalid ? [buildError('required', 'Select a country.')] : undefined,
      });

      expect(query('select')?.getAttribute('aria-describedby')).toBe(expected);
    },
  );

  it('should validate the element options against the options schema', () => {
    const options = { label: translationKey('Country') };

    render({ options });

    expect(schemaApi.validateElementOptions).toHaveBeenCalledWith(
      ElementRegistryKind.FormControl,
      Dropdown.controlSelector,
      fixture.componentInstance.optionsSchema,
      options,
    );
  });

  describe('onElementChange', () => {
    const multiOptions = { [KitFormControlOption.ChoicesSource]: ChoiceSource.Multi };

    it('should hide and disable the dropdown without destroying it when a hidden change is met', () => {
      render({ choices: ['Peru'] });

      elementChanges$.next(hiddenEvent(true));
      fixture.detectChanges();

      expect((fixture.nativeElement as HTMLElement).hidden).toBe(true);
      expect(query('select')).not.toBeNull();
      expect(formDataApi.disable).toHaveBeenCalledWith(controlId);
      expect(formDataApi.clearValue).not.toHaveBeenCalled();
    });

    it('should replace the choices from a multi data source when a valueChanged event is met', () => {
      dataSourceApi.getMulti.mockReturnValue(of(new Map([['lima', translationKey('Lima')]])));
      render({ options: multiOptions });
      formDataApi.getValue.mockImplementation((id: string) => (id === 'region' ? 'pe' : null));

      elementChanges$.next(valueChangedEvent());
      fixture.detectChanges();

      expect(dataSourceApi.getMulti).toHaveBeenCalledWith(controlId, 'pe');
      expect(optionTexts()).toEqual(['No Selection', 'Lima']);
    });

    it('should not load a multi data source when a valueChanged event has no parameter', () => {
      dataSourceApi.getMulti.mockReturnValue(of(new Map([['lima', translationKey('Lima')]])));
      render({ options: multiOptions });

      elementChanges$.next(valueChangedEvent({ watchedField: null }));
      fixture.detectChanges();

      expect(dataSourceApi.getMulti).not.toHaveBeenCalled();
    });

    it('should load a multi data source from the payload propertyId on loadChoices', () => {
      dataSourceApi.getMulti.mockReturnValue(of(new Map([['lima', translationKey('Lima')]])));
      render({ options: multiOptions });
      formDataApi.getValue.mockImplementation((id: string) => (id === 'region' ? 'pe' : null));

      elementChanges$.next(
        valueChangedEvent({
          change: ElementChange.LoadChoices,
          watchedField: null,
          payload: { [ElementChangePayloadKey.PropertyId]: 'region' },
        }),
      );
      fixture.detectChanges();

      expect(formDataApi.getValue).toHaveBeenCalledWith('region');
      expect(dataSourceApi.getMulti).toHaveBeenCalledWith(controlId, 'pe');
      expect(optionTexts()).toEqual(['No Selection', 'Lima']);
    });

    test.each([
      { payload: undefined },
      { payload: { property: 'country' } },
      { payload: { [ElementChangePayloadKey.PropertyId]: 12 } },
    ])('should warn when loadChoices propertyId is missing or not a string', ({ payload }) => {
      dataSourceApi.getMulti.mockReturnValue(of(new Map([['lima', translationKey('Lima')]])));
      render({ options: multiOptions });

      elementChanges$.next(
        valueChangedEvent({
          change: ElementChange.LoadChoices,
          watchedField: null,
          payload,
        }),
      );
      fixture.detectChanges();

      expect(dataSourceApi.getMulti).not.toHaveBeenCalled();
      expect(logger.warn).toHaveBeenCalledWith(
        'loadChoices for control "country" requires a string payload propertyId.',
        'corr-1',
      );
    });

    it('should not load a multi data source when the watched field value is undefined', () => {
      dataSourceApi.getMulti.mockReturnValue(of(new Map([['lima', translationKey('Lima')]])));
      render({ options: multiOptions });
      formDataApi.getValue.mockReturnValue(undefined);

      elementChanges$.next(valueChangedEvent());
      fixture.detectChanges();

      expect(dataSourceApi.getMulti).not.toHaveBeenCalled();
    });

    it('should pass the payload value to the multi data source when provided', () => {
      dataSourceApi.getMulti.mockReturnValue(of(new Map([['cusco', translationKey('Cusco')]])));
      render({ options: multiOptions });

      elementChanges$.next(
        valueChangedEvent({
          watchedField: null,
          payload: { [ElementChangePayloadKey.Value]: 'cusco-region' },
        }),
      );
      fixture.detectChanges();

      expect(dataSourceApi.getMulti).toHaveBeenCalledWith(controlId, 'cusco-region');
      expect(optionTexts()).toEqual(['No Selection', 'Cusco']);
    });

    it('should keep the current choices when a valueChanged condition is not met', () => {
      dataSourceApi.getMulti.mockReturnValue(of(new Map([['lima', translationKey('Lima')]])));
      render({ options: multiOptions });

      elementChanges$.next(valueChangedEvent());
      fixture.detectChanges();
      elementChanges$.next(valueChangedEvent({ conditionMet: false }));
      fixture.detectChanges();

      expect(optionTexts()).toEqual(['No Selection', 'Lima']);
      expect(dataSourceApi.getMulti).toHaveBeenCalledTimes(1);
    });

    it('should clear the value when it is not in the new multi data source choices', () => {
      dataSourceApi.getMulti.mockReturnValue(of(new Map([['lima', translationKey('Lima')]])));
      render({ options: multiOptions, value: 'Peru' });
      formDataApi.getValue.mockImplementation((id: string) =>
        id === 'region' ? 'pe' : id === controlId ? 'Peru' : null,
      );

      elementChanges$.next(valueChangedEvent());
      fixture.detectChanges();

      expect(formDataApi.clearValue).toHaveBeenCalledWith(controlId);
    });

    it('should keep the value when it is in the new multi data source choices', () => {
      dataSourceApi.getMulti.mockReturnValue(of(new Map([['Peru', translationKey('Peru')]])));
      render({ options: multiOptions, value: 'Peru' });
      formDataApi.getValue.mockImplementation((id: string) =>
        id === 'region' ? 'pe' : id === controlId ? 'Peru' : null,
      );

      elementChanges$.next(valueChangedEvent());
      fixture.detectChanges();

      expect(formDataApi.clearValue).not.toHaveBeenCalled();
    });

    it('should not subscribe to an async data source when choicesSource is multi', () => {
      dataSourceApi.getAsync.mockReturnValue(of(toOptions(['Peru'])));
      dataSourceApi.getMulti.mockReturnValue(of(new Map([['lima', translationKey('Lima')]])));
      render({ options: multiOptions });

      elementChanges$.next(valueChangedEvent());
      fixture.detectChanges();

      expect(dataSourceApi.getAsync).not.toHaveBeenCalled();
      expect(optionTexts()).toEqual(['No Selection', 'Lima']);
    });

    it('should not load a multi data source when choicesSource is async', () => {
      dataSourceApi.getMulti.mockReturnValue(of(new Map([['lima', translationKey('Lima')]])));
      render({ choices: ['Peru'] });

      elementChanges$.next(valueChangedEvent());
      fixture.detectChanges();

      expect(dataSourceApi.getMulti).not.toHaveBeenCalled();
      expect(optionTexts()).toEqual(['No Selection', 'Peru']);
    });

    it('should not apply a late async data source emission when choicesSource is multi', () => {
      const async$ = new Subject<Map<string, ReturnType<typeof translationKey>>>();
      dataSourceApi.getAsync.mockReturnValue(async$);
      dataSourceApi.getMulti.mockReturnValue(of(new Map([['lima', translationKey('Lima')]])));
      render({ options: multiOptions });

      elementChanges$.next(valueChangedEvent());
      fixture.detectChanges();
      async$.next(toOptions(['Peru']));
      fixture.detectChanges();

      expect(optionTexts()).toEqual(['No Selection', 'Lima']);
    });

    it('should warn when a valueChanged event has no multi data source', () => {
      render({ options: multiOptions });

      elementChanges$.next(valueChangedEvent());
      fixture.detectChanges();

      expect(logger.warn).toHaveBeenCalledWith(
        'No multi data source is registered for control "country".',
        'corr-1',
      );
    });

    it('should log an error when a multi data source fails', () => {
      dataSourceApi.getMulti.mockReturnValue(throwError(() => new Error('500')));
      render({ options: multiOptions });
      formDataApi.getValue.mockReturnValue('pe');

      elementChanges$.next(valueChangedEvent());
      fixture.detectChanges();

      expect(logger.error).toHaveBeenCalledWith(
        'Failed to load choices from the multi data source for control "country": 500',
        'corr-1',
      );
    });
  });

  it('should render choices from a registered async data source', () => {
    dataSourceApi.getAsync.mockReturnValue(of(new Map([['br', translationKey('Brazil')]])));
    render();

    expect(optionTexts()).toEqual(['No Selection', 'Brazil']);
  });

  it('should log an error when an async data source fails', () => {
    dataSourceApi.getAsync.mockReturnValue(throwError(() => new Error('500')));

    render();

    expect(logger.error).toHaveBeenCalledWith(
      'Failed to load choices from the async data source for control "country": 500',
    );
    expect(optionTexts()).toEqual(['No Selection']);
  });

  it('should render choices from schema enum and enumNames when choicesSource is enum', () => {
    schemaApi.getPropertySchema.mockReturnValue({
      type: JsonSchemaType.String,
      enum: ['us', 'ca'],
      enumNames: ['United States', 'Canada'],
    });
    dataSourceApi.getAsync.mockReturnValue(of(toOptions(['Peru'])));

    render({ options: { [KitFormControlOption.ChoicesSource]: ChoiceSource.Enum } });

    expect(optionTexts()).toEqual(['No Selection', 'United States', 'Canada']);
    expect(dataSourceApi.getAsync).not.toHaveBeenCalled();
  });

  it('should render no enum choices and warn when enum and enumNames have different lengths', () => {
    schemaApi.getPropertySchema.mockReturnValue({
      type: JsonSchemaType.String,
      enum: ['us', 'ca'],
      enumNames: ['United States'],
    });

    render({ options: { [KitFormControlOption.ChoicesSource]: ChoiceSource.Enum } });

    expect(optionTexts()).toEqual(['No Selection']);
    expect(logger.warn).toHaveBeenCalledWith(
      'Control "country" enum and enumNames must have the same length.',
    );
  });
});
