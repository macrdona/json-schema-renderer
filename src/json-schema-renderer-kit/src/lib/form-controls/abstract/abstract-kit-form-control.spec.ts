import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  ControlElement,
  ControlReadyApi,
  ElementChangeApi,
  ElementChangeEvent,
  ElementType,
  FormControlEventType,
  FormDataApi,
  JsonSchema,
  JsonSchemaType,
  LoggerApi,
  SchemaApi,
  SystemConfigurationApi,
  TranslatableType,
} from '@macrdona/json-schema-renderer-core';
import { Subject } from 'rxjs';
import { type Mocked, vi } from 'vitest';
import { ElementChange } from '../../constants';
import { ElementChangeState } from '../../domain/models';
import { ElementChangeStateService } from '../../domain/services';
import { JsonSchemaRendererKitError } from '../../errors';
import { AbstractKitFormControl } from './abstract-kit-form-control';

const InstanceId = 'instance-1';
const ControlId = 'name';

@Component({
  selector: 'test-kit-form-control',
  template: `
    <span class="control-id">{{ controlId() }}</span>
    <span class="help-id">{{ helpId() }}</span>
    <span class="error-id">{{ errorId() }}</span>
    <span class="label">{{ labelText() }}</span>
    <span class="help">{{ helpLabel() }}</span>
    <span class="disabled">{{ isDisabled() }}</span>
    <span class="described">{{ buildDescribedBy(describedInvalid()) }}</span>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[hidden]': 'isHidden()',
  },
})
class TestKitFormControl extends AbstractKitFormControl {
  static compatibleSchemaTypes: readonly JsonSchemaType[] = [JsonSchemaType.String];

  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    properties: {},
  };
  readonly describedInvalid = signal(false);
  protected override readonly compatibleSchemaTypes = TestKitFormControl.compatibleSchemaTypes;

  touch(onlySelf = false): void {
    this.markControlTouched(this.controlId(), onlySelf);
  }

  untouch(onlySelf = false): void {
    this.markControlUntouched(this.controlId(), onlySelf);
  }

  protected labelText(): string {
    const label = this.label();
    return label.type === TranslatableType.TranslationKey ? label.translation : '';
  }

  protected helpLabel(): string {
    const help = this.helpText();
    if (help === undefined || help.type !== TranslatableType.TranslationKey) {
      return '';
    }

    return help.translation;
  }
}

describe('AbstractKitFormControlTests', () => {
  let fixture: ComponentFixture<TestKitFormControl>;
  let formDataApi: Mocked<FormDataApi>;
  let schemaApi: Mocked<SchemaApi>;
  let systemConfigurationApi: Mocked<SystemConfigurationApi>;
  let elementChangeApi: Mocked<ElementChangeApi>;
  let elementChangeStateService: ElementChangeStateService;
  let events$: Subject<unknown>;
  let elementChanges$: Subject<ElementChangeEvent>;
  let logger: { warn: ReturnType<typeof vi.fn> };
  let disabled: boolean;

  const translationKey = (translation: string) => ({
    type: TranslatableType.TranslationKey,
    translation,
  });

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

  const disabledEvent = (conditionMet: boolean, bindingId = 5): ElementChangeEvent => ({
    controlId: ControlId,
    watchedField: null,
    conditionMet,
    change: ElementChange.Disabled,
    correlationId: 'corr-1',
    bindingId,
  });

  const text = (selector: string): string =>
    (fixture.nativeElement as HTMLElement).querySelector(selector)?.textContent ?? '';

  const render = (options?: Record<string, unknown>, controlId = ControlId): void => {
    const element: ControlElement = {
      elementType: ElementType.Control,
      controlId,
      controlSelector: 'test-control',
      options,
    };
    fixture = TestBed.createComponent(TestKitFormControl);
    fixture.componentRef.setInput('uiElement', element);
    fixture.detectChanges();
  };

  beforeEach(async () => {
    TestKitFormControl.compatibleSchemaTypes = [JsonSchemaType.String];
    disabled = false;
    events$ = new Subject();
    elementChanges$ = new Subject();
    logger = { warn: vi.fn() };
    formDataApi = {
      hasControl: vi.fn().mockReturnValue(true),
      getValue: vi.fn().mockReturnValue(null),
      getErrors: vi.fn().mockReturnValue([]),
      isInvalid: vi.fn().mockReturnValue(false),
      isTouched: vi.fn().mockReturnValue(false),
      isDisabled: vi.fn().mockImplementation(() => disabled),
      events: vi.fn().mockReturnValue(events$),
      disable: vi.fn().mockImplementation(() => {
        disabled = true;
      }),
      enable: vi.fn().mockImplementation(() => {
        disabled = false;
      }),
      markAsTouched: vi.fn(),
      markAsUntouched: vi.fn(),
      clearValue: vi.fn(),
    } as unknown as Mocked<FormDataApi>;
    schemaApi = {
      validateElementOptions: vi.fn(),
      getPropertySchema: vi.fn().mockReturnValue({ type: JsonSchemaType.String }),
    } as unknown as Mocked<SchemaApi>;
    systemConfigurationApi = {
      getInstanceId: vi.fn().mockReturnValue(InstanceId),
      getLanguageCode: vi.fn().mockReturnValue('en'),
    } as unknown as Mocked<SystemConfigurationApi>;
    elementChangeApi = {
      changes: vi.fn().mockReturnValue(elementChanges$),
    } as unknown as Mocked<ElementChangeApi>;

    await TestBed.configureTestingModule({
      imports: [TestKitFormControl],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: FormDataApi, useValue: formDataApi },
        { provide: SchemaApi, useValue: schemaApi },
        { provide: ControlReadyApi, useValue: { markReady: vi.fn() } },
        { provide: SystemConfigurationApi, useValue: systemConfigurationApi },
        { provide: ElementChangeApi, useValue: elementChangeApi },
        {
          provide: LoggerApi,
          useValue: { debug: vi.fn(), error: vi.fn(), warn: logger.warn, trace: vi.fn() },
        },
      ],
    }).compileComponents();

    elementChangeStateService = TestBed.inject(ElementChangeStateService);
  });

  describe('label', () => {
    it('should default the label to the control id', () => {
      render();

      expect(text('.label')).toBe(ControlId);
      expect(text('.control-id')).toBe(ControlId);
      expect(text('.help-id')).toBe(`${ControlId}-help`);
      expect(text('.error-id')).toBe(`${ControlId}-error`);
    });

    it('should use the label option when it is translatable', () => {
      render({ label: translationKey('Full name') });

      expect(text('.label')).toBe('Full name');
    });

    it('should fall back to the control id when the label option is not translatable', () => {
      render({ label: 'Full name' });

      expect(text('.label')).toBe(ControlId);
    });
  });

  describe('helpText', () => {
    it('should be empty when help text is not provided', () => {
      render();

      expect(text('.help')).toBe('');
    });

    it('should use the help text option when it is translatable', () => {
      render({ helpText: translationKey('Given name') });

      expect(text('.help')).toBe('Given name');
    });

    it('should ignore a help text option that is not translatable', () => {
      render({ helpText: 'Given name' });

      expect(text('.help')).toBe('');
    });
  });

  describe('validateSchemaTypeCompatibility', () => {
    test.each([
      { type: JsonSchemaType.String },
      { type: [JsonSchemaType.String, JsonSchemaType.Null] },
    ])('should accept schema type $type', ({ type }) => {
      schemaApi.getPropertySchema.mockReturnValue({ type });

      expect(() => render()).not.toThrow();
      expect(schemaApi.getPropertySchema).toHaveBeenCalledWith(ControlId);
    });

    it('should throw when the schema type is incompatible', () => {
      schemaApi.getPropertySchema.mockReturnValue({ type: JsonSchemaType.Boolean });

      expect(() => render()).toThrow(JsonSchemaRendererKitError);
      expect(() => render()).toThrow(
        '[json-schema-renderer-kit] Control "name" has schema type "boolean" which is incompatible with [string].',
      );
    });

    it('should throw when the schema type is missing', () => {
      schemaApi.getPropertySchema.mockReturnValue({});

      expect(() => render()).toThrow(
        '[json-schema-renderer-kit] Control "name" has schema type "undefined" which is incompatible with [string].',
      );
    });

    it('should skip the check when no compatible types are declared', () => {
      TestKitFormControl.compatibleSchemaTypes = [];
      schemaApi.getPropertySchema.mockReturnValue({ type: JsonSchemaType.Boolean });

      expect(() => render()).not.toThrow();
    });

    it('should check the schema again when the control id changes', () => {
      render();
      schemaApi.getPropertySchema.mockReturnValue({ type: JsonSchemaType.Boolean });

      fixture.componentRef.setInput('uiElement', {
        elementType: ElementType.Control,
        controlId: 'email',
        controlSelector: 'test-control',
      });

      expect(() => fixture.detectChanges()).toThrow(JsonSchemaRendererKitError);
      expect(schemaApi.getPropertySchema).toHaveBeenCalledWith('email');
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
      elementChanges$.next(disabledEvent(true, 2));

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
            { bindingId: 2, change: ElementChange.Disabled },
          ],
        },
      ]);
      subscription.unsubscribe();
    });

    it('should remove an entry when its condition is no longer met', () => {
      const published: ElementChangeState[] = [];
      const subscription = elementChangeStateService
        .changes()
        .subscribe((state) => published.push(state));
      render();

      elementChanges$.next(hiddenEvent(true, 1));
      elementChanges$.next(hiddenEvent(false, 1));

      expect(published[1]?.entries).toEqual([]);
      subscription.unsubscribe();
    });

    it('should ignore events for a different control', () => {
      render();

      elementChanges$.next(hiddenEvent(true, 1, 'other'));
      fixture.detectChanges();

      expect((fixture.nativeElement as HTMLElement).hidden).toBe(false);
      expect(formDataApi.disable).not.toHaveBeenCalled();
    });

    it('should hide and disable the control when a hidden change is met', () => {
      render();

      elementChanges$.next(hiddenEvent(true));
      fixture.detectChanges();

      expect((fixture.nativeElement as HTMLElement).hidden).toBe(true);
      expect(text('.disabled')).toBe('true');
      expect(formDataApi.disable).toHaveBeenCalledWith(ControlId);
      expect(formDataApi.clearValue).not.toHaveBeenCalled();
    });

    it('should keep the control hidden while another binding still hides it', () => {
      render();

      elementChanges$.next(hiddenEvent(true, 1));
      elementChanges$.next(hiddenEvent(true, 2));
      fixture.detectChanges();
      elementChanges$.next(hiddenEvent(false, 1));
      fixture.detectChanges();

      expect((fixture.nativeElement as HTMLElement).hidden).toBe(true);
      expect(formDataApi.enable).not.toHaveBeenCalled();
    });

    it('should show and enable the control when every hidden binding is cleared', () => {
      render();

      elementChanges$.next(hiddenEvent(true, 1));
      fixture.detectChanges();
      elementChanges$.next(hiddenEvent(false, 1));
      fixture.detectChanges();

      expect((fixture.nativeElement as HTMLElement).hidden).toBe(false);
      expect(text('.disabled')).toBe('false');
      expect(formDataApi.enable).toHaveBeenCalledWith(ControlId);
    });

    it('should disable the control without hiding it when a disabled change is met', () => {
      render();

      elementChanges$.next(disabledEvent(true));
      fixture.detectChanges();

      expect((fixture.nativeElement as HTMLElement).hidden).toBe(false);
      expect(text('.disabled')).toBe('true');
      expect(formDataApi.disable).toHaveBeenCalledWith(ControlId);
    });

    it('should not disable the control when it is already disabled', () => {
      render();
      formDataApi.disable(ControlId);
      formDataApi.disable.mockClear();

      elementChanges$.next(disabledEvent(true));
      fixture.detectChanges();

      expect(formDataApi.disable).not.toHaveBeenCalled();
    });

    it('should keep the control disabled after it is shown when a disabled change remains', () => {
      render();

      elementChanges$.next(disabledEvent(true));
      fixture.detectChanges();
      elementChanges$.next(hiddenEvent(true, 1));
      elementChanges$.next(hiddenEvent(false, 1));
      fixture.detectChanges();

      expect((fixture.nativeElement as HTMLElement).hidden).toBe(false);
      expect(text('.disabled')).toBe('true');
      expect(formDataApi.enable).not.toHaveBeenCalled();
    });

    it('should enable the control when every disabled reason is cleared', () => {
      render();

      elementChanges$.next(disabledEvent(true));
      fixture.detectChanges();
      elementChanges$.next(disabledEvent(false));
      fixture.detectChanges();

      expect(text('.disabled')).toBe('false');
      expect(formDataApi.enable).toHaveBeenCalledWith(ControlId);
    });

    it('should not enable the control when it is already enabled', () => {
      render();

      elementChanges$.next(disabledEvent(true));
      fixture.detectChanges();
      formDataApi.enable(ControlId);
      formDataApi.enable.mockClear();
      elementChanges$.next(disabledEvent(false));
      fixture.detectChanges();

      expect(formDataApi.enable).not.toHaveBeenCalled();
    });

    it('should enable a control that starts disabled when no element change disables it', () => {
      formDataApi.disable(ControlId);
      formDataApi.enable.mockClear();

      render();

      expect(formDataApi.enable).toHaveBeenCalledWith(ControlId);
    });

    it('should reflect a disabled state that comes from the form api', () => {
      render();

      formDataApi.disable(ControlId);
      events$.next({ type: FormControlEventType.StatusChange });
      fixture.detectChanges();

      expect((fixture.nativeElement as HTMLElement).hidden).toBe(false);
      expect(text('.disabled')).toBe('true');
    });
  });

  describe('onFormSubmit', () => {
    it('should mark the control as touched', () => {
      render();

      events$.next({ type: FormControlEventType.FormSubmit });

      expect(formDataApi.markAsTouched).toHaveBeenCalledWith(ControlId);
      expect(logger.warn).not.toHaveBeenCalled();
    });

    it('should warn when the control is hidden', () => {
      render();

      elementChanges$.next(hiddenEvent(true));
      events$.next({ type: FormControlEventType.FormSubmit });

      expect(formDataApi.markAsTouched).toHaveBeenCalledWith(ControlId);
      expect(logger.warn).toHaveBeenCalledWith('Control "name" is hidden on form submit.');
    });

    it('should ignore control events other than form submit', () => {
      render();

      events$.next({ type: FormControlEventType.ValueChange, value: 'Ada' });

      expect(formDataApi.markAsTouched).not.toHaveBeenCalled();
      expect(logger.warn).not.toHaveBeenCalled();
    });
  });

  describe('markControlTouched', () => {
    it('should mark the control and its ancestors', () => {
      render();

      fixture.componentInstance.touch();

      expect(formDataApi.markAsTouched).toHaveBeenCalledWith(ControlId);
    });

    it('should mark only the control when onlySelf is set', () => {
      render();

      fixture.componentInstance.touch(true);

      expect(formDataApi.markAsTouched).toHaveBeenCalledWith(ControlId, true);
    });
  });

  describe('markControlUntouched', () => {
    it('should mark the control and its ancestors untouched', () => {
      render();

      fixture.componentInstance.untouch();

      expect(formDataApi.markAsUntouched).toHaveBeenCalledWith(ControlId);
    });

    it('should mark only the control untouched when onlySelf is set', () => {
      render();

      fixture.componentInstance.untouch(true);

      expect(formDataApi.markAsUntouched).toHaveBeenCalledWith(ControlId, true);
    });
  });

  describe('buildDescribedBy', () => {
    test.each([
      { helpText: undefined, invalid: false, expected: '' },
      { helpText: translationKey('Help'), invalid: false, expected: `${ControlId}-help` },
      { helpText: undefined, invalid: true, expected: `${ControlId}-error` },
      {
        helpText: translationKey('Help'),
        invalid: true,
        expected: `${ControlId}-help ${ControlId}-error`,
      },
    ])(
      'should describe the control as $expected when helpText is $helpText and invalid is $invalid',
      ({ helpText, invalid, expected }) => {
        render(helpText === undefined ? undefined : { helpText });
        fixture.componentInstance.describedInvalid.set(invalid);
        fixture.detectChanges();

        expect(text('.described')).toBe(expected);
      },
    );
  });
});
