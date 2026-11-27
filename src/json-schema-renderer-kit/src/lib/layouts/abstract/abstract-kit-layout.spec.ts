import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  ElementType,
  JsonSchema,
  JsonSchemaType,
  LayoutElement,
  SchemaApi,
  SystemConfigurationApi,
  UiSchema,
} from '@macrdona/json-schema-renderer-core';
import { type Mocked, vi } from 'vitest';
import { ElementChange } from '../../constants';
import { ElementChangeStateEntry } from '../../domain/models';
import { ElementChangeStateService } from '../../domain/services';
import { AbstractKitLayout } from './abstract-kit-layout';

const InstanceId = 'instance-1';
const OtherInstanceId = 'instance-2';

@Component({
  selector: 'test-kit-layout',
  template: `
    @for (element of uiElement().elements; track $index) {
      <div class="child" [hidden]="isChildHidden($index)">
        @if (element.elementType === layoutElementType) {
          <test-kit-layout [uiElement]="asLayoutElement(element)" />
        }
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[hidden]': 'isHidden()',
  },
})
class TestKitLayout extends AbstractKitLayout {
  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    properties: {},
  };
  protected readonly layoutElementType = ElementType.Layout;

  protected asLayoutElement(element: UiSchema): LayoutElement {
    return element as LayoutElement;
  }
}

describe('AbstractKitLayoutTests', () => {
  let fixture: ComponentFixture<TestKitLayout>;
  let schemaApi: Mocked<SchemaApi>;
  let systemConfigurationApi: Mocked<SystemConfigurationApi>;
  let elementChangeStateService: ElementChangeStateService;

  const control = (controlId: string): UiSchema => ({
    elementType: ElementType.Control,
    controlId,
    controlSelector: 'text-input',
  });

  const content = (): UiSchema => ({
    elementType: ElementType.Content,
    contentSelector: 'paragraph',
  });

  const layout = (elements: UiSchema[] = []): LayoutElement => ({
    elementType: ElementType.Layout,
    layoutSelector: 'column-layout',
    elements,
  });

  const hiddenEntries = (...bindingIds: readonly number[]): readonly ElementChangeStateEntry[] =>
    bindingIds.map((bindingId) => ({ bindingId, change: ElementChange.Hidden }));

  const emit = (
    elementId: string,
    entries: readonly ElementChangeStateEntry[],
    instanceId = InstanceId,
  ): void => {
    elementChangeStateService.emit(instanceId, elementId, entries);
  };

  const render = (elements: UiSchema[] = []): void => {
    fixture = TestBed.createComponent(TestKitLayout);
    fixture.componentRef.setInput('uiElement', layout(elements));
    fixture.detectChanges();
  };

  const host = (): HTMLElement => fixture.nativeElement as HTMLElement;

  const children = (): HTMLElement[] => Array.from(host().querySelectorAll(':scope > .child'));

  beforeEach(async () => {
    schemaApi = {
      validateElementOptions: vi.fn(),
    } as unknown as Mocked<SchemaApi>;
    systemConfigurationApi = {
      getInstanceId: vi.fn().mockReturnValue(InstanceId),
      getLanguageCode: vi.fn().mockReturnValue('en'),
    } as unknown as Mocked<SystemConfigurationApi>;

    await TestBed.configureTestingModule({
      imports: [TestKitLayout],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: SchemaApi, useValue: schemaApi },
        { provide: SystemConfigurationApi, useValue: systemConfigurationApi },
      ],
    }).compileComponents();

    elementChangeStateService = TestBed.inject(ElementChangeStateService);
  });

  describe('isChildHidden', () => {
    it('should return false for content children', () => {
      render([content(), control('name')]);

      emit('name', hiddenEntries(1));
      fixture.detectChanges();

      expect(children()[0]?.hidden).toBe(false);
      expect(children()[1]?.hidden).toBe(true);
    });

    it('should hide a child control when the condition is met', () => {
      render([control('name')]);

      emit('name', hiddenEntries(1));
      fixture.detectChanges();

      expect(children()[0]?.hidden).toBe(true);
    });

    it('should keep a child control hidden while another binding still hides it', () => {
      render([control('name')]);

      emit('name', hiddenEntries(1, 2));
      emit('name', hiddenEntries(2));
      fixture.detectChanges();

      expect(children()[0]?.hidden).toBe(true);
    });

    it('should show a child control when every hidden binding is cleared', () => {
      render([control('name')]);

      emit('name', hiddenEntries(1));
      emit('name', []);
      fixture.detectChanges();

      expect(children()[0]?.hidden).toBe(false);
    });

    it('should hide a nested layout when every near child of that layout is hidden', () => {
      render([layout([control('inner')])]);

      emit('inner', hiddenEntries(1));
      fixture.detectChanges();

      expect(children()[0]?.hidden).toBe(true);
    });

    it('should hide a nested layout that contains content when every near child control is hidden', () => {
      render([layout([content(), control('inner')])]);

      emit('inner', hiddenEntries(1));
      fixture.detectChanges();

      expect(children()[0]?.hidden).toBe(true);
    });

    it('should hide a nested layout when its first control is nested through multiple layouts', () => {
      render([layout([layout([control('deep')])])]);

      emit('deep', hiddenEntries(1));
      fixture.detectChanges();

      expect(children()[0]?.hidden).toBe(true);
    });

    it('should keep a nested layout visible when a sibling control is still visible', () => {
      render([layout([control('first'), layout([control('deeper')])])]);

      emit('deeper', hiddenEntries(1));
      fixture.detectChanges();

      expect(children()[0]?.hidden).toBe(false);
    });

    it('should hide a nested layout that holds both a control and a nested layout when every descendant control is hidden', () => {
      render([layout([control('first'), layout([control('deeper')])])]);

      emit('first', hiddenEntries(1));
      emit('deeper', hiddenEntries(2));
      fixture.detectChanges();

      expect(children()[0]?.hidden).toBe(true);
    });

    it('should ignore state from a different form or view instance', () => {
      render([control('name')]);

      emit('name', hiddenEntries(1), OtherInstanceId);
      fixture.detectChanges();

      expect(children()[0]?.hidden).toBe(false);
    });
  });

  describe('isHidden', () => {
    it('should not hide an empty layout', () => {
      render([]);

      expect(host().hidden).toBe(false);
    });

    it('should hide the layout when every hideable child is hidden even if content is present', () => {
      render([content(), control('name')]);

      emit('name', hiddenEntries(1));
      fixture.detectChanges();

      expect(host().hidden).toBe(true);
      expect(children()[0]?.hidden).toBe(false);
    });

    it('should not hide a layout that contains only content', () => {
      render([content()]);

      expect(host().hidden).toBe(false);
    });

    it('should keep the layout visible when a near child control is still visible', () => {
      render([control('name'), control('email')]);

      emit('name', hiddenEntries(1));
      fixture.detectChanges();

      expect(host().hidden).toBe(false);
    });

    it('should hide the layout when every near child control is hidden', () => {
      render([control('name'), control('email')]);

      emit('name', hiddenEntries(1));
      emit('email', hiddenEntries(2));
      fixture.detectChanges();

      expect(host().hidden).toBe(true);
    });

    it('should hide the layout when every near child control and nested layout is hidden', () => {
      render([control('name'), layout([control('inner')])]);

      emit('name', hiddenEntries(1));
      emit('inner', hiddenEntries(2));
      fixture.detectChanges();

      expect(host().hidden).toBe(true);
    });

    it('should hide the layout when a nested layout first control is nested through multiple layouts', () => {
      render([layout([layout([control('deep')])])]);

      emit('deep', hiddenEntries(1));
      fixture.detectChanges();

      expect(host().hidden).toBe(true);
    });

    it('should keep the layout visible when a nested layout has not reported hidden', () => {
      render([control('name'), layout([control('inner')])]);

      emit('name', hiddenEntries(1));
      fixture.detectChanges();

      expect(host().hidden).toBe(false);
    });

    it('should hide the layout when every descendant control is hidden through mixed nested layouts', () => {
      render([layout([control('first'), layout([control('deeper')])])]);

      emit('first', hiddenEntries(1));
      emit('deeper', hiddenEntries(2));
      fixture.detectChanges();

      expect(host().hidden).toBe(true);
    });

    it('should show the layout when a nested layout is removed after it was hidden', () => {
      render([layout([control('inner')])]);

      emit('inner', hiddenEntries(1));
      fixture.detectChanges();
      fixture.componentRef.setInput('uiElement', layout([control('name')]));
      fixture.detectChanges();

      expect(host().hidden).toBe(false);
    });
  });
});
