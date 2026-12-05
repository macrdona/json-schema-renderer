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
import { ElementChange } from '@macrdona/json-schema-renderer-kit';
import { ElementChangeStateService } from '../../../../../../json-schema-renderer-kit/src/lib/domain/services';
import { ColumnLayout } from './column-layout';

const InstanceId = 'instance-1';

describe('ColumnLayoutTests', () => {
  let fixture: ComponentFixture<ColumnLayout>;
  let schemaApi: Mocked<SchemaApi>;
  let systemConfigurationApi: Mocked<SystemConfigurationApi>;
  let elementChangeStateService: ElementChangeStateService;

  const paragraph = (text: string): UiSchema => ({
    elementType: ElementType.Content,
    contentSelector: 'paragraph',
    options: { text },
  });

  const control = (controlId: string): UiSchema => ({
    elementType: ElementType.Control,
    controlId,
    controlSelector: 'text-input',
  });

  const emitHidden = (elementId: string, bindingId = 1): void => {
    elementChangeStateService.emit(InstanceId, elementId, [
      { bindingId, change: ElementChange.Hidden },
    ]);
  };

  const emitShown = (elementId: string): void => {
    elementChangeStateService.emit(InstanceId, elementId, []);
  };

  const render = (options?: Record<string, unknown>, elements: UiSchema[] = []): void => {
    const element: LayoutElement = {
      elementType: ElementType.Layout,
      layoutSelector: ColumnLayout.layoutSelector,
      elements,
      options,
    };
    fixture = TestBed.createComponent(ColumnLayout);
    fixture.componentRef.setInput('uiElement', element);
    fixture.detectChanges();
  };

  const query = <T extends Element>(selector: string): T | null =>
    (fixture.nativeElement as HTMLElement).querySelector<T>(selector);

  const queryAll = (selector: string): Element[] =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll(selector));

  const gapClasses = (): string[] =>
    Array.from(query('.jsr-column-layout')?.classList ?? []).filter((name) =>
      name.startsWith('gap-'),
    );

  beforeEach(async () => {
    schemaApi = {
      validateElementOptions: vi.fn(),
    } as unknown as Mocked<SchemaApi>;
    systemConfigurationApi = {
      getInstanceId: vi.fn().mockReturnValue(InstanceId),
      getLanguageCode: vi.fn().mockReturnValue('en'),
    } as unknown as Mocked<SystemConfigurationApi>;

    TestBed.overrideComponent(ColumnLayout, {
      remove: { imports: [UiElementMap] },
      add: { schemas: [NO_ERRORS_SCHEMA] },
    });
    await TestBed.configureTestingModule({
      imports: [ColumnLayout],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: SchemaApi, useValue: schemaApi },
        { provide: SystemConfigurationApi, useValue: systemConfigurationApi },
      ],
    }).compileComponents();

    elementChangeStateService = TestBed.inject(ElementChangeStateService);
  });

  it('should render a flex column container with the default gap', () => {
    render();

    const container = query('.jsr-column-layout');
    expect(container?.classList.contains('d-flex')).toBe(true);
    expect(container?.classList.contains('flex-column')).toBe(true);
    expect(gapClasses()).toEqual(['gap-3']);
  });

  test.each([0, 1, 2, 3, 4, 5])('should apply the gap-%i class', (gap) => {
    render({ gap });

    expect(gapClasses()).toEqual([`gap-${gap}`]);
  });

  test.each([
    { gap: 6, expected: 'gap-6' },
    { gap: 99, expected: 'gap-99' },
    { gap: -1, expected: 'gap--1' },
  ])('should pin the out of range gap $gap as $expected', ({ gap, expected }) => {
    render({ gap });

    expect(gapClasses()).toEqual([expected]);
  });

  test.each([
    { name: 'a fractional gap', gap: 2.5 },
    { name: 'a string gap', gap: '2' },
    { name: 'a null gap', gap: null },
    { name: 'a NaN gap', gap: Number.NaN },
  ])('should fall back to the default gap for $name', ({ gap }) => {
    render({ gap });

    expect(gapClasses()).toEqual(['gap-3']);
  });

  it('should render no children when there are no elements', () => {
    render({}, []);

    expect(queryAll('ui-element-map').length).toBe(0);
  });

  it('should render a child for every element', () => {
    render({}, [paragraph('one'), paragraph('two'), paragraph('three')]);

    expect(queryAll('.jsr-column-layout > ui-element-map').length).toBe(3);
  });

  it('should not wrap children in grid columns', () => {
    render({}, [paragraph('one')]);

    expect(queryAll('.col-12').length).toBe(0);
  });

  it('should hide a child control wrapper when that control is hidden', () => {
    render({}, [control('name'), control('email')]);

    emitHidden('name');
    fixture.detectChanges();

    const children = queryAll('.jsr-column-layout > ui-element-map');
    expect((children[0] as HTMLElement).hidden).toBe(true);
    expect((children[1] as HTMLElement).hidden).toBe(false);
    expect((fixture.nativeElement as HTMLElement).hidden).toBe(false);
  });

  it('should hide the layout when every near child control is hidden', () => {
    render({}, [control('name'), control('email')]);

    emitHidden('name');
    emitHidden('email', 2);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).hidden).toBe(true);
    expect(queryAll('ui-element-map').length).toBe(2);
  });

  it('should hide the layout when every hideable child is hidden even if content is present', () => {
    render({}, [paragraph('Stay'), control('name')]);

    emitHidden('name');
    fixture.detectChanges();

    const children = queryAll('.jsr-column-layout > ui-element-map');
    expect((fixture.nativeElement as HTMLElement).hidden).toBe(true);
    expect((children[0] as HTMLElement).hidden).toBe(false);
    expect((children[1] as HTMLElement).hidden).toBe(true);
  });

  it('should show the layout when a hidden child control is shown again', () => {
    render({}, [control('name')]);

    emitHidden('name');
    emitShown('name');
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).hidden).toBe(false);
  });
});
