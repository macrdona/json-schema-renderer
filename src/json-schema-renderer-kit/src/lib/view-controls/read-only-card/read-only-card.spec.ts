import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  ControlElement,
  ControlReadyApi,
  ElementType,
  SchemaApi,
  SystemConfigurationApi,
  ViewDataApi,
} from '@macrdona/json-schema-renderer-core';
import { type Mocked, vi } from 'vitest';
import { FieldCardLayout, ReadOnlyCard } from './read-only-card';

describe('ReadOnlyCardTests', () => {
  let fixture: ComponentFixture<ReadOnlyCard>;
  let schemaApi: Mocked<SchemaApi>;
  let controlReadyApi: Mocked<ControlReadyApi>;
  let viewDataApi: Mocked<ViewDataApi>;
  let systemConfigurationApi: Mocked<SystemConfigurationApi>;

  const controlId = 'card';

  const render = (options?: Record<string, unknown>): void => {
    const element: ControlElement = {
      elementType: ElementType.Control,
      controlId,
      controlSelector: ReadOnlyCard.controlSelector,
      options,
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

  beforeEach(async () => {
    schemaApi = {
      validateElementOptions: vi.fn(),
    } as unknown as Mocked<SchemaApi>;
    controlReadyApi = {
      markReady: vi.fn(),
    } as unknown as Mocked<ControlReadyApi>;
    viewDataApi = {} as unknown as Mocked<ViewDataApi>;
    systemConfigurationApi = {
      getLanguageCode: vi.fn().mockReturnValue('en'),
    } as unknown as Mocked<SystemConfigurationApi>;

    await TestBed.configureTestingModule({
      imports: [ReadOnlyCard],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: SchemaApi, useValue: schemaApi },
        { provide: ControlReadyApi, useValue: controlReadyApi },
        { provide: ViewDataApi, useValue: viewDataApi },
        { provide: SystemConfigurationApi, useValue: systemConfigurationApi },
      ],
    }).compileComponents();
  });

  describe('ngAfterViewInit', () => {
    it('should mark the control ready with the control id', () => {
      render();

      expect(controlReadyApi.markReady).toHaveBeenCalledTimes(1);
      expect(controlReadyApi.markReady).toHaveBeenCalledWith(controlId);
    });

    it('should render the default title when no options are provided', () => {
      render();

      expect(query('.card-header h2')?.textContent).toBe('Account details');
    });

    it('should render the custom title', () => {
      render({ title: 'Customer' });

      expect(query('.card-header h2')?.textContent).toBe('Customer');
    });

    test.each([{ title: '' }, { title: 5 }, { title: null }])(
      'should fall back to the default title for $title',
      ({ title }) => {
        render({ title });

        expect(query('.card-header h2')?.textContent).toBe('Account details');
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
      {
        name: 'the default column count',
        options: undefined,
        expected: ['field-grid', 'field-cols-3'],
      },
      { name: 'one column', options: { columns: 1 }, expected: ['field-grid', 'field-cols-1'] },
      { name: 'two columns', options: { columns: 2 }, expected: ['field-grid'] },
      { name: 'three columns', options: { columns: 3 }, expected: ['field-grid', 'field-cols-3'] },
      { name: 'four columns', options: { columns: 4 }, expected: ['field-grid', 'field-cols-4'] },
      { name: 'an out of range column count', options: { columns: 9 }, expected: ['field-grid'] },
      {
        name: 'a fractional column count',
        options: { columns: 2.5 },
        expected: ['field-grid', 'field-cols-3'],
      },
      {
        name: 'a string column count',
        options: { columns: '4' },
        expected: ['field-grid', 'field-cols-3'],
      },
    ])('should apply the grid classes for $name', ({ options, expected }) => {
      render(options);

      expect(Array.from(query('dl')?.classList ?? []).sort()).toEqual([...expected].sort());
    });

    it('should not apply a column class in the rows layout', () => {
      render({ layout: FieldCardLayout.Rows, columns: 4 });

      expect(Array.from(query('dl')?.classList ?? [])).toEqual(['field-rows']);
    });

    it('should render the empty, monospace and plain field values', () => {
      render();

      expect(query('dd .text-body-secondary')?.textContent).toBe('Not provided');
      expect(query('dd .font-monospace')?.textContent).toBe('ACC-20418');
      expect(queryAll('dd')[1].textContent?.trim()).toBe('Priya Raman');
    });

    it('should span the multiline field across all columns and render line breaks', () => {
      render();

      const billing = queryAll('dl.field-grid > div')[3];
      expect(billing.className).toBe('field-span-all');
      expect(billing.querySelectorAll('br').length).toBe(1);
      expect(billing.querySelector('dd')?.textContent).toContain('Harbor Street Cafe');
      expect(billing.querySelector('dd')?.textContent).toContain('214 Water Street');
    });

    it('should not apply a span class to single span fields', () => {
      render();

      const fields = queryAll('dl.field-grid > div');
      expect(fields.slice(0, 3).map((field) => field.className)).toEqual(['', '', '']);
    });

    it('should render multiline values without line breaks in the rows layout', () => {
      render({ layout: FieldCardLayout.Rows });

      const billing = queryAll('dl.field-rows > div')[3];
      expect(billing.querySelectorAll('br').length).toBe(0);
      expect(billing.querySelector('dd')?.textContent).toContain('Harbor Street Cafe');
    });

    it('should render the action link when the label is present', () => {
      render({ actionLabel: 'Edit' });

      const link = query<HTMLAnchorElement>('.card-header a');
      expect(link?.textContent).toBe('Edit');
      expect(link?.getAttribute('href')).toBe('#');
    });

    it('should render the action link with the custom href', () => {
      render({ actionLabel: 'Edit', actionHref: '/accounts/1' });

      expect(query('.card-header a')?.getAttribute('href')).toBe('/accounts/1');
    });

    it('should fall back to the default href when the custom href is empty', () => {
      render({ actionLabel: 'Edit', actionHref: '' });

      expect(query('.card-header a')?.getAttribute('href')).toBe('#');
    });

    test.each([
      { name: 'no options', options: undefined },
      { name: 'an empty label', options: { actionLabel: '' } },
      { name: 'a non-string label', options: { actionLabel: 5 } },
      { name: 'only an href', options: { actionHref: '/accounts/1' } },
    ])('should not render the action link for $name', ({ options }) => {
      render(options);

      expect(query('.card-header a')).toBeNull();
    });
  });
});
