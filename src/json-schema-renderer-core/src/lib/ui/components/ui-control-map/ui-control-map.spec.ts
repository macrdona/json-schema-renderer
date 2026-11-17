import { ChangeDetectionStrategy, Component, input, NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { type Mocked, vi } from 'vitest';
import { ControlElement, ElementType, RenderType } from '../../../domain/models';
import { SystemConfigurationService } from '../../../domain/services';
import { ElementRegistryService } from '../../services/element-registry-service/element-registry-service';
import { UiControlMap } from './ui-control-map';

@Component({
  selector: 'test-form-control',
  template: '<div data-testid="form-control">{{ uiElement().controlSelector }}</div>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class TestFormControl {
  readonly uiElement = input.required<ControlElement>();
}

@Component({
  selector: 'test-view-control',
  template: '<div data-testid="view-control">{{ uiElement().controlSelector }}</div>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class TestViewControl {
  readonly uiElement = input.required<ControlElement>();
}

describe('UiControlMapTests', () => {
  let fixture: ComponentFixture<UiControlMap>;
  let elementRegistry: Mocked<ElementRegistryService>;
  let systemConfigurationService: Mocked<SystemConfigurationService>;

  const uiElement: ControlElement = {
    elementType: ElementType.Control,
    controlId: 'name',
    controlSelector: 'text-input',
  };

  beforeEach(async () => {
    elementRegistry = {
      getLayout: vi.fn(),
      getContent: vi.fn(),
      getFormControl: vi.fn().mockReturnValue(TestFormControl),
      getViewControl: vi.fn().mockReturnValue(TestViewControl),
    } as unknown as Mocked<ElementRegistryService>;
    systemConfigurationService = {
      getRenderType: vi.fn().mockReturnValue(RenderType.Form),
    } as unknown as Mocked<SystemConfigurationService>;

    await TestBed.configureTestingModule({
      imports: [UiControlMap],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: ElementRegistryService, useValue: elementRegistry },
        { provide: SystemConfigurationService, useValue: systemConfigurationService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(UiControlMap);
  });

  describe('uiElement', () => {
    test.each([
      {
        renderType: RenderType.Form,
        called: 'getFormControl' as const,
        notCalled: 'getViewControl' as const,
        component: TestFormControl,
        otherComponent: TestViewControl,
      },
      {
        renderType: RenderType.View,
        called: 'getViewControl' as const,
        notCalled: 'getFormControl' as const,
        component: TestViewControl,
        otherComponent: TestFormControl,
      },
    ])(
      'should resolve the control through $called when the render type is $renderType',
      ({ renderType, called, notCalled, component, otherComponent }) => {
        systemConfigurationService.getRenderType.mockReturnValue(renderType);

        fixture.componentRef.setInput('uiElement', uiElement);
        fixture.detectChanges();

        expect(elementRegistry[called]).toHaveBeenCalledWith('text-input');
        expect(elementRegistry[notCalled]).not.toHaveBeenCalled();
        expect(elementRegistry.getLayout).not.toHaveBeenCalled();
        expect(elementRegistry.getContent).not.toHaveBeenCalled();
        expect(fixture.debugElement.query(By.directive(component))).toBeTruthy();
        expect(fixture.debugElement.query(By.directive(otherComponent))).toBeNull();
      },
    );

    test.each([
      { renderType: RenderType.Form, component: TestFormControl },
      { renderType: RenderType.View, component: TestViewControl },
    ])(
      'should pass the element as input to the $renderType control',
      ({ renderType, component }) => {
        systemConfigurationService.getRenderType.mockReturnValue(renderType);

        fixture.componentRef.setInput('uiElement', uiElement);
        fixture.detectChanges();

        const rendered = fixture.debugElement.query(By.directive(component));
        expect(rendered.componentInstance.uiElement()).toBe(uiElement);
        expect(rendered.nativeElement.textContent).toBe('text-input');
      },
    );

    it('should resolve the control for the new selector when the element changes', () => {
      elementRegistry.getFormControl.mockImplementation(
        (selector: string) =>
          (selector === 'text-input' ? TestFormControl : TestViewControl) as never,
      );
      fixture.componentRef.setInput('uiElement', uiElement);
      fixture.detectChanges();

      fixture.componentRef.setInput('uiElement', { ...uiElement, controlSelector: 'select' });
      fixture.detectChanges();

      expect(elementRegistry.getFormControl).toHaveBeenLastCalledWith('select');
      expect(fixture.debugElement.query(By.directive(TestFormControl))).toBeNull();
      expect(fixture.debugElement.query(By.directive(TestViewControl))).toBeTruthy();
    });
  });
});
