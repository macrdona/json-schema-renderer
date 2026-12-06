import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  ControlElement,
  ControlReadyApi,
  ElementChangeApi,
  ElementChangeEvent,
  ElementType,
  JsonSchema,
  JsonSchemaType,
  SchemaApi,
  SystemConfigurationApi,
  ViewDataApi,
} from '@macrdona/json-schema-renderer-core';
import { Subject } from 'rxjs';
import { type Mocked, vi } from 'vitest';
import { ElementChange } from '../../constants';
import { ElementChangeState } from '../../domain/models';
import { ElementChangeStateService } from '../../domain/services';
import { JsonSchemaRendererKitError } from '../../errors';
import { AbstractKitViewControl } from './abstract-kit-view-control';

const InstanceId = 'instance-1';
const ControlId = 'account';

@Component({
  selector: 'test-kit-view-control',
  template: '<span class="hidden">{{ isHidden() }}</span>',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[hidden]': 'isHidden()',
  },
})
class TestKitViewControl extends AbstractKitViewControl {
  static compatibleSchemaTypes: readonly JsonSchemaType[] = [JsonSchemaType.Object];

  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    properties: {},
  };
  protected override readonly compatibleSchemaTypes = TestKitViewControl.compatibleSchemaTypes;
}

describe('AbstractKitViewControlTests', () => {
  let fixture: ComponentFixture<TestKitViewControl>;
  let schemaApi: Mocked<SchemaApi>;
  let elementChanges$: Subject<ElementChangeEvent>;
  let elementChangeStateService: ElementChangeStateService;

  const hiddenEvent = (
    conditionMet: boolean,
    bindingId = 1,
    controlId = ControlId,
  ): ElementChangeEvent => ({
    controlId,
    watchedField: null,
    conditionMet,
    change: ElementChange.Hidden,
    correlationId: 'corr-1',
    bindingId,
  });

  const render = (controlId = ControlId): void => {
    const element: ControlElement = {
      elementType: ElementType.Control,
      controlId,
      controlSelector: 'test-view',
    };
    fixture = TestBed.createComponent(TestKitViewControl);
    fixture.componentRef.setInput('uiElement', element);
    fixture.detectChanges();
  };

  beforeEach(async () => {
    TestKitViewControl.compatibleSchemaTypes = [JsonSchemaType.Object];
    elementChanges$ = new Subject();
    schemaApi = {
      validateElementOptions: vi.fn(),
      getPropertySchema: vi.fn().mockReturnValue({ type: JsonSchemaType.Object }),
    } as unknown as Mocked<SchemaApi>;

    await TestBed.configureTestingModule({
      imports: [TestKitViewControl],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: ViewDataApi, useValue: { getValue: vi.fn() } },
        { provide: SchemaApi, useValue: schemaApi },
        { provide: ControlReadyApi, useValue: { markReady: vi.fn() } },
        {
          provide: SystemConfigurationApi,
          useValue: {
            getInstanceId: vi.fn().mockReturnValue(InstanceId),
            getLanguageCode: vi.fn().mockReturnValue('en'),
          } as unknown as Mocked<SystemConfigurationApi>,
        },
        {
          provide: ElementChangeApi,
          useValue: { changes: vi.fn().mockReturnValue(elementChanges$) },
        },
      ],
    }).compileComponents();

    elementChangeStateService = TestBed.inject(ElementChangeStateService);
  });

  describe('validateSchemaTypeCompatibility', () => {
    it('should accept a compatible schema type', () => {
      expect(() => render()).not.toThrow();
      expect(schemaApi.getPropertySchema).toHaveBeenCalledWith(ControlId);
    });

    it('should accept a nullable compatible schema type', () => {
      schemaApi.getPropertySchema.mockReturnValue({
        type: [JsonSchemaType.Object, JsonSchemaType.Null],
      });

      expect(() => render()).not.toThrow();
    });

    it('should throw when the schema type is incompatible', () => {
      schemaApi.getPropertySchema.mockReturnValue({ type: JsonSchemaType.String });

      expect(() => render()).toThrow(JsonSchemaRendererKitError);
      expect(() => render()).toThrow(
        '[json-schema-renderer-kit] Control "account" has schema type "string" which is incompatible with [object].',
      );
    });

    it('should skip the check when no compatible types are declared', () => {
      TestKitViewControl.compatibleSchemaTypes = [];
      schemaApi.getPropertySchema.mockReturnValue({ type: JsonSchemaType.String });

      expect(() => render()).not.toThrow();
    });

    it('should check the schema again when the control id changes', () => {
      render();
      schemaApi.getPropertySchema.mockReturnValue({ type: JsonSchemaType.String });

      fixture.componentRef.setInput('uiElement', {
        elementType: ElementType.Control,
        controlId: 'owner',
        controlSelector: 'test-view',
      });

      expect(() => fixture.detectChanges()).toThrow(JsonSchemaRendererKitError);
      expect(schemaApi.getPropertySchema).toHaveBeenCalledWith('owner');
    });
  });

  describe('onElementChange', () => {
    it('should publish the updated entries for this control', () => {
      const published: ElementChangeState[] = [];
      const subscription = elementChangeStateService
        .changes()
        .subscribe((state) => published.push(state));
      render();

      elementChanges$.next(hiddenEvent(true, 1));
      elementChanges$.next(hiddenEvent(true, 2));

      expect(published).toEqual([
        {
          instanceId: InstanceId,
          elementId: ControlId,
          entries: [{ bindingId: 1, change: ElementChange.Hidden }],
        },
        {
          instanceId: InstanceId,
          elementId: ControlId,
          entries: [
            { bindingId: 1, change: ElementChange.Hidden },
            { bindingId: 2, change: ElementChange.Hidden },
          ],
        },
      ]);
      subscription.unsubscribe();
    });

    it('should ignore events for a different control', () => {
      const published: ElementChangeState[] = [];
      const subscription = elementChangeStateService
        .changes()
        .subscribe((state) => published.push(state));
      render();

      elementChanges$.next(hiddenEvent(true, 1, 'other'));
      fixture.detectChanges();

      expect(published).toEqual([]);
      expect((fixture.nativeElement as HTMLElement).hidden).toBe(false);
      subscription.unsubscribe();
    });
  });

  describe('isHidden', () => {
    it('should hide the control without destroying it when a hidden change is met', () => {
      render();

      elementChanges$.next(hiddenEvent(true));
      fixture.detectChanges();

      const host = fixture.nativeElement as HTMLElement;
      expect(host.hidden).toBe(true);
      expect(host.querySelector('.hidden')?.textContent).toBe('true');
    });

    it('should keep the control hidden while another binding still hides it', () => {
      render();

      elementChanges$.next(hiddenEvent(true, 1));
      elementChanges$.next(hiddenEvent(true, 2));
      elementChanges$.next(hiddenEvent(false, 1));
      fixture.detectChanges();

      expect((fixture.nativeElement as HTMLElement).hidden).toBe(true);
    });

    it('should show the control when every hidden binding is cleared', () => {
      render();

      elementChanges$.next(hiddenEvent(true, 1));
      elementChanges$.next(hiddenEvent(false, 1));
      fixture.detectChanges();

      expect((fixture.nativeElement as HTMLElement).hidden).toBe(false);
    });
  });
});
