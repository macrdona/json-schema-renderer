import { ChangeDetectionStrategy, Component, input, NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { type Mocked, vi } from 'vitest';
import { ElementType, LayoutElement } from '../../../domain/models';
import { ElementRegistryService } from '../../services/element-registry-service/element-registry-service';
import { UiLayoutMap } from './ui-layout-map';

@Component({
  selector: 'test-layout',
  template: '<div data-testid="layout">{{ uiElement().layoutSelector }}</div>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class TestLayout {
  readonly uiElement = input.required<LayoutElement>();
}

@Component({
  selector: 'test-other-layout',
  template: '<div data-testid="other-layout">other</div>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class TestOtherLayout {
  readonly uiElement = input.required<LayoutElement>();
}

describe('UiLayoutMapTests', () => {
  let fixture: ComponentFixture<UiLayoutMap>;
  let elementRegistry: Mocked<ElementRegistryService>;

  beforeEach(async () => {
    elementRegistry = {
      getLayout: vi.fn().mockReturnValue(TestLayout),
      getContent: vi.fn(),
      getFormControl: vi.fn(),
      getViewControl: vi.fn(),
    } as unknown as Mocked<ElementRegistryService>;

    await TestBed.configureTestingModule({
      imports: [UiLayoutMap],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [{ provide: ElementRegistryService, useValue: elementRegistry }],
    }).compileComponents();

    fixture = TestBed.createComponent(UiLayoutMap);
  });

  describe('uiElement', () => {
    it('should resolve the layout component with the layout selector', () => {
      const uiElement: LayoutElement = {
        elementType: ElementType.Layout,
        layoutSelector: 'column-layout',
        elements: [],
      };

      fixture.componentRef.setInput('uiElement', uiElement);
      fixture.detectChanges();

      expect(elementRegistry.getLayout).toHaveBeenCalledWith('column-layout');
      expect(elementRegistry.getContent).not.toHaveBeenCalled();
      expect(elementRegistry.getFormControl).not.toHaveBeenCalled();
      expect(elementRegistry.getViewControl).not.toHaveBeenCalled();
    });

    it('should render the resolved component and pass the element as input', () => {
      const uiElement: LayoutElement = {
        elementType: ElementType.Layout,
        layoutSelector: 'column-layout',
        elements: [],
      };

      fixture.componentRef.setInput('uiElement', uiElement);
      fixture.detectChanges();

      const rendered = fixture.debugElement.query(By.directive(TestLayout));
      expect(rendered).toBeTruthy();
      expect(rendered.componentInstance.uiElement()).toBe(uiElement);
      expect(rendered.nativeElement.textContent).toBe('column-layout');
    });

    it('should render the component returned for the new selector when the element changes', () => {
      elementRegistry.getLayout.mockImplementation(
        (selector: string) =>
          (selector === 'column-layout' ? TestLayout : TestOtherLayout) as never,
      );
      fixture.componentRef.setInput('uiElement', {
        elementType: ElementType.Layout,
        layoutSelector: 'column-layout',
        elements: [],
      });
      fixture.detectChanges();

      fixture.componentRef.setInput('uiElement', {
        elementType: ElementType.Layout,
        layoutSelector: 'row-layout',
        elements: [],
      });
      fixture.detectChanges();

      expect(elementRegistry.getLayout).toHaveBeenLastCalledWith('row-layout');
      expect(fixture.debugElement.query(By.directive(TestLayout))).toBeNull();
      expect(fixture.debugElement.query(By.directive(TestOtherLayout))).toBeTruthy();
    });
  });
});
