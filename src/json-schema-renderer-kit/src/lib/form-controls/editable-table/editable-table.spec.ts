import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormArray, FormControl, FormGroup, ValidationErrors } from '@angular/forms';
import {
  ControlElement,
  ControlReadyApi,
  CustomValidationError,
  ElementType,
  FormControlStatuses,
  FormDataApi,
  FormValidationErrorKey,
  SchemaApi,
  SystemConfigurationApi,
  TranslatableType,
} from '@macrdona/json-schema-renderer-core';
import { Subject } from 'rxjs';
import { type Mocked, vi } from 'vitest';
import { EditableTable } from './editable-table';

interface RowConfig {
  item?: string;
  quantity?: number;
  itemErrors?: ValidationErrors;
  quantityErrors?: ValidationErrors;
}

describe('EditableTableTests', () => {
  let fixture: ComponentFixture<EditableTable>;
  let formDataApi: Mocked<FormDataApi>;
  let schemaApi: Mocked<SchemaApi>;
  let systemConfigurationApi: Mocked<SystemConfigurationApi>;
  let controlReadyApi: Mocked<ControlReadyApi>;
  let statusChanges$: Subject<string>;

  const controlId = 'items';

  const buildError = (type: string, translation: string): CustomValidationError =>
    new CustomValidationError(type, { type: TranslatableType.TranslationKey, translation });

  const customErrors = (...errors: unknown[]): ValidationErrors => ({
    [FormValidationErrorKey.CustomValidationErrors]: errors,
  });

  const buildRow = (config: RowConfig): FormGroup => {
    const item = new FormControl(
      config.item ?? '',
      config.itemErrors ? () => config.itemErrors as ValidationErrors : null,
    );
    const quantity = new FormControl(
      config.quantity ?? 1,
      config.quantityErrors ? () => config.quantityErrors as ValidationErrors : null,
    );
    if (config.itemErrors) {
      item.markAsTouched();
    }
    if (config.quantityErrors) {
      quantity.markAsTouched();
    }
    return new FormGroup({ item, quantity });
  };

  const render = (
    config: {
      options?: Record<string, unknown>;
      rows?: RowConfig[];
      errors?: CustomValidationError[];
    } = {},
  ): FormArray => {
    const array = new FormArray((config.rows ?? []).map(buildRow));
    formDataApi.getForm.mockReturnValue(new FormGroup({ [controlId]: array }));
    formDataApi.addArrayValue.mockImplementation((_id, value) => {
      const row = value as { item: string; quantity: number };
      array.push(buildRow(row));
    });
    formDataApi.removeArrayValue.mockImplementation((_id, index) => {
      array.removeAt(index);
    });
    const element: ControlElement = {
      elementType: ElementType.Control,
      controlId,
      controlSelector: EditableTable.controlSelector,
      options: config.options,
    };
    fixture = TestBed.createComponent(EditableTable);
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
      imports: [EditableTable],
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

  it('should render the default caption when no caption option is provided', () => {
    render();

    expect(query('caption')?.textContent?.trim()).toBe('Sample rows. Edit any cell.');
  });

  it('should render the caption option when provided', () => {
    render({ options: { caption: 'Order lines' } });

    expect(query('caption')?.textContent?.trim()).toBe('Order lines');
  });

  it('should render one row per form array entry', () => {
    render({ rows: [{ item: 'Notebook', quantity: 3 }, { item: 'Pen' }] });

    expect(bodyRows().length).toBe(2);
  });

  it('should reflect row values in the cell inputs', () => {
    render({ rows: [{ item: 'Notebook', quantity: 3 }] });

    expect(query<HTMLInputElement>(`#${controlId}-item-0`)?.value).toBe('Notebook');
    expect(query<HTMLInputElement>(`#${controlId}-qty-0`)?.value).toBe('3');
  });

  it('should link each cell input to a hidden label', () => {
    render({ rows: [{ item: 'Notebook' }] });

    const labels = queryAll<HTMLLabelElement>('label').map((label) => label.getAttribute('for'));

    expect(labels).toEqual([`${controlId}-item-0`, `${controlId}-qty-0`]);
  });

  it('should write cell edits to the row controls', () => {
    const array = render({ rows: [{ item: 'Notebook', quantity: 3 }] });
    const input = query<HTMLInputElement>(`#${controlId}-item-0`) as HTMLInputElement;

    input.value = 'Pen';
    input.dispatchEvent(new Event('input'));

    expect(array.at(0).value).toEqual({ item: 'Pen', quantity: 3 });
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
    const array = render({ errors: [buildError('minItems', 'Add at least two rows.')] });

    array.setErrors(null);
    fixture.detectChanges();

    expect(query(`#${controlId}-error`)).toBeNull();
  });

  it('should validate the element options against the options schema', () => {
    const options = { caption: 'Order lines' };

    render({ options });

    expect(schemaApi.validateElementOptions).toHaveBeenCalledWith(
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
    expect(query<HTMLInputElement>(`#${controlId}-qty-1`)?.value).toBe('1');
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
    const array = render({ rows: [{ item: 'Notebook' }, { item: 'Pen' }, { item: 'Ruler' }] });

    click(queryAll('button[aria-label="Remove row"]')[1]);

    expect(array.value.map((row: { item: string }) => row.item)).toEqual(['Notebook', 'Ruler']);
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

    const inputs = queryAll<HTMLInputElement>('tbody:not(.table-add) input');

    expect(inputs.every((input) => input.classList.contains('is-invalid'))).toBe(false);
    expect(inputs.every((input) => input.hasAttribute('aria-invalid'))).toBe(false);
    expect(queryAll('td .invalid-feedback').length).toBe(0);
  });

  it('should flag only the invalid item cell', () => {
    render({
      rows: [{ item: '', itemErrors: customErrors(buildError('required', 'Item is required.')) }],
    });

    const item = query(`#${controlId}-item-0`);
    const quantity = query(`#${controlId}-qty-0`);

    expect(item?.classList.contains('is-invalid')).toBe(true);
    expect(item?.getAttribute('aria-invalid')).toBe('true');
    expect(quantity?.classList.contains('is-invalid')).toBe(false);
    expect(quantity?.hasAttribute('aria-invalid')).toBe(false);
  });

  it('should flag only the invalid quantity cell', () => {
    render({
      rows: [
        {
          quantity: 0,
          quantityErrors: customErrors(buildError('minimum', 'Minimum is 1.')),
        },
      ],
    });

    const item = query(`#${controlId}-item-0`);
    const quantity = query(`#${controlId}-qty-0`);

    expect(quantity?.classList.contains('is-invalid')).toBe(true);
    expect(quantity?.getAttribute('aria-invalid')).toBe('true');
    expect(item?.classList.contains('is-invalid')).toBe(false);
  });

  it('should flag only the row that has errors', () => {
    render({
      rows: [
        { item: 'Notebook' },
        { itemErrors: customErrors(buildError('required', 'Item is required.')) },
      ],
    });

    expect(query(`#${controlId}-item-0`)?.classList.contains('is-invalid')).toBe(false);
    expect(query(`#${controlId}-item-1`)?.classList.contains('is-invalid')).toBe(true);
  });

  it('should flag a cell whose errors are not custom validation errors', () => {
    render({ rows: [{ itemErrors: { required: true } }] });

    expect(query(`#${controlId}-item-0`)?.classList.contains('is-invalid')).toBe(true);
  });

  it('should render every custom validation error message for a cell', () => {
    render({
      rows: [
        {
          itemErrors: customErrors(
            buildError('required', 'Item is required.'),
            buildError('minLength', 'Item is too short.'),
          ),
        },
      ],
    });

    expect(cellMessages(`${controlId}-item-0`)).toEqual([
      'Item is required.',
      'Item is too short.',
    ]);
  });

  it('should render quantity errors inside the quantity cell', () => {
    render({
      rows: [
        {
          quantityErrors: customErrors(buildError('minimum', 'Minimum is 1.')),
        },
      ],
    });

    expect(cellMessages(`${controlId}-qty-0`)).toEqual(['Minimum is 1.']);
    expect(cellMessages(`${controlId}-item-0`)).toEqual([]);
  });

  it('should render errors independently for each row', () => {
    render({
      rows: [
        { itemErrors: customErrors(buildError('required', 'Row one.')) },
        { itemErrors: customErrors(buildError('required', 'Row two.')) },
      ],
    });

    expect(cellMessages(`${controlId}-item-0`)).toEqual(['Row one.']);
    expect(cellMessages(`${controlId}-item-1`)).toEqual(['Row two.']);
  });

  it('should ignore entries that are not custom validation error instances', () => {
    render({
      rows: [
        {
          itemErrors: customErrors(
            { type: 'plain', message: { translation: 'Plain object.' } },
            buildError('required', 'Item is required.'),
          ),
        },
      ],
    });

    expect(cellMessages(`${controlId}-item-0`)).toEqual(['Item is required.']);
  });

  test.each([
    { label: 'a string', value: 'oops' },
    { label: 'an object', value: { type: 'required' } },
    { label: 'null', value: null },
  ])('should render no messages when the custom errors value is $label', ({ value }) => {
    render({
      rows: [{ itemErrors: { [FormValidationErrorKey.CustomValidationErrors]: value } }],
    });

    expect(cellMessages(`${controlId}-item-0`)).toEqual([]);
  });

  it('should render no messages when the cell errors use another key', () => {
    render({ rows: [{ itemErrors: { required: true } }] });

    expect(cellMessages(`${controlId}-item-0`)).toEqual([]);
  });
});
