import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  ControlElement,
  ControlReadyApi,
  ElementChangeApi,
  ElementType,
  JsonSchemaType,
  SchemaApi,
  SystemConfigurationApi,
  TranslatableType,
  ViewDataApi,
} from '@macrdona/json-schema-renderer-core';
import { Subject } from 'rxjs';
import { type Mocked, vi } from 'vitest';
import { JsonSchemaRendererKitError } from '@macrdona/json-schema-renderer-kit';
import { JsonSchemaRendererDemoError } from '../../../errors/json-schema-renderer-demo-error';
import { ReadOnlyTable } from './read-only-table';

const itemsPropertySchema = {
  type: JsonSchemaType.Array,
  items: {
    type: JsonSchemaType.Object,
    properties: {
      item: { type: JsonSchemaType.String },
      description: { type: JsonSchemaType.String },
      quantity: { type: JsonSchemaType.Integer },
    },
  },
};

describe('ReadOnlyTableTests', () => {
  let fixture: ComponentFixture<ReadOnlyTable>;
  let schemaApi: Mocked<SchemaApi>;
  let controlReadyApi: Mocked<ControlReadyApi>;
  let viewDataApi: Mocked<ViewDataApi>;
  let systemConfigurationApi: Mocked<SystemConfigurationApi>;
  let elementChangeApi: Mocked<ElementChangeApi>;

  const controlId = 'table';

  const translationKey = (translation: string) => ({
    type: TranslatableType.TranslationKey,
    translation,
  });

  const tableColumn = (propertyId: string, label: string) => ({
    propertyId,
    label: translationKey(label),
  });

  const defaultColumns = [
    tableColumn('item', 'Item'),
    tableColumn('description', 'Description'),
    tableColumn('quantity', 'Qty'),
  ];

  const render = (
    config: {
      options?: Record<string, unknown>;
      rows?: Record<string, unknown>[];
      schema?: Record<string, unknown>;
    } = {},
  ): void => {
    const schema = config.schema ?? itemsPropertySchema;
    schemaApi.getPropertySchema.mockReturnValue(schema);
    schemaApi.getDataSchema.mockReturnValue(schema);
    const rows = config.rows ?? [
      { item: 'Option 1', description: 'Sample value', quantity: 2 },
      { item: 'Option 2', description: 'Sample value', quantity: 1 },
    ];
    viewDataApi.hasProperty.mockReturnValue(true);
    viewDataApi.getValue.mockReturnValue(rows);

    const element: ControlElement = {
      elementType: ElementType.Control,
      controlId,
      controlSelector: ReadOnlyTable.controlSelector,
      options: { columns: defaultColumns, ...config.options },
    };
    fixture = TestBed.createComponent(ReadOnlyTable);
    fixture.componentRef.setInput('uiElement', element);
    fixture.detectChanges();
  };

  const query = <T extends Element>(selector: string): T | null =>
    (fixture.nativeElement as HTMLElement).querySelector<T>(selector);

  const queryAll = (selector: string): Element[] =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll(selector));

  const cellTexts = (row: Element): (string | undefined)[] =>
    Array.from(row.querySelectorAll('th, td')).map((cell) => cell.textContent?.trim());

  beforeEach(async () => {
    schemaApi = {
      validateElementOptions: vi.fn(),
      getPropertySchema: vi.fn().mockReturnValue(itemsPropertySchema),
      getDataSchema: vi.fn().mockReturnValue(itemsPropertySchema),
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
      changes: vi.fn().mockReturnValue(new Subject()),
    } as unknown as Mocked<ElementChangeApi>;

    await TestBed.configureTestingModule({
      imports: [ReadOnlyTable],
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

    it('should omit the caption when no options are provided', () => {
      render();

      expect(query('caption')).toBeNull();
    });

    it('should render the custom caption', () => {
      render({ options: { caption: translationKey('Order items') } });

      expect(query('caption')?.textContent?.trim()).toBe('Order items');
    });

    it('should omit the caption when the caption is invalid', () => {
      render({ options: { caption: 5 } });

      expect(query('caption')).toBeNull();
    });

    it('should render column headers from the UI schema column labels', () => {
      render();

      const headers = queryAll('thead th');
      expect(headers.map((header) => header.textContent?.trim())).toEqual([
        'Item',
        'Description',
        'Qty',
      ]);
      expect(headers.every((header) => header.getAttribute('scope') === 'col')).toBe(true);
    });

    it('should adapt columns to the UI schema definitions', () => {
      render({
        schema: {
          type: JsonSchemaType.Array,
          items: {
            type: JsonSchemaType.Object,
            properties: {
              name: { type: JsonSchemaType.String },
              price: { type: JsonSchemaType.Number },
            },
          },
        },
        options: {
          columns: [tableColumn('name', 'Name'), tableColumn('price', 'Price')],
        },
        rows: [{ name: 'Widget', price: 9.5 }],
      });

      expect(queryAll('thead th').map((header) => header.textContent?.trim())).toEqual([
        'Name',
        'Price',
      ]);
      expect(cellTexts(queryAll('tbody tr')[0])).toEqual(['Widget', '9.5']);
    });

    it('should render a row for every view data entry', () => {
      render();

      const rows = queryAll('tbody tr');
      expect(rows.map(cellTexts)).toEqual([
        ['Option 1', 'Sample value', '2'],
        ['Option 2', 'Sample value', '1'],
      ]);
    });

    it('should render no rows when view data is missing', () => {
      viewDataApi.hasProperty.mockReturnValue(false);
      const element: ControlElement = {
        elementType: ElementType.Control,
        controlId,
        controlSelector: ReadOnlyTable.controlSelector,
        options: { columns: defaultColumns },
      };
      fixture = TestBed.createComponent(ReadOnlyTable);
      fixture.componentRef.setInput('uiElement', element);
      fixture.detectChanges();

      expect(queryAll('tbody tr')).toEqual([]);
    });

    it('should mark the first cell as a row header and right align numeric columns', () => {
      render();

      expect(query('tbody tr th')?.getAttribute('scope')).toBe('row');
      expect(queryAll('thead th')[2].classList.contains('text-end')).toBe(true);
      expect(query('tbody tr td:last-child')?.classList.contains('text-end')).toBe(true);
    });

    it('should right align nullable numeric columns', () => {
      render({
        schema: {
          type: JsonSchemaType.Array,
          items: {
            type: JsonSchemaType.Object,
            properties: {
              name: { type: JsonSchemaType.String },
              qty: { type: [JsonSchemaType.Integer, JsonSchemaType.Null] },
            },
          },
        },
        options: {
          columns: [tableColumn('name', 'Name'), tableColumn('qty', 'Qty')],
        },
        rows: [{ name: 'Widget', qty: 2 }],
      });

      expect(queryAll('thead th')[1].classList.contains('text-end')).toBe(true);
      expect(query('tbody tr td:last-child')?.classList.contains('text-end')).toBe(true);
    });

    it('should throw when the schema defines no columns', () => {
      expect(() =>
        render({
          schema: {
            type: JsonSchemaType.Array,
            items: { type: JsonSchemaType.Object },
          },
        }),
      ).toThrow(JsonSchemaRendererDemoError);
      expect(() =>
        render({
          schema: {
            type: JsonSchemaType.Array,
            items: { type: JsonSchemaType.Object },
          },
        }),
      ).toThrow(
        '[json-schema-renderer-demo] read-only-table requires at least one column defined on the array item properties in the schema.',
      );
    });

    it('should throw when UI options define no columns', () => {
      expect(() => render({ options: { columns: [] } })).toThrow(JsonSchemaRendererDemoError);
      expect(() => render({ options: { columns: [] } })).toThrow(
        '[json-schema-renderer-demo] read-only-table requires at least one column defined in the UI schema options.',
      );
    });

    it('should throw when a column label is not translatable', () => {
      expect(() =>
        render({
          options: {
            columns: [tableColumn('item', 'Item'), { propertyId: 'qty', label: 'Qty' }],
          },
        }),
      ).toThrow(JsonSchemaRendererDemoError);
      expect(() =>
        render({
          options: {
            columns: [tableColumn('item', 'Item'), { propertyId: 'qty', label: 'Qty' }],
          },
        }),
      ).toThrow(
        '[json-schema-renderer-demo] Invalid table column definition for "qty": label must be a Translatable.',
      );
    });
  });

  describe('validateSchemaTypeCompatibility', () => {
    it('should accept an array of objects with supported property types', () => {
      expect(() => render()).not.toThrow();
    });

    it('should throw when the control schema is not an array', () => {
      expect(() =>
        render({
          schema: {
            type: JsonSchemaType.Object,
            properties: { item: { type: JsonSchemaType.String } },
          },
        }),
      ).toThrow(JsonSchemaRendererKitError);
    });

    it('should throw when array items are not objects', () => {
      expect(() =>
        render({
          schema: {
            type: JsonSchemaType.Array,
            items: { type: JsonSchemaType.String },
          },
        }),
      ).toThrow(JsonSchemaRendererDemoError);
    });

    it('should throw when a column has an unsupported type', () => {
      expect(() =>
        render({
          schema: {
            type: JsonSchemaType.Array,
            items: {
              type: JsonSchemaType.Object,
              properties: {
                item: { type: JsonSchemaType.String },
                tags: { type: JsonSchemaType.Array },
              },
            },
          },
          options: {
            columns: [tableColumn('item', 'Item'), tableColumn('tags', 'Tags')],
          },
        }),
      ).toThrow(JsonSchemaRendererDemoError);
    });
  });
});
