import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  ControlElement,
  ControlReadyApi,
  ElementChangeApi,
  ElementChangeEvent,
  ElementType,
  JsonSchemaType,
  SchemaApi,
  SystemConfigurationApi,
  TranslatableType,
  ViewDataApi,
} from '@macrdona/json-schema-renderer-core';
import { Subject } from 'rxjs';
import { type Mocked, vi } from 'vitest';
import { ElementChange, JsonSchemaRendererKitError } from '@macrdona/json-schema-renderer-kit';
import { JsonSchemaRendererDemoError } from '../../../errors/json-schema-renderer-demo-error';
import { FieldCardLayout, ReadOnlyCard } from './read-only-card';

describe('ReadOnlyCardTests', () => {
  let fixture: ComponentFixture<ReadOnlyCard>;
  let schemaApi: Mocked<SchemaApi>;
  let controlReadyApi: Mocked<ControlReadyApi>;
  let viewDataApi: Mocked<ViewDataApi>;
  let systemConfigurationApi: Mocked<SystemConfigurationApi>;
  let elementChangeApi: Mocked<ElementChangeApi>;
  let elementChanges$: Subject<ElementChangeEvent>;

  const controlId = 'card';

  const translationKey = (translation: string) => ({
    type: TranslatableType.TranslationKey,
    translation,
  });

  const cardField = (
    propertyId: string,
    label: string,
    extras: Record<string, unknown> = {},
  ): Record<string, unknown> => ({
    propertyId,
    label: translationKey(label),
    ...extras,
  });

  const defaultFields = [
    cardField('accountId', 'Account ID', { monospace: true }),
    cardField('owner', 'Owner'),
    cardField('phone', 'Phone'),
    cardField('billingAddress', 'Billing address', { multiline: true, span: 'all' }),
  ];

  const cardSchema = {
    type: JsonSchemaType.Object,
    properties: {
      accountId: { type: JsonSchemaType.String },
      owner: { type: JsonSchemaType.String },
      phone: { type: [JsonSchemaType.String, JsonSchemaType.Null] },
      billingAddress: { type: JsonSchemaType.String },
    },
  };

  const defaultViewData: Record<string, unknown> = {
    accountId: 'ACC-20418',
    owner: 'Priya Raman',
    phone: null,
    billingAddress: 'Harbor Street Cafe\n214 Water Street',
  };

  const render = (
    options?: Record<string, unknown>,
    viewValues: Record<string, unknown> = defaultViewData,
  ): void => {
    const nestedValues = new Map<string, unknown>(
      Object.entries(viewValues).map(([key, value]) => [`${controlId}.${key}`, value]),
    );
    viewDataApi.hasProperty.mockImplementation((propertyId: string) =>
      nestedValues.has(propertyId),
    );
    viewDataApi.getValue.mockImplementation((propertyId: string) => nestedValues.get(propertyId));

    const element: ControlElement = {
      elementType: ElementType.Control,
      controlId,
      controlSelector: ReadOnlyCard.controlSelector,
      options: {
        fields: defaultFields,
        ...options,
      },
    };
    fixture = TestBed.createComponent(ReadOnlyCard);
    fixture.componentRef.setInput('uiElement', element);
    fixture.detectChanges();
  };

  const query = <T extends Element>(selector: string): T | null =>
    (fixture.nativeElement as HTMLElement).querySelector<T>(selector);

  const queryAll = (selector: string): Element[] =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll(selector));

  const labels = (selector: string): (string | undefined)[] =>
    queryAll(`${selector} dt`).map((term) => term.textContent?.trim());

  const hiddenEvent = (conditionMet: boolean, bindingId = 1): ElementChangeEvent => ({
    controlId,
    watchedField: null,
    conditionMet,
    change: ElementChange.Hidden,
    correlationId: 'corr-1',
    bindingId,
  });

  beforeEach(async () => {
    elementChanges$ = new Subject<ElementChangeEvent>();
    schemaApi = {
      validateElementOptions: vi.fn(),
      getPropertySchema: vi.fn().mockReturnValue(cardSchema),
      getDataSchema: vi.fn().mockReturnValue(cardSchema),
    } as unknown as Mocked<SchemaApi>;
    controlReadyApi = {
      markReady: vi.fn(),
    } as unknown as Mocked<ControlReadyApi>;
    viewDataApi = {
      hasProperty: vi.fn().mockReturnValue(false),
      getValue: vi.fn(),
    } as unknown as Mocked<ViewDataApi>;
    systemConfigurationApi = {
      getInstanceId: vi.fn().mockReturnValue('instance-1'),
      getLanguageCode: vi.fn().mockReturnValue('en'),
    } as unknown as Mocked<SystemConfigurationApi>;
    elementChangeApi = {
      changes: vi.fn().mockReturnValue(elementChanges$),
    } as unknown as Mocked<ElementChangeApi>;

    await TestBed.configureTestingModule({
      imports: [ReadOnlyCard],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: SchemaApi, useValue: schemaApi },
        { provide: ControlReadyApi, useValue: controlReadyApi },
        { provide: ViewDataApi, useValue: viewDataApi },
        { provide: SystemConfigurationApi, useValue: systemConfigurationApi },
        { provide: ElementChangeApi, useValue: elementChangeApi },
      ],
    }).compileComponents();
  });

  describe('ngAfterViewInit', () => {
    it('should mark the control ready with the control id', () => {
      render();

      expect(controlReadyApi.markReady).toHaveBeenCalledTimes(1);
      expect(controlReadyApi.markReady).toHaveBeenCalledWith(controlId);
    });

    it('should omit the header when no title or action is provided', () => {
      render();

      expect(query('.card-header')).toBeNull();
    });

    it('should render the custom title', () => {
      render({ title: translationKey('Customer') });

      expect(query('.card-header h2')?.textContent).toBe('Customer');
    });

    test.each([{ title: '' }, { title: 5 }, { title: null }])(
      'should omit the title for $title',
      ({ title }) => {
        render({ title });

        expect(query('.card-header h2')).toBeNull();
      },
    );

    it('should render the columns layout by default', () => {
      render();

      expect(query('dl.field-grid')).not.toBeNull();
      expect(query('dl.field-rows')).toBeNull();
    });

    it('should render the columns layout when requested', () => {
      render({ layout: FieldCardLayout.Columns });

      expect(query('dl.field-grid')).not.toBeNull();
      expect(query('dl.field-rows')).toBeNull();
    });

    it('should render the rows layout when requested', () => {
      render({ layout: FieldCardLayout.Rows });

      expect(query('dl.field-rows')).not.toBeNull();
      expect(query('dl.field-grid')).toBeNull();
    });

    test.each([{ layout: 'grid' }, { layout: '' }, { layout: 1 }, { layout: null }])(
      'should fall back to the columns layout for $layout',
      ({ layout }) => {
        render({ layout });

        expect(query('dl.field-grid')).not.toBeNull();
        expect(query('dl.field-rows')).toBeNull();
      },
    );

    test.each([
      { layout: FieldCardLayout.Columns, selector: 'dl.field-grid' },
      { layout: FieldCardLayout.Rows, selector: 'dl.field-rows' },
    ])('should render every field label in the $layout layout', ({ selector, layout }) => {
      render({ layout });

      expect(labels(selector)).toEqual(['Account ID', 'Owner', 'Phone', 'Billing address']);
    });

    test.each([
      { name: 'the default column count', options: undefined, expected: '3' },
      { name: 'one column', options: { columns: 1 }, expected: '1' },
      { name: 'two columns', options: { columns: 2 }, expected: '2' },
      { name: 'three columns', options: { columns: 3 }, expected: '3' },
      { name: 'four columns', options: { columns: 4 }, expected: '4' },
      { name: 'an out of range column count', options: { columns: 9 }, expected: '3' },
      { name: 'a fractional column count', options: { columns: 2.5 }, expected: '3' },
      { name: 'a string column count', options: { columns: '4' }, expected: '3' },
    ])('should set --field-cols for $name', ({ options, expected }) => {
      render(options);

      const grid = query<HTMLElement>('dl');
      expect(grid?.classList.contains('field-grid')).toBe(true);
      expect(grid?.style.getPropertyValue('--field-cols')).toBe(expected);
    });

    it('should not set --field-cols in the rows layout', () => {
      render({ layout: FieldCardLayout.Rows, columns: 4 });

      const rows = query<HTMLElement>('dl');
      expect(Array.from(rows?.classList ?? [])).toEqual(['field-rows']);
      expect(rows?.style.getPropertyValue('--field-cols')).toBe('');
      expect(rows?.style.getPropertyValue('--field-cols-md')).toBe('');
    });

    test.each([
      { columns: 1, expected: '1' },
      { columns: 2, expected: '2' },
      { columns: 3, expected: '2' },
      { columns: 4, expected: '2' },
    ])(
      'should set --field-cols-md to $expected when columns is $columns',
      ({ columns, expected }) => {
        render({ columns });

        expect(query<HTMLElement>('dl')?.style.getPropertyValue('--field-cols-md')).toBe(expected);
      },
    );

    it('should render the empty, monospace and plain field values from view data', () => {
      render();

      expect(query('dd .text-body-secondary')?.textContent).toBe('Not provided');
      expect(query('dd .font-monospace')?.textContent).toBe('ACC-20418');
      expect(queryAll('dd')[1].textContent?.trim()).toBe('Priya Raman');
    });

    it('should span the multiline field across all columns and preserve line breaks', () => {
      render();

      const billing = queryAll('dl.field-grid > div')[3];
      expect(billing.className).toBe('field-span-all');
      expect(billing.querySelector('.field-value-multiline')).not.toBeNull();
      expect(billing.querySelector('dd')?.textContent).toContain('Harbor Street Cafe');
      expect(billing.querySelector('dd')?.textContent).toContain('214 Water Street');
    });

    it('should not apply a span class to single span fields', () => {
      render();

      const fields = queryAll('dl.field-grid > div');
      expect(fields.slice(0, 3).map((field) => field.className)).toEqual(['', '', '']);
    });

    it('should preserve multiline values in the rows layout', () => {
      render({ layout: FieldCardLayout.Rows });

      const billing = queryAll('dl.field-rows > div')[3];
      expect(billing.querySelector('.field-value-multiline')).not.toBeNull();
      expect(billing.querySelector('dd')?.textContent).toContain(
        'Harbor Street Cafe\n214 Water Street',
      );
    });

    it('should render the action link when the label is present', () => {
      render({ actionLabel: translationKey('Edit') });

      const link = query<HTMLAnchorElement>('.card-header a');
      expect(link?.textContent).toBe('Edit');
      expect(link?.getAttribute('href')).toBe('#');
    });

    it('should render the action link with the custom href', () => {
      render({ actionLabel: translationKey('Edit'), actionHref: '/accounts/1' });

      expect(query('.card-header a')?.getAttribute('href')).toBe('/accounts/1');
    });

    it('should fall back to the default href when the custom href is empty', () => {
      render({ actionLabel: translationKey('Edit'), actionHref: '' });

      expect(query('.card-header a')?.getAttribute('href')).toBe('#');
    });

    test.each([
      { name: 'no action options', options: {} },
      { name: 'an empty label', options: { actionLabel: '' } },
      { name: 'a non-string label', options: { actionLabel: 5 } },
      { name: 'only an href', options: { actionHref: '/accounts/1' } },
    ])('should not render the action link for $name', ({ options }) => {
      render(options);

      expect(query('.card-header a')).toBeNull();
    });

    it('should throw when fields are missing from the options', () => {
      expect(() =>
        render({
          fields: [],
        }),
      ).toThrow(JsonSchemaRendererDemoError);
    });

    it('should throw when a field is not defined on the object schema', () => {
      expect(() =>
        render({
          fields: [cardField('missing', 'Missing')],
        }),
      ).toThrow(JsonSchemaRendererDemoError);
    });
  });

  describe('validateSchemaTypeCompatibility', () => {
    it('should accept an object schema with primitive fields', () => {
      expect(() => render()).not.toThrow();
    });

    it('should throw when the control schema is not an object', () => {
      schemaApi.getPropertySchema.mockReturnValue({ type: JsonSchemaType.String });
      schemaApi.getDataSchema.mockReturnValue({ type: JsonSchemaType.String });

      expect(() => render()).toThrow(JsonSchemaRendererKitError);
    });

    it('should throw when a field has an unsupported type', () => {
      const unsupportedFieldSchema = {
        type: JsonSchemaType.Object,
        properties: {
          accountId: { type: JsonSchemaType.String },
          tags: { type: JsonSchemaType.Array },
        },
      };
      schemaApi.getPropertySchema.mockReturnValue(unsupportedFieldSchema);
      schemaApi.getDataSchema.mockReturnValue(unsupportedFieldSchema);

      expect(() =>
        render({
          fields: [cardField('accountId', 'Account ID'), cardField('tags', 'Tags')],
        }),
      ).toThrow(JsonSchemaRendererDemoError);
    });
  });

  describe('onElementChange', () => {
    it('should hide the card without destroying it when a hidden change is met', () => {
      render();

      elementChanges$.next(hiddenEvent(true));
      fixture.detectChanges();

      expect((fixture.nativeElement as HTMLElement).hidden).toBe(true);
      expect(query('.field-card')).not.toBeNull();
    });

    it('should show the card when the hidden change is cleared', () => {
      render();

      elementChanges$.next(hiddenEvent(true));
      elementChanges$.next(hiddenEvent(false));
      fixture.detectChanges();

      expect((fixture.nativeElement as HTMLElement).hidden).toBe(false);
    });
  });
});
