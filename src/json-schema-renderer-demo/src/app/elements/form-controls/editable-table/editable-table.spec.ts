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
  FormControlStatuses,
  FormDataApi,
  JsonSchemaType,
  LoggerApi,
  SchemaApi,
  SystemConfigurationApi,
  TranslatableType,
} from '@macrdona/json-schema-renderer-core';
import { Subject } from 'rxjs';
import { type Mocked, vi } from 'vitest';
import { ElementChange } from '@macrdona/json-schema-renderer-kit';
import { JsonSchemaRendererDemoError } from '../../../errors/json-schema-renderer-demo-error';
import { EditableTable } from './editable-table';

const itemsPropertySchema = {
  type: JsonSchemaType.Array,
  items: {
    type: JsonSchemaType.Object,
    properties: {
      item: { type: JsonSchemaType.String },
      quantity: { type: JsonSchemaType.Integer, default: 1 },
    },
  },
};

interface RowConfig {
  item?: string;
  quantity?: number;
  itemErrors?: CustomValidationError[];
  quantityErrors?: CustomValidationError[];
  itemInvalid?: boolean;
  quantityInvalid?: boolean;
}

describe('EditableTableTests', () => {
  let fixture: ComponentFixture<EditableTable>;
  let formDataApi: Mocked<FormDataApi>;
  let schemaApi: Mocked<SchemaApi>;
  let systemConfigurationApi: Mocked<SystemConfigurationApi>;
  let controlReadyApi: Mocked<ControlReadyApi>;
  let elementChangeApi: Mocked<ElementChangeApi>;
  let events$: Subject<unknown>;
  let elementChanges$: Subject<ElementChangeEvent>;
  let rows: Record<string, unknown>[];
  let invalidIds: Set<string>;
  let touchedIds: Set<string>;
  let errorsById: Map<string, CustomValidationError[]>;
  let logger: { warn: ReturnType<typeof vi.fn> };

  const controlId = 'items';

  const buildError = (type: string, translation: string): CustomValidationError =>
    new CustomValidationError(type, { type: TranslatableType.TranslationKey, translation });

  const translationKey = (translation: string) => ({
    type: TranslatableType.TranslationKey,
    translation,
  });

  const tableColumn = (propertyId: string, label: string) => ({
    propertyId,
    label: translationKey(label),
  });

  const defaultColumns = [tableColumn('item', 'Item'), tableColumn('quantity', 'Qty')];

  const cellId = (rowIndex: number, property: string): string =>
    `${controlId}.${rowIndex}.${property}`;

  const hiddenEvent = (conditionMet: boolean, bindingId = 1): ElementChangeEvent => ({
    controlId,
    watchedField: null,
    conditionMet,
    change: ElementChange.Hidden,
    correlationId: 'corr-1',
    bindingId,
  });

  const render = (
    config: {
      options?: Record<string, unknown>;
      rows?: RowConfig[];
      errors?: CustomValidationError[];
    } = {},
  ): void => {
    rows = (config.rows ?? []).map((row) => ({
      item: row.item ?? '',
      quantity: row.quantity ?? 1,
    }));
    invalidIds = new Set<string>();
    touchedIds = new Set<string>();
    errorsById = new Map<string, CustomValidationError[]>();
    (config.rows ?? []).forEach((row, index) => {
      if (row.itemErrors || row.itemInvalid) {
        invalidIds.add(cellId(index, 'item'));
        errorsById.set(cellId(index, 'item'), row.itemErrors ?? []);
      }
      if (row.quantityErrors || row.quantityInvalid) {
        invalidIds.add(cellId(index, 'quantity'));
        errorsById.set(cellId(index, 'quantity'), row.quantityErrors ?? []);
      }
    });
    formDataApi.getValue.mockImplementation(() => rows);
    formDataApi.hasControl.mockImplementation((id: string) => {
      if (id === controlId) {
        return true;
      }

      const match = /^items\.(\d+)\.(item|quantity)$/.exec(id);
      if (match === null) {
        return false;
      }

      return Number(match[1]) < rows.length;
    });
    formDataApi.isInvalid.mockImplementation((id: string) => invalidIds.has(id));
    formDataApi.isTouched.mockImplementation((id: string) => touchedIds.has(id));
    formDataApi.getErrors.mockImplementation((id: string) => errorsById.get(id) ?? []);
    const element: ControlElement = {
      elementType: ElementType.Control,
      controlId,
      controlSelector: EditableTable.controlSelector,
      options: { columns: defaultColumns, ...config.options },
    };
    fixture = TestBed.createComponent(EditableTable);
    fixture.componentRef.setInput('uiElement', element);
    fixture.detectChanges();

    if (config.errors) {
      formDataApi.getErrors.mockImplementation((id: string) =>
        id === controlId ? (config.errors ?? []) : (errorsById.get(id) ?? []),
      );
      formDataApi.isInvalid.mockImplementation(
        (id: string) => id === controlId || invalidIds.has(id),
      );
      formDataApi.isTouched.mockImplementation(
        (id: string) => id === controlId || touchedIds.has(id),
      );
      events$.next({ type: FormControlEventType.TouchedChange, touched: true });
      fixture.detectChanges();
    }
  };

  const query = <T extends Element>(selector: string): T | null =>
    (fixture.nativeElement as HTMLElement).querySelector<T>(selector);

  const queryAll = <T extends Element>(selector: string): T[] =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<T>(selector));

  const bodyRows = (): HTMLTableRowElement[] =>
    queryAll<HTMLTableRowElement>('tbody:not(.table-add) tr');

  const cellMessages = (inputId: string): (string | undefined)[] =>
    Array.from(
      query(`#${inputId}`)?.closest('td')?.querySelectorAll('.invalid-feedback > div') ?? [],
    ).map((node) => node.textContent?.trim());

  const click = (element: Element | null): void => {
    (element as HTMLElement).click();
    fixture.detectChanges();
  };

  const focus = (inputId: string): void => {
    query<HTMLInputElement>(`#${inputId}`)?.dispatchEvent(
      new FocusEvent('focus', { bubbles: true }),
    );
    fixture.detectChanges();
  };

  const blur = (inputId: string): void => {
    focus(inputId);
    query<HTMLInputElement>(`#${inputId}`)?.dispatchEvent(
      new FocusEvent('blur', { bubbles: true }),
    );
    fixture.detectChanges();
  };

  const typeInto = (inputId: string, value: string): void => {
    focus(inputId);
    const input = query<HTMLInputElement>(`#${inputId}`) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };

  beforeEach(async () => {
    events$ = new Subject<unknown>();
    elementChanges$ = new Subject<ElementChangeEvent>();
    rows = [];
    invalidIds = new Set<string>();
    touchedIds = new Set<string>();
    errorsById = new Map<string, CustomValidationError[]>();
    logger = { warn: vi.fn() };
    formDataApi = {
      hasControl: vi.fn().mockReturnValue(true),
      getValue: vi.fn().mockImplementation(() => rows),
      getErrors: vi.fn().mockReturnValue([]),
      isInvalid: vi.fn().mockReturnValue(false),
      isTouched: vi.fn().mockReturnValue(false),
      isDisabled: vi.fn().mockReturnValue(false),
      events: vi.fn().mockReturnValue(events$),
      addArrayValue: vi.fn().mockImplementation((_id: string, value: unknown) => {
        rows = [...rows, value as Record<string, unknown>];
        events$.next({ type: FormControlEventType.ValueChange, value: rows });
      }),
      removeArrayValue: vi.fn().mockImplementation((_id: string, index: number) => {
        rows = rows.filter((_, entryIndex) => entryIndex !== index);
        events$.next({ type: FormControlEventType.ValueChange, value: rows });
      }),
      updateValue: vi.fn().mockImplementation((id: string, value: unknown) => {
        const [, index, property] = id.split('.');
        rows = rows.map((row, entryIndex) =>
          entryIndex === Number(index) ? { ...row, [property as string]: value } : row,
        );
        events$.next({ type: FormControlEventType.ValueChange, value: rows });
      }),
      clearValue: vi.fn(),
      disable: vi.fn(),
      enable: vi.fn(),
      markAsDirty: vi.fn(),
      markAsUntouched: vi.fn().mockImplementation((id: string) => {
        touchedIds.delete(id);
      }),
      markAsTouched: vi.fn().mockImplementation((id: string) => {
        touchedIds.add(id);
      }),
    } as unknown as Mocked<FormDataApi>;
    schemaApi = {
      validateElementOptions: vi.fn(),
      getPropertySchema: vi.fn().mockReturnValue(itemsPropertySchema),
      getDataSchema: vi.fn().mockReturnValue(itemsPropertySchema),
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

    await TestBed.configureTestingModule({
      imports: [EditableTable],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: FormDataApi, useValue: formDataApi },
        { provide: SchemaApi, useValue: schemaApi },
        { provide: ControlReadyApi, useValue: controlReadyApi },
        { provide: SystemConfigurationApi, useValue: systemConfigurationApi },
        { provide: ElementChangeApi, useValue: elementChangeApi },
        {
          provide: LoggerApi,
          useValue: { debug: vi.fn(), error: vi.fn(), warn: logger.warn, trace: vi.fn() },
        },
      ],
    }).compileComponents();
  });

  describe('validateSchemaTypeCompatibility', () => {
    it('should accept an array of objects with supported property types', () => {
      expect(() => render()).not.toThrow();
    });

    it('should throw when array items are not objects', () => {
      schemaApi.getPropertySchema.mockReturnValue({
        type: JsonSchemaType.Array,
        items: { type: JsonSchemaType.String },
      });
      schemaApi.getDataSchema.mockReturnValue({
        type: JsonSchemaType.Array,
        items: { type: JsonSchemaType.String },
      });

      expect(() => render()).toThrow(JsonSchemaRendererDemoError);
    });

    it('should throw when array items are missing', () => {
      schemaApi.getPropertySchema.mockReturnValue({ type: JsonSchemaType.Array });
      schemaApi.getDataSchema.mockReturnValue({ type: JsonSchemaType.Array });

      expect(() => render()).toThrow(JsonSchemaRendererDemoError);
    });

    it('should throw when an object property has an unsupported type', () => {
      const unsupportedPropertySchema = {
        type: JsonSchemaType.Array,
        items: {
          type: JsonSchemaType.Object,
          properties: {
            item: { type: JsonSchemaType.String },
            tags: { type: JsonSchemaType.Array },
          },
        },
      };
      schemaApi.getPropertySchema.mockReturnValue(unsupportedPropertySchema);
      schemaApi.getDataSchema.mockReturnValue(unsupportedPropertySchema);

      expect(() =>
        render({
          options: {
            columns: [tableColumn('item', 'Item'), tableColumn('tags', 'Tags')],
          },
        }),
      ).toThrow(JsonSchemaRendererDemoError);
    });

    it('should accept schemas with unsupported properties that are not displayed', () => {
      const schemaWithExtraProperty = {
        type: JsonSchemaType.Array,
        items: {
          type: JsonSchemaType.Object,
          properties: {
            item: { type: JsonSchemaType.String },
            quantity: { type: JsonSchemaType.Integer },
            tags: { type: JsonSchemaType.Array },
          },
        },
      };
      schemaApi.getPropertySchema.mockReturnValue(schemaWithExtraProperty);
      schemaApi.getDataSchema.mockReturnValue(schemaWithExtraProperty);

      expect(() => render()).not.toThrow();
    });
  });

  describe('ngAfterViewInit', () => {
    it('should mark the control ready with the control id', () => {
      render();

      expect(controlReadyApi.markReady).toHaveBeenCalledWith(controlId);
    });
  });

  it('should omit the caption when no caption option is provided', () => {
    render();

    expect(query('caption')).toBeNull();
  });

  it('should render column headers from the UI schema column labels', () => {
    render();

    const headers = queryAll<HTMLTableCellElement>('thead th').map((header) =>
      header.textContent?.trim(),
    );

    expect(headers).toEqual(['Item', 'Qty', 'Actions']);
  });

  it('should throw when the schema defines no columns', () => {
    const emptyColumnsSchema = {
      type: JsonSchemaType.Array,
      items: { type: JsonSchemaType.Object },
    };
    schemaApi.getPropertySchema.mockReturnValue(emptyColumnsSchema);
    schemaApi.getDataSchema.mockReturnValue(emptyColumnsSchema);

    expect(() => render()).toThrow(JsonSchemaRendererDemoError);
    expect(() => render()).toThrow(
      '[json-schema-renderer-demo] editable-table requires at least one column defined on the array item properties in the schema.',
    );
  });

  it('should throw when UI options define no columns', () => {
    expect(() => render({ options: { columns: [] } })).toThrow(JsonSchemaRendererDemoError);
    expect(() => render({ options: { columns: [] } })).toThrow(
      '[json-schema-renderer-demo] editable-table requires at least one column defined in the UI schema options.',
    );
  });

  it('should adapt columns to the UI schema definitions and property schema types', () => {
    const adaptedSchema = {
      type: JsonSchemaType.Array,
      items: {
        type: JsonSchemaType.Object,
        properties: {
          name: { type: JsonSchemaType.String },
          price: { type: JsonSchemaType.Number },
          notes: { type: JsonSchemaType.String },
        },
      },
    };
    schemaApi.getPropertySchema.mockReturnValue(adaptedSchema);
    schemaApi.getDataSchema.mockReturnValue(adaptedSchema);
    rows = [{ name: 'Widget', price: 9.5, notes: 'Blue' }];
    formDataApi.getValue.mockImplementation(() => rows);
    formDataApi.hasControl.mockImplementation((id: string) => {
      if (id === controlId) {
        return true;
      }

      return /^items\.\d+\.(name|price|notes)$/.test(id);
    });
    const element: ControlElement = {
      elementType: ElementType.Control,
      controlId,
      controlSelector: EditableTable.controlSelector,
      options: {
        columns: [
          tableColumn('name', 'Name'),
          tableColumn('price', 'Price'),
          tableColumn('notes', 'Notes'),
        ],
      },
    };
    fixture = TestBed.createComponent(EditableTable);
    fixture.componentRef.setInput('uiElement', element);
    fixture.detectChanges();

    const headers = queryAll<HTMLTableCellElement>('thead th').map((header) =>
      header.textContent?.trim(),
    );

    expect(headers).toEqual(['Name', 'Price', 'Notes', 'Actions']);
    expect(query<HTMLInputElement>(`#${controlId}-name-0`)?.value).toBe('Widget');
    expect(query<HTMLInputElement>(`#${controlId}-price-0`)?.value).toBe('9.5');
    expect(query<HTMLInputElement>(`#${controlId}-price-0`)?.step).toBe('any');
    expect(query<HTMLInputElement>(`#${controlId}-notes-0`)?.value).toBe('Blue');
    expect(query(`#${controlId}-item-0`)).toBeNull();
  });

  it('should render decimal step, select, and boolean columns', () => {
    const mixedColumnsSchema = {
      type: JsonSchemaType.Array,
      items: {
        type: JsonSchemaType.Object,
        properties: {
          price: { type: JsonSchemaType.Number, multipleOf: 0.5 },
          supplier: { type: JsonSchemaType.String, enum: ['acme', 'globex'] },
          taxable: { type: JsonSchemaType.Boolean, default: false },
        },
        required: ['supplier'],
      },
    };
    schemaApi.getPropertySchema.mockReturnValue(mixedColumnsSchema);
    schemaApi.getDataSchema.mockReturnValue(mixedColumnsSchema);
    rows = [{ price: 12.5, supplier: 'acme', taxable: true }];
    formDataApi.getValue.mockImplementation(() => rows);
    formDataApi.hasControl.mockImplementation((id: string) => {
      if (id === controlId) {
        return true;
      }

      return /^items\.\d+\.(price|supplier|taxable)$/.test(id);
    });
    const element: ControlElement = {
      elementType: ElementType.Control,
      controlId,
      controlSelector: EditableTable.controlSelector,
      options: {
        columns: [
          tableColumn('price', 'Price'),
          tableColumn('supplier', 'Supplier'),
          tableColumn('taxable', 'Taxable'),
        ],
      },
    };
    fixture = TestBed.createComponent(EditableTable);
    fixture.componentRef.setInput('uiElement', element);
    fixture.detectChanges();

    const supplier = query<HTMLSelectElement>(`#${controlId}-supplier-0`);
    expect(query<HTMLInputElement>(`#${controlId}-price-0`)?.step).toBe('0.5');
    expect(query<HTMLInputElement>(`#${controlId}-price-0`)?.type).toBe('number');
    expect(supplier?.tagName).toBe('SELECT');
    expect(supplier?.value).toBe('acme');
    expect(Array.from(supplier?.options ?? []).map((option) => option.textContent?.trim())).toEqual(
      ['acme', 'globex'],
    );
    expect(query<HTMLInputElement>(`#${controlId}-taxable-0`)?.type).toBe('checkbox');
    expect(query<HTMLInputElement>(`#${controlId}-taxable-0`)?.checked).toBe(true);
  });

  it('should render the caption option when provided', () => {
    render({ options: { columns: defaultColumns, caption: translationKey('Order lines') } });

    expect(query('caption')?.textContent?.trim()).toBe('Order lines');
  });

  it('should render the default add row label when no addRowLabel option is provided', () => {
    render();

    expect(query('.btn-add-row')?.textContent?.trim()).toBe('Add row');
  });

  it('should translate the add row label using the current language', () => {
    systemConfigurationApi.getLanguageCode.mockReturnValue('es');
    render({
      options: {
        columns: defaultColumns,
        addRowLabel: {
          type: TranslatableType.TranslationObject,
          translation: { en: 'Add row', es: 'Agregar fila' },
        },
      },
    });

    expect(query('.btn-add-row')?.textContent?.trim()).toBe('Agregar fila');
  });

  it('should render one row per form array entry', () => {
    render({ rows: [{ item: 'Notebook', quantity: 3 }, { item: 'Pen' }] });

    expect(bodyRows().length).toBe(2);
  });

  it('should reflect row values in the cell inputs', () => {
    render({ rows: [{ item: 'Notebook', quantity: 3 }] });

    expect(query<HTMLInputElement>(`#${controlId}-item-0`)?.value).toBe('Notebook');
    expect(query<HTMLInputElement>(`#${controlId}-quantity-0`)?.value).toBe('3');
  });

  it('should link each cell input to a hidden label', () => {
    render({ rows: [{ item: 'Notebook' }] });

    const labels = queryAll<HTMLLabelElement>('label').map((label) => label.getAttribute('for'));

    expect(labels).toEqual([`${controlId}-item-0`, `${controlId}-quantity-0`]);
  });

  it('should write cell edits through the form data api', () => {
    render({ rows: [{ item: 'Notebook', quantity: 3 }] });
    const input = query<HTMLInputElement>(`#${controlId}-item-0`) as HTMLInputElement;

    input.value = 'Pen';
    input.dispatchEvent(new Event('input'));

    expect(formDataApi.markAsDirty).toHaveBeenCalledWith(`${controlId}.0.item`);
    expect(formDataApi.updateValue).toHaveBeenCalledWith(`${controlId}.0.item`, 'Pen');
  });

  it('should mark a cell as untouched on focus', () => {
    render({ rows: [{ item: 'Notebook', quantity: 3 }] });
    const input = query<HTMLInputElement>(`#${controlId}-item-0`) as HTMLInputElement;

    input.dispatchEvent(new Event('focus'));

    expect(formDataApi.markAsUntouched).toHaveBeenCalledWith(`${controlId}.0.item`, true);
  });

  it('should mark a cell as touched on blur', () => {
    render({ rows: [{ item: 'Notebook', quantity: 3 }] });
    const input = query<HTMLInputElement>(`#${controlId}-item-0`) as HTMLInputElement;

    input.dispatchEvent(new Event('blur'));

    expect(formDataApi.markAsTouched).toHaveBeenCalledWith(`${controlId}.0.item`, true);
  });

  it('should not render the table error when the control is valid', () => {
    render({ rows: [{ item: 'Notebook' }] });

    expect(query(`#${controlId}-error`)).toBeNull();
  });

  it('should render the table error container with every error message', () => {
    render({
      rows: [{ item: 'Notebook' }],
      errors: [
        buildError('minItems', 'Add at least two rows.'),
        buildError('maxItems', 'Too many rows.'),
      ],
    });

    const error = query(`#${controlId}-error`);
    const messages = queryAll(`#${controlId}-error > div`).map((node) => node.textContent?.trim());

    expect(error?.classList.contains('invalid-feedback')).toBe(true);
    expect(messages).toEqual(['Add at least two rows.', 'Too many rows.']);
  });

  it('should remove the table error when the control becomes valid', () => {
    render({ errors: [buildError('minItems', 'Add at least two rows.')] });

    formDataApi.isInvalid.mockReturnValue(false);
    formDataApi.getErrors.mockReturnValue([]);
    events$.next({ type: FormControlEventType.ValueChange, value: null });
    fixture.detectChanges();

    expect(query(`#${controlId}-error`)).toBeNull();
  });

  it('should render the table error when the array is empty', () => {
    render({ errors: [buildError('minItems', 'Add at least one row.')] });

    expect(query(`#${controlId}-error`)?.textContent?.trim()).toBe('Add at least one row.');
  });

  it('should mark the form array as touched when every cell is blurred', () => {
    render({ rows: [{ item: 'Notebook', quantity: 3 }] });

    focus(`${controlId}-item-0`);
    blur(`${controlId}-item-0`);

    expect(formDataApi.markAsTouched).toHaveBeenCalledWith(controlId, true);
  });

  it('should not mark the form array as touched while a cell is focused', () => {
    render({ rows: [{ item: 'Notebook', quantity: 3 }] });

    focus(`${controlId}-item-0`);
    focus(`${controlId}-quantity-0`);

    expect(formDataApi.markAsTouched).not.toHaveBeenCalledWith(controlId, true);
  });

  it('should mark every cell and the table as touched on form submit', () => {
    render({
      rows: [
        { item: 'Notebook', quantity: 3 },
        { item: 'Pen', quantity: 1 },
      ],
    });
    formDataApi.markAsTouched.mockClear();
    formDataApi.markAsUntouched.mockClear();

    events$.next({ type: FormControlEventType.FormSubmit });
    fixture.detectChanges();

    expect(formDataApi.markAsTouched).toHaveBeenCalledWith(`${controlId}.0.item`, true);
    expect(formDataApi.markAsTouched).toHaveBeenCalledWith(`${controlId}.0.quantity`, true);
    expect(formDataApi.markAsTouched).toHaveBeenCalledWith(`${controlId}.1.item`, true);
    expect(formDataApi.markAsTouched).toHaveBeenCalledWith(`${controlId}.1.quantity`, true);
    expect(formDataApi.markAsTouched).toHaveBeenCalledWith(controlId, true);
    expect(formDataApi.markAsUntouched).not.toHaveBeenCalled();
  });

  it('should mark cells as touched and warn on form submit when the table is hidden', () => {
    render({
      rows: [
        { item: 'Notebook', quantity: 3 },
        { item: 'Pen', quantity: 1 },
      ],
    });
    elementChanges$.next(hiddenEvent(true));
    formDataApi.markAsTouched.mockClear();
    formDataApi.markAsUntouched.mockClear();

    events$.next({ type: FormControlEventType.FormSubmit });
    fixture.detectChanges();

    expect(formDataApi.markAsTouched).toHaveBeenCalledWith(`${controlId}.0.item`, true);
    expect(formDataApi.markAsTouched).toHaveBeenCalledWith(`${controlId}.0.quantity`, true);
    expect(formDataApi.markAsTouched).toHaveBeenCalledWith(`${controlId}.1.item`, true);
    expect(formDataApi.markAsTouched).toHaveBeenCalledWith(`${controlId}.1.quantity`, true);
    expect(formDataApi.markAsTouched).toHaveBeenCalledWith(controlId, true);
    expect(logger.warn).toHaveBeenCalledWith('Control "items" is hidden on form submit.');
  });

  it('should hide table errors while a cell is focused', () => {
    render({
      rows: [{ item: 'Notebook', quantity: 3 }],
      errors: [buildError('minItems', 'Add at least two rows.')],
    });

    focus(`${controlId}-item-0`);

    expect(query(`#${controlId}-error`)).toBeNull();
  });

  it('should render table errors when the last focused cell blurs', () => {
    render({
      rows: [{ item: 'Notebook', quantity: 3 }],
      errors: [buildError('minItems', 'Add at least two rows.')],
    });
    focus(`${controlId}-item-0`);
    formDataApi.isInvalid.mockImplementation(
      (id: string) => id === controlId || invalidIds.has(id),
    );
    formDataApi.isTouched.mockImplementation(
      (id: string) => id === controlId || touchedIds.has(id),
    );

    blur(`${controlId}-item-0`);

    expect(query(`#${controlId}-error`)?.textContent?.trim()).toBe('Add at least two rows.');
  });

  it('should not render table errors after a value change while a cell is focused', () => {
    render({
      rows: [{ item: 'Notebook', quantity: 3 }],
      errors: [buildError('minItems', 'Add at least two rows.')],
    });
    focus(`${controlId}-item-0`);
    formDataApi.isInvalid.mockImplementation(
      (id: string) => id === controlId || invalidIds.has(id),
    );
    formDataApi.isTouched.mockImplementation(
      (id: string) => id === controlId || touchedIds.has(id),
    );

    events$.next({ type: FormControlEventType.ValueChange, value: rows });
    fixture.detectChanges();

    expect(query(`#${controlId}-error`)).toBeNull();
  });

  it('should render table errors after a value change when every cell is blurred', () => {
    render({ rows: [{ item: 'Notebook', quantity: 3 }] });
    formDataApi.getErrors.mockImplementation((id: string) =>
      id === controlId
        ? [buildError('minItems', 'Add at least two rows.')]
        : (errorsById.get(id) ?? []),
    );
    formDataApi.isInvalid.mockImplementation(
      (id: string) => id === controlId || invalidIds.has(id),
    );
    formDataApi.isTouched.mockImplementation(
      (id: string) => id === controlId || touchedIds.has(id),
    );

    events$.next({ type: FormControlEventType.ValueChange, value: rows });
    fixture.detectChanges();

    expect(query(`#${controlId}-error`)?.textContent?.trim()).toBe('Add at least two rows.');
  });

  it('should render table errors after a status change when every cell is blurred', () => {
    render({ rows: [{ item: 'Notebook', quantity: 3 }] });
    formDataApi.getErrors.mockImplementation((id: string) =>
      id === controlId
        ? [buildError('minItems', 'Add at least two rows.')]
        : (errorsById.get(id) ?? []),
    );
    formDataApi.isInvalid.mockImplementation(
      (id: string) => id === controlId || invalidIds.has(id),
    );
    formDataApi.isTouched.mockImplementation(
      (id: string) => id === controlId || touchedIds.has(id),
    );

    events$.next({ type: FormControlEventType.StatusChange, status: FormControlStatuses.Invalid });
    fixture.detectChanges();

    expect(query(`#${controlId}-error`)?.textContent?.trim()).toBe('Add at least two rows.');
  });

  it('should mark the form array as touched when a row is added and every cell is blurred', () => {
    render();

    click(query('.btn-add-row'));

    expect(formDataApi.markAsTouched).toHaveBeenCalledWith(controlId, true);
  });

  it('should mark the form array as touched when a row is removed and every cell is blurred', () => {
    render({ rows: [{ item: 'Notebook' }] });

    click(queryAll('button[aria-label="Remove row"]')[0]);

    expect(formDataApi.markAsTouched).toHaveBeenCalledWith(controlId, true);
  });

  it('should keep cell errors visible while table errors are hidden by cell focus', () => {
    render({
      rows: [{ item: '', itemErrors: [buildError('required', 'Item is required.')] }],
      errors: [buildError('minItems', 'Add at least two rows.')],
    });
    blur(`${controlId}-item-0`);
    focus(`${controlId}-quantity-0`);

    expect(query(`#${controlId}-item-0`)?.classList.contains('is-invalid')).toBe(true);
    expect(query(`#${controlId}-error`)).toBeNull();
  });

  it('should validate the element options against the options schema', () => {
    const options = { columns: defaultColumns, caption: translationKey('Order lines') };

    render({ options });

    expect(schemaApi.validateElementOptions).toHaveBeenCalledWith(
      ElementRegistryKind.FormControl,
      EditableTable.controlSelector,
      fixture.componentInstance.optionsSchema,
      options,
    );
  });

  it('should add an empty row through the form data api when the add button is clicked', () => {
    render();

    click(query('.btn-add-row'));

    expect(formDataApi.addArrayValue).toHaveBeenCalledWith(controlId, { item: '', quantity: 1 });
  });

  it('should render the added row when the add button is clicked', () => {
    render({ rows: [{ item: 'Notebook', quantity: 3 }] });

    click(query('.btn-add-row'));

    expect(bodyRows().length).toBe(2);
    expect(query<HTMLInputElement>(`#${controlId}-item-1`)?.value).toBe('');
    expect(query<HTMLInputElement>(`#${controlId}-quantity-1`)?.value).toBe('1');
  });

  it('should add a new row on every add button click', () => {
    render();

    click(query('.btn-add-row'));
    click(query('.btn-add-row'));
    click(query('.btn-add-row'));

    expect(formDataApi.addArrayValue).toHaveBeenCalledTimes(3);
    expect(bodyRows().length).toBe(3);
  });

  it('should remove the row at the clicked index through the form data api', () => {
    render({ rows: [{ item: 'Notebook' }, { item: 'Pen' }, { item: 'Ruler' }] });

    click(queryAll('button[aria-label="Remove row"]')[1]);

    expect(formDataApi.removeArrayValue).toHaveBeenCalledWith(controlId, 1);
  });

  it('should remove the row from the form array and stop rendering it', () => {
    render({ rows: [{ item: 'Notebook' }, { item: 'Pen' }, { item: 'Ruler' }] });

    click(queryAll('button[aria-label="Remove row"]')[1]);

    expect(rows.map((row) => row['item'])).toEqual(['Notebook', 'Ruler']);
    expect(bodyRows().length).toBe(2);
  });

  it('should render every remove button as a button type with an accessible name', () => {
    render({ rows: [{ item: 'Notebook' }, { item: 'Pen' }] });

    const buttons = queryAll<HTMLButtonElement>('button[aria-label="Remove row"]');

    expect(buttons.length).toBe(2);
    expect(buttons.every((button) => button.type === 'button')).toBe(true);
  });

  it('should not flag cells without errors', () => {
    render({ rows: [{ item: 'Notebook', quantity: 3 }] });
    blur(`${controlId}-item-0`);

    const inputs = queryAll<HTMLInputElement>('tbody:not(.table-add) input');

    expect(inputs.every((input) => input.classList.contains('is-invalid'))).toBe(false);
    expect(inputs.every((input) => input.hasAttribute('aria-invalid'))).toBe(false);
    expect(queryAll('td .invalid-feedback').length).toBe(0);
  });

  it('should not flag an invalid cell before it is blurred', () => {
    render({
      rows: [{ item: '', itemErrors: [buildError('required', 'Item is required.')] }],
    });

    expect(query(`#${controlId}-item-0`)?.classList.contains('is-invalid')).toBe(false);
    expect(queryAll('td .invalid-feedback').length).toBe(0);
  });

  it('should flag only the invalid item cell after it is blurred', () => {
    render({
      rows: [{ item: '', itemErrors: [buildError('required', 'Item is required.')] }],
    });

    blur(`${controlId}-item-0`);
    const item = query(`#${controlId}-item-0`);
    const quantity = query(`#${controlId}-quantity-0`);

    expect(item?.classList.contains('is-invalid')).toBe(true);
    expect(item?.getAttribute('aria-invalid')).toBe('true');
    expect(quantity?.classList.contains('is-invalid')).toBe(false);
    expect(quantity?.hasAttribute('aria-invalid')).toBe(false);
  });

  it('should flag only the invalid quantity cell after it is blurred', () => {
    render({
      rows: [
        {
          quantity: 0,
          quantityErrors: [buildError('minimum', 'Minimum is 1.')],
        },
      ],
    });

    blur(`${controlId}-quantity-0`);
    const item = query(`#${controlId}-item-0`);
    const quantity = query(`#${controlId}-quantity-0`);

    expect(quantity?.classList.contains('is-invalid')).toBe(true);
    expect(quantity?.getAttribute('aria-invalid')).toBe('true');
    expect(item?.classList.contains('is-invalid')).toBe(false);
  });

  it('should not flag other cells when one cell is blurred', () => {
    render({
      rows: [
        { itemErrors: [buildError('required', 'Item is required.')] },
        { itemErrors: [buildError('required', 'Item is required.')] },
      ],
    });

    blur(`${controlId}-item-0`);

    expect(query(`#${controlId}-item-0`)?.classList.contains('is-invalid')).toBe(true);
    expect(query(`#${controlId}-item-1`)?.classList.contains('is-invalid')).toBe(false);
    expect(query(`#${controlId}-quantity-0`)?.classList.contains('is-invalid')).toBe(false);
  });

  it('should flag only the row that has errors after it is blurred', () => {
    render({
      rows: [{ item: 'Notebook' }, { itemErrors: [buildError('required', 'Item is required.')] }],
    });

    blur(`${controlId}-item-1`);

    expect(query(`#${controlId}-item-0`)?.classList.contains('is-invalid')).toBe(false);
    expect(query(`#${controlId}-item-1`)?.classList.contains('is-invalid')).toBe(true);
  });

  it('should not flag a cell that is invalid without custom validation errors after it is blurred', () => {
    render({ rows: [{ itemInvalid: true }] });

    blur(`${controlId}-item-0`);

    expect(query(`#${controlId}-item-0`)?.classList.contains('is-invalid')).toBe(false);
  });

  it('should render every custom validation error message for a cell after it is blurred', () => {
    render({
      rows: [
        {
          itemErrors: [
            buildError('required', 'Item is required.'),
            buildError('minLength', 'Item is too short.'),
          ],
        },
      ],
    });

    blur(`${controlId}-item-0`);

    expect(cellMessages(`${controlId}-item-0`)).toEqual([
      'Item is required.',
      'Item is too short.',
    ]);
  });

  it('should render quantity errors inside the quantity cell after it is blurred', () => {
    render({
      rows: [
        {
          quantityErrors: [buildError('minimum', 'Minimum is 1.')],
        },
      ],
    });

    blur(`${controlId}-quantity-0`);

    expect(cellMessages(`${controlId}-quantity-0`)).toEqual(['Minimum is 1.']);
    expect(cellMessages(`${controlId}-item-0`)).toEqual([]);
  });

  it('should render errors independently for each cell after it is blurred', () => {
    render({
      rows: [
        { itemErrors: [buildError('required', 'Row one.')] },
        { itemErrors: [buildError('required', 'Row two.')] },
      ],
    });

    blur(`${controlId}-item-0`);
    blur(`${controlId}-item-1`);

    expect(cellMessages(`${controlId}-item-0`)).toEqual(['Row one.']);
    expect(cellMessages(`${controlId}-item-1`)).toEqual(['Row two.']);
  });

  it('should render no messages when the cell is invalid without custom errors after it is blurred', () => {
    render({ rows: [{ itemInvalid: true }] });

    blur(`${controlId}-item-0`);

    expect(cellMessages(`${controlId}-item-0`)).toEqual([]);
  });

  it('should clear cell errors while typing and not show them again until blur', () => {
    const required = buildError('required', 'Item is required.');
    render({ rows: [{ item: '', itemErrors: [required] }] });
    blur(`${controlId}-item-0`);

    expect(query(`#${controlId}-item-0`)?.classList.contains('is-invalid')).toBe(true);

    invalidIds.delete(cellId(0, 'item'));
    errorsById.delete(cellId(0, 'item'));
    typeInto(`${controlId}-item-0`, 'Notebook');

    expect(query(`#${controlId}-item-0`)?.classList.contains('is-invalid')).toBe(false);

    invalidIds.add(cellId(0, 'item'));
    errorsById.set(cellId(0, 'item'), [required]);
    typeInto(`${controlId}-item-0`, '');

    expect(query(`#${controlId}-item-0`)?.classList.contains('is-invalid')).toBe(false);

    blur(`${controlId}-item-0`);

    expect(query(`#${controlId}-item-0`)?.classList.contains('is-invalid')).toBe(true);
  });

  it('should not show cell errors when the table is touched without every cell touched', () => {
    render({
      rows: [{ itemErrors: [buildError('required', 'Item is required.')] }],
    });
    touchedIds.add(controlId);

    events$.next({});
    fixture.detectChanges();

    expect(query(`#${controlId}-item-0`)?.classList.contains('is-invalid')).toBe(false);
  });

  it('should flag invalid cells when the table and every cell are touched', () => {
    render({
      rows: [{ item: '', itemErrors: [buildError('required', 'Item is required.')] }],
    });
    touchedIds.add(controlId);
    touchedIds.add(cellId(0, 'item'));
    touchedIds.add(cellId(0, 'quantity'));

    events$.next({ type: FormControlEventType.TouchedChange, touched: true });
    fixture.detectChanges();

    expect(query(`#${controlId}-item-0`)?.classList.contains('is-invalid')).toBe(true);
    expect(cellMessages(`${controlId}-item-0`)).toEqual(['Item is required.']);
  });

  it('should keep error state independent for duplicate row values', () => {
    const required = buildError('required', 'Item is required.');
    render({
      rows: [{ item: 'Notebook' }, { item: 'Notebook', itemErrors: [required] }],
    });

    blur(`${controlId}-item-1`);

    expect(query(`#${controlId}-item-0`)?.classList.contains('is-invalid')).toBe(false);
    expect(query(`#${controlId}-item-1`)?.classList.contains('is-invalid')).toBe(true);
    expect(cellMessages(`${controlId}-item-1`)).toEqual(['Item is required.']);
  });

  it('should keep cell validation state aligned after an external row removal', () => {
    const required = buildError('required', 'Item is required.');
    render({
      rows: [{ item: 'Notebook' }, { item: '', itemErrors: [required] }],
    });

    blur(`${controlId}-item-1`);
    expect(query(`#${controlId}-item-1`)?.classList.contains('is-invalid')).toBe(true);

    rows = rows.filter((_, index) => index !== 0);
    invalidIds.delete(cellId(1, 'item'));
    invalidIds.add(cellId(0, 'item'));
    errorsById.delete(cellId(1, 'item'));
    errorsById.set(cellId(0, 'item'), [required]);
    if (touchedIds.has(cellId(1, 'item'))) {
      touchedIds.delete(cellId(1, 'item'));
      touchedIds.add(cellId(0, 'item'));
    }

    events$.next({ type: FormControlEventType.ValueChange, value: rows });
    fixture.detectChanges();

    expect(bodyRows().length).toBe(1);
    expect(query(`#${controlId}-item-0`)?.classList.contains('is-invalid')).toBe(true);
    expect(cellMessages(`${controlId}-item-0`)).toEqual(['Item is required.']);
  });

  it('should clear cell state when the array is cleared externally', () => {
    render({
      rows: [{ item: '', itemErrors: [buildError('required', 'Item is required.')] }],
    });
    blur(`${controlId}-item-0`);
    expect(query(`#${controlId}-item-0`)?.classList.contains('is-invalid')).toBe(true);

    rows = [];
    invalidIds.clear();
    touchedIds.clear();
    errorsById.clear();
    events$.next({ type: FormControlEventType.ValueChange, value: rows });
    fixture.detectChanges();

    expect(bodyRows().length).toBe(0);
    expect(query(`#${controlId}-item-0`)).toBeNull();
  });
});
