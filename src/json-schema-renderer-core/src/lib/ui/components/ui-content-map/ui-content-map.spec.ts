import { ChangeDetectionStrategy, Component, input, NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { type Mocked, vi } from 'vitest';
import { ContentElement, ElementType } from '../../../domain/models';
import { ElementRegistryService } from '../../services/element-registry-service/element-registry-service';
import { UiContentMap } from './ui-content-map';

@Component({
  selector: 'test-content',
  template: '<div data-testid="content">{{ uiElement().contentSelector }}</div>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class TestContent {
  readonly uiElement = input.required<ContentElement>();
}

@Component({
  selector: 'test-other-content',
  template: '<div data-testid="other-content">other</div>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class TestOtherContent {
  readonly uiElement = input.required<ContentElement>();
}

describe('UiContentMapTests', () => {
  let fixture: ComponentFixture<UiContentMap>;
  let elementRegistry: Mocked<ElementRegistryService>;

  beforeEach(async () => {
    elementRegistry = {
      getLayout: vi.fn(),
      getContent: vi.fn().mockReturnValue(TestContent),
      getFormControl: vi.fn(),
      getViewControl: vi.fn(),
    } as unknown as Mocked<ElementRegistryService>;

    await TestBed.configureTestingModule({
      imports: [UiContentMap],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [{ provide: ElementRegistryService, useValue: elementRegistry }],
    }).compileComponents();

    fixture = TestBed.createComponent(UiContentMap);
  });

  describe('uiElement', () => {
    it('should resolve the content component with the content selector', () => {
      const uiElement: ContentElement = {
        elementType: ElementType.Content,
        contentSelector: 'paragraph',
      };

      fixture.componentRef.setInput('uiElement', uiElement);
      fixture.detectChanges();

      expect(elementRegistry.getContent).toHaveBeenCalledWith('paragraph');
      expect(elementRegistry.getLayout).not.toHaveBeenCalled();
      expect(elementRegistry.getFormControl).not.toHaveBeenCalled();
      expect(elementRegistry.getViewControl).not.toHaveBeenCalled();
    });

    it('should render the resolved component and pass the element as input', () => {
      const uiElement: ContentElement = {
        elementType: ElementType.Content,
        contentSelector: 'paragraph',
      };

      fixture.componentRef.setInput('uiElement', uiElement);
      fixture.detectChanges();

      const rendered = fixture.debugElement.query(By.directive(TestContent));
      expect(rendered).toBeTruthy();
      expect(rendered.componentInstance.uiElement()).toBe(uiElement);
      expect(rendered.nativeElement.textContent).toBe('paragraph');
    });

    it('should render the component returned for the new selector when the element changes', () => {
      elementRegistry.getContent.mockImplementation(
        (selector: string) => (selector === 'paragraph' ? TestContent : TestOtherContent) as never,
      );
      fixture.componentRef.setInput('uiElement', {
        elementType: ElementType.Content,
        contentSelector: 'paragraph',
      });
      fixture.detectChanges();

      fixture.componentRef.setInput('uiElement', {
        elementType: ElementType.Content,
        contentSelector: 'heading',
      });
      fixture.detectChanges();

      expect(elementRegistry.getContent).toHaveBeenLastCalledWith('heading');
      expect(fixture.debugElement.query(By.directive(TestContent))).toBeNull();
      expect(fixture.debugElement.query(By.directive(TestOtherContent))).toBeTruthy();
    });
  });
});
