import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  ElementType,
  LayoutElement,
  SchemaApi,
  SystemConfigurationApi,
  UiElementMap,
  UiSchema,
} from '@macrdona/json-schema-renderer-core';
import { type Mocked, vi } from 'vitest';
import { RowLayout } from './row-layout';

describe('RowLayoutTests', () => {
  let fixture: ComponentFixture<RowLayout>;
  let schemaApi: Mocked<SchemaApi>;
  let systemConfigurationApi: Mocked<SystemConfigurationApi>;

  const paragraph = (text: string): UiSchema => ({
    elementType: ElementType.Content,
    contentSelector: 'paragraph',
    options: { text },
  });

  const render = (options?: Record<string, unknown>, elements: UiSchema[] = []): void => {
    const element: LayoutElement = {
      elementType: ElementType.Layout,
      layoutSelector: RowLayout.layoutSelector,
      elements,
      options,
    };
    fixture = TestBed.createComponent(RowLayout);
    fixture.componentRef.setInput('uiElement', element);
    fixture.detectChanges();
  };

  const query = <T extends Element>(selector: string): T | null =>
    (fixture.nativeElement as HTMLElement).querySelector<T>(selector);

  const queryAll = (selector: string): Element[] =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll(selector));

  const gutterClasses = (): string[] =>
    Array.from(query('.jsr-row-layout')?.classList ?? []).filter((name) => /^g-/.test(name));

  beforeEach(async () => {
    schemaApi = {
      validateElementOptions: vi.fn(),
    } as unknown as Mocked<SchemaApi>;
    systemConfigurationApi = {
      getLanguageCode: vi.fn().mockReturnValue('en'),
    } as unknown as Mocked<SystemConfigurationApi>;

    TestBed.overrideComponent(RowLayout, {
      remove: { imports: [UiElementMap] },
      add: { schemas: [NO_ERRORS_SCHEMA] },
    });
    await TestBed.configureTestingModule({
      imports: [RowLayout],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: SchemaApi, useValue: schemaApi },
        { provide: SystemConfigurationApi, useValue: systemConfigurationApi },
      ],
    }).compileComponents();
  });

  it('should render a bootstrap row with the default gutter', () => {
    render();

    expect(query('.jsr-row-layout')?.classList.contains('row')).toBe(true);
    expect(gutterClasses()).toEqual(['g-3']);
  });

  test.each([0, 1, 2, 3, 4, 5])('should apply the g-%i class', (gutter) => {
    render({ gutter });

    expect(gutterClasses()).toEqual([`g-${gutter}`]);
  });

  test.each([
    { gutter: 6, expected: 'g-6' },
    { gutter: 99, expected: 'g-99' },
    { gutter: -1, expected: 'g--1' },
  ])('should pin the out of range gutter $gutter as $expected', ({ gutter, expected }) => {
    render({ gutter });

    expect(gutterClasses()).toEqual([expected]);
  });

  test.each([
    { name: 'a fractional gutter', gutter: 2.5 },
    { name: 'a string gutter', gutter: '2' },
    { name: 'a null gutter', gutter: null },
    { name: 'a NaN gutter', gutter: Number.NaN },
  ])('should fall back to the default gutter for $name', ({ gutter }) => {
    render({ gutter });

    expect(gutterClasses()).toEqual(['g-3']);
  });

  it('should render no columns when there are no elements', () => {
    render({}, []);

    expect(queryAll('.col-12').length).toBe(0);
    expect(queryAll('ui-element-map').length).toBe(0);
  });

  it('should wrap every element in a responsive column', () => {
    render({}, [paragraph('one'), paragraph('two'), paragraph('three')]);

    expect(queryAll('.jsr-row-layout > .col-12.col-md').length).toBe(3);
    expect(queryAll('.col-12.col-md > ui-element-map').length).toBe(3);
  });
});
