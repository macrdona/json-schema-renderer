import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  ControlElement,
  ControlReadyApi,
  CustomValidationError,
  ElementChangeApi,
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
import { AbstractKitSimpleFormControl } from './abstract-kit-simple-form-control';

const ControlId = 'name';

@Component({
  selector: 'test-kit-simple-form-control',
  template: `
    <span class="invalid">{{ isInvalid() }}</span>
    <span class="described">{{ describedBy() }}</span>
    <button type="button" class="focus" (click)="onFocus()"></button>
    <button type="button" class="blur" (click)="onBlur()"></button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class TestKitSimpleFormControl extends AbstractKitSimpleFormControl {
  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    properties: {},
  };
}

describe('AbstractKitSimpleFormControlTests', () => {
  let fixture: ComponentFixture<TestKitSimpleFormControl>;
  let formDataApi: Mocked<FormDataApi>;
  let events$: Subject<unknown>;
  let touched: boolean;

  const translationKey = (translation: string) => ({
    type: TranslatableType.TranslationKey,
    translation,
  });

  const error = (): CustomValidationError =>
    new CustomValidationError('required', translationKey('Required'));

  const text = (selector: string): string =>
    (fixture.nativeElement as HTMLElement).querySelector(selector)?.textContent ?? '';

  const click = (selector: string): void => {
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(selector)?.click();
    fixture.detectChanges();
  };

  const render = (options?: Record<string, unknown>): void => {
    const element: ControlElement = {
      elementType: ElementType.Control,
      controlId: ControlId,
      controlSelector: 'test-control',
      options,
    };
    fixture = TestBed.createComponent(TestKitSimpleFormControl);
    fixture.componentRef.setInput('uiElement', element);
    fixture.detectChanges();
  };

  const showErrors = (): void => {
    touched = true;
    formDataApi.getErrors.mockReturnValue([error()]);
    events$.next({ type: FormControlEventType.StatusChange });
    fixture.detectChanges();
  };

  beforeEach(async () => {
    touched = false;
    events$ = new Subject();
    formDataApi = {
      hasControl: vi.fn().mockReturnValue(true),
      getValue: vi.fn().mockReturnValue(null),
      getErrors: vi.fn().mockReturnValue([]),
      isInvalid: vi.fn().mockReturnValue(false),
      isTouched: vi.fn().mockImplementation(() => touched),
      isDisabled: vi.fn().mockReturnValue(false),
      events: vi.fn().mockReturnValue(events$),
      disable: vi.fn(),
      enable: vi.fn(),
      markAsTouched: vi.fn().mockImplementation(() => {
        touched = true;
      }),
      markAsUntouched: vi.fn().mockImplementation(() => {
        touched = false;
      }),
    } as unknown as Mocked<FormDataApi>;

    await TestBed.configureTestingModule({
      imports: [TestKitSimpleFormControl],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: FormDataApi, useValue: formDataApi },
        {
          provide: SchemaApi,
          useValue: {
            validateElementOptions: vi.fn(),
            getPropertySchema: vi.fn().mockReturnValue({ type: JsonSchemaType.String }),
          } as unknown as Mocked<SchemaApi>,
        },
        { provide: ControlReadyApi, useValue: { markReady: vi.fn() } },
        {
          provide: SystemConfigurationApi,
          useValue: {
            getInstanceId: vi.fn().mockReturnValue('instance-1'),
            getLanguageCode: vi.fn(),
          },
        },
        {
          provide: ElementChangeApi,
          useValue: { changes: vi.fn().mockReturnValue(new Subject()) },
        },
        {
          provide: LoggerApi,
          useValue: { debug: vi.fn(), error: vi.fn(), warn: vi.fn(), trace: vi.fn() },
        },
      ],
    }).compileComponents();
  });

  describe('isInvalid', () => {
    it('should stay valid before the control is touched', () => {
      render();
      formDataApi.getErrors.mockReturnValue([error()]);
      events$.next({ type: FormControlEventType.StatusChange });
      fixture.detectChanges();

      expect(text('.invalid')).toBe('false');
    });

    it('should display errors when the control is touched and blurred', () => {
      render();

      showErrors();

      expect(text('.invalid')).toBe('true');
    });
  });

  describe('onFocus', () => {
    it('should hide errors and mark the control untouched while it is edited', () => {
      render();
      showErrors();

      click('.focus');

      expect(formDataApi.markAsUntouched).toHaveBeenCalledWith(ControlId);
      expect(text('.invalid')).toBe('false');
    });
  });

  describe('onBlur', () => {
    it('should show errors and mark the control touched', () => {
      render();
      formDataApi.getErrors.mockReturnValue([error()]);
      showErrors();
      click('.focus');

      click('.blur');

      expect(formDataApi.markAsTouched).toHaveBeenCalledWith(ControlId);
      expect(text('.invalid')).toBe('true');
    });
  });

  describe('describedBy', () => {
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
        if (invalid) {
          showErrors();
        }

        expect(text('.described')).toBe(expected);
      },
    );
  });
});
