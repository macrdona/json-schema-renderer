import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  ControlReadyApi,
  ElementChangeApi,
  ElementChangeEvent,
  ElementType,
  FormDataApi,
  JsonSchema,
  JsonSchemaType,
  LayoutElement,
  LoggerApi,
  SchemaApi,
  SystemConfigurationApi,
  UiElementMap,
  UiSchema,
} from '@macrdona/json-schema-renderer-core';
import { Subject } from 'rxjs';
import { type Mocked, vi } from 'vitest';
import { AbstractKitFormControl, ElementChange } from '@macrdona/json-schema-renderer-kit';
import { RowLayout } from './row-layout';

const InstanceId = 'instance-1';

@Component({
  selector: 'test-hidden-control',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class HiddenControl extends AbstractKitFormControl {
  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    properties: {},
  };
}

describe('RowLayoutTests', () => {
  let fixture: ComponentFixture<RowLayout>;
  let schemaApi: Mocked<SchemaApi>;
  let systemConfigurationApi: Mocked<SystemConfigurationApi>;
  let elementChanges$: Subject<ElementChangeEvent>;
  let hiddenControls: Map<string, ComponentFixture<HiddenControl>>;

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
    let control = hiddenControls.get(elementId);
    if (control === undefined) {
      control = TestBed.createComponent(HiddenControl);
      control.componentRef.setInput('uiElement', {
        elementType: ElementType.Control,
        controlId: elementId,
        controlSelector: 'text-input',
      });
      control.detectChanges();
      hiddenControls.set(elementId, control);
    }

    elementChanges$.next({
      controlId: elementId,
      watchedField: null,
      conditionMet: true,
      change: ElementChange.Hidden,
      correlationId: 'corr-1',
      bindingId,
    });
  };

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
      getPropertySchema: vi.fn().mockReturnValue({ type: JsonSchemaType.String }),
    } as unknown as Mocked<SchemaApi>;
    systemConfigurationApi = {
      getInstanceId: vi.fn().mockReturnValue(InstanceId),
      getLanguageCode: vi.fn().mockReturnValue('en'),
    } as unknown as Mocked<SystemConfigurationApi>;
    elementChanges$ = new Subject<ElementChangeEvent>();
    hiddenControls = new Map();

    TestBed.overrideComponent(RowLayout, {
      remove: { imports: [UiElementMap] },
      add: { schemas: [NO_ERRORS_SCHEMA] },
    });
    await TestBed.configureTestingModule({
      imports: [RowLayout, HiddenControl],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: SchemaApi, useValue: schemaApi },
        { provide: SystemConfigurationApi, useValue: systemConfigurationApi },
        { provide: ControlReadyApi, useValue: { markReady: vi.fn() } },
        {
          provide: ElementChangeApi,
          useValue: { changes: vi.fn().mockReturnValue(elementChanges$) },
        },
        {
          provide: FormDataApi,
          useValue: {
            hasControl: vi.fn().mockReturnValue(true),
            getValue: vi.fn().mockReturnValue(null),
            getErrors: vi.fn().mockReturnValue([]),
            isTouched: vi.fn().mockReturnValue(false),
            isDisabled: vi.fn().mockReturnValue(false),
            events: vi.fn().mockReturnValue(new Subject()),
            disable: vi.fn(),
            enable: vi.fn(),
            markAsTouched: vi.fn(),
            markAsUntouched: vi.fn(),
          },
        },
        {
          provide: LoggerApi,
          useValue: { debug: vi.fn(), error: vi.fn(), warn: vi.fn(), trace: vi.fn() },
        },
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

  it('should hide a child column when that control is hidden', () => {
    render({}, [control('name'), control('email')]);

    emitHidden('name');
    fixture.detectChanges();

    const columns = queryAll('.jsr-row-layout > .col-12.col-md');
    expect((columns[0] as HTMLElement).hidden).toBe(true);
    expect((columns[1] as HTMLElement).hidden).toBe(false);
    expect((fixture.nativeElement as HTMLElement).hidden).toBe(false);
  });

  it('should hide the layout when every near child control is hidden', () => {
    render({}, [control('name'), control('email')]);

    emitHidden('name');
    emitHidden('email', 2);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).hidden).toBe(true);
    expect(queryAll('.col-12.col-md').length).toBe(2);
  });
});
