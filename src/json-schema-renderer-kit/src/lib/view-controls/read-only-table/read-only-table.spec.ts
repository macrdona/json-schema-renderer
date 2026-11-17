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
import { ReadOnlyTable } from './read-only-table';

describe('ReadOnlyTableTests', () => {
  let fixture: ComponentFixture<ReadOnlyTable>;
  let schemaApi: Mocked<SchemaApi>;
  let controlReadyApi: Mocked<ControlReadyApi>;
  let viewDataApi: Mocked<ViewDataApi>;
  let systemConfigurationApi: Mocked<SystemConfigurationApi>;

  const controlId = 'table';

  const render = (options?: Record<string, unknown>): void => {
    const element: ControlElement = {
      elementType: ElementType.Control,
      controlId,
      controlSelector: ReadOnlyTable.controlSelector,
      options,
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
    } as unknown as Mocked<SchemaApi>;
    controlReadyApi = {
      markReady: vi.fn(),
    } as unknown as Mocked<ControlReadyApi>;
    viewDataApi = {} as unknown as Mocked<ViewDataApi>;
    systemConfigurationApi = {
      getLanguageCode: vi.fn().mockReturnValue('en'),
    } as unknown as Mocked<SystemConfigurationApi>;

    await TestBed.configureTestingModule({
      imports: [ReadOnlyTable],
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

    it('should render the default caption when no options are provided', () => {
      render();

      expect(query('caption')?.textContent?.trim()).toBe('Sample rows.');
    });

    it('should render the custom caption', () => {
      render({ caption: 'Order items' });

      expect(query('caption')?.textContent?.trim()).toBe('Order items');
    });

    it('should render an empty caption when the caption is an empty string', () => {
      render({ caption: '' });

      expect(query('caption')?.textContent?.trim()).toBe('');
    });

    test.each([{ caption: 5 }, { caption: null }, { caption: ['a'] }])(
      'should fall back to the default caption for $caption',
      ({ caption }) => {
        render({ caption });

        expect(query('caption')?.textContent?.trim()).toBe('Sample rows.');
      },
    );

    it('should render the column headers', () => {
      render();

      const headers = queryAll('thead th');
      expect(headers.map((header) => header.textContent?.trim())).toEqual([
        'Item',
        'Description',
        'Qty',
      ]);
      expect(headers.every((header) => header.getAttribute('scope') === 'col')).toBe(true);
    });

    it('should render a row for every sample entry', () => {
      render();

      const rows = queryAll('tbody tr');
      expect(rows.map(cellTexts)).toEqual([
        ['Option 1', 'Sample value', '2'],
        ['Option 2', 'Sample value', '1'],
      ]);
    });

    it('should mark the row names as row headers and right align the quantity', () => {
      render();

      expect(query('tbody tr th')?.getAttribute('scope')).toBe('row');
      expect(query('tbody tr td:last-child')?.classList.contains('text-end')).toBe(true);
    });
  });
});
