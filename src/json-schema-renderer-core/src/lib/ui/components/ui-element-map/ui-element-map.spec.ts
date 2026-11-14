import { ChangeDetectionStrategy, Component, input, NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { type Mocked, vi } from 'vitest';
import {
  ContentElement,
  ControlElement,
  ElementType,
  LayoutElement,
  RenderType,
  UiSchema,
} from '../../../domain/models';
import { SystemConfigurationService } from '../../../domain/services';
import { ElementRegistryService } from '../../services/element-registry-service/element-registry-service';
import { UiContentMap } from '../ui-content-map/ui-content-map';
import { UiControlMap } from '../ui-control-map/ui-control-map';
import { UiLayoutMap } from '../ui-layout-map/ui-layout-map';
import { UiElementMap } from './ui-element-map';

@Component({
  selector: 'test-layout',
  template: '<div data-testid="layout">layout</div>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class TestLayout {
  readonly uiElement = input.required<UiSchema>();
}

@Component({
  selector: 'test-control',
  template: '<div data-testid="control">control</div>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class TestControl {
  readonly uiElement = input.required<UiSchema>();
}

@Component({
  selector: 'test-content',
  template: '<div data-testid="content">content</div>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class TestContent {
  readonly uiElement = input.required<UiSchema>();
}

describe('UiElementMapTests', () => {
  let fixture: ComponentFixture<UiElementMap>;
  let elementRegistry: Mocked<ElementRegistryService>;
  let systemConfigurationService: Mocked<SystemConfigurationService>;

  beforeEach(async () => {
    elementRegistry = {
      getLayout: vi.fn().mockReturnValue(TestLayout),
      getContent: vi.fn().mockReturnValue(TestContent),
      getFormControl: vi.fn().mockReturnValue(TestControl),
      getViewControl: vi.fn().mockReturnValue(TestControl),
    } as unknown as Mocked<ElementRegistryService>;
    systemConfigurationService = {
      getRenderType: vi.fn().mockReturnValue(RenderType.Form),
    } as unknown as Mocked<SystemConfigurationService>;

    await TestBed.configureTestingModule({
      imports: [UiElementMap, UiLayoutMap, UiControlMap, UiContentMap],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: ElementRegistryService, useValue: elementRegistry },
        { provide: SystemConfigurationService, useValue: systemConfigurationService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(UiElementMap);
  });

  describe('uiElement', () => {
    it('should render a layout through the layout map', () => {
      const uiElement: LayoutElement = {
        elementType: ElementType.Layout,
        layoutSelector: 'column-layout',
        elements: [],
      };

      fixture.componentRef.setInput('uiElement', uiElement);
      fixture.detectChanges();

      expect(elementRegistry.getLayout).toHaveBeenCalledWith('column-layout');
      expect(fixture.debugElement.query(By.css('[data-testid="layout"]'))).toBeTruthy();
    });

    it('should render a form control through the control map', () => {
      const uiElement: ControlElement = {
        elementType: ElementType.Control,
        controlId: 'name',
        controlSelector: 'text-input',
      };

      fixture.componentRef.setInput('uiElement', uiElement);
      fixture.detectChanges();

      expect(elementRegistry.getFormControl).toHaveBeenCalledWith('text-input');
      expect(fixture.debugElement.query(By.css('[data-testid="control"]'))).toBeTruthy();
    });

    it('should render a view control when the render type is view', () => {
      systemConfigurationService.getRenderType.mockReturnValue(RenderType.View);
      const uiElement: ControlElement = {
        elementType: ElementType.Control,
        controlId: 'name',
        controlSelector: 'read-only-card',
      };

      fixture.componentRef.setInput('uiElement', uiElement);
      fixture.detectChanges();

      expect(elementRegistry.getViewControl).toHaveBeenCalledWith('read-only-card');
      expect(fixture.debugElement.query(By.css('[data-testid="control"]'))).toBeTruthy();
    });

    it('should render content through the content map', () => {
      const uiElement: ContentElement = {
        elementType: ElementType.Content,
        contentSelector: 'paragraph',
      };

      fixture.componentRef.setInput('uiElement', uiElement);
      fixture.detectChanges();

      expect(elementRegistry.getContent).toHaveBeenCalledWith('paragraph');
      expect(fixture.debugElement.query(By.css('[data-testid="content"]'))).toBeTruthy();
    });
  });
});
