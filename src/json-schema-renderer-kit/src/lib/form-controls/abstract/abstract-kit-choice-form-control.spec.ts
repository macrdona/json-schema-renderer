import { ChangeDetectionStrategy, Component, NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  ControlElement,
  ControlReadyApi,
  ElementChangeApi,
  ElementType,
  FormDataApi,
  JsonSchema,
  JsonSchemaType,
  LoggerApi,
  SchemaApi,
  SystemConfigurationApi,
  TranslatableType,
  type Translatable,
} from '@macrdona/json-schema-renderer-core';
import { Subject, of } from 'rxjs';
import { type Mocked, vi } from 'vitest';
import { DataSourceApi } from '../../domain/services';
import { type DataSourceOptions } from '../../domain/models';
import { type KitChoice } from '../../shared';
import { AbstractKitChoiceFormControl, toKitChoices } from './abstract-kit-choice-form-control';
import { ChoiceSource, KitFormControlOption } from './kit-form-control-options';

const ControlId = 'country';

@Component({
  selector: 'test-kit-choice-form-control',
  template: `
    <span class="source">{{ choicesSource() }}</span>
    <ul>
      @for (choice of choices(); track choice.value) {
        <li [attr.data-value]="choice.value">{{ choiceLabel(choice) }}</li>
      }
    </ul>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class TestKitChoiceFormControl extends AbstractKitChoiceFormControl {
  readonly optionsSchema: JsonSchema = {
    type: JsonSchemaType.Object,
    properties: {},
  };

  replaceChoices(options: DataSourceOptions): void {
    this.setChoicesFromDataSource(options);
  }

  protected choiceLabel(choice: KitChoice): string {
    const label = choice.label;
    if (label.type === TranslatableType.TranslationKey) {
      return label.translation;
    }

    return label.translation['en'] ?? '';
  }
}

describe('AbstractKitChoiceFormControlTests', () => {
  let fixture: ComponentFixture<TestKitChoiceFormControl>;
  let formDataApi: Mocked<FormDataApi>;
  let schemaApi: Mocked<SchemaApi>;
  let dataSourceApi: Mocked<DataSourceApi>;
  let logger: { warn: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  const label = (translation: string): Translatable => ({
    type: TranslatableType.TranslationKey,
    translation,
  });

  const options = (...entries: readonly (readonly [string, string])[]): DataSourceOptions =>
    new Map(entries.map(([value, translation]) => [value, label(translation)]));

  const choiceValues = (): string[] =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('li')).map(
      (item) => item.getAttribute('data-value') ?? '',
    );

  const choiceLabels = (): string[] =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('li')).map(
      (item) => item.textContent ?? '',
    );

  const render = (elementOptions?: Record<string, unknown>, controlId = ControlId): void => {
    const element: ControlElement = {
      elementType: ElementType.Control,
      controlId,
      controlSelector: 'test-choice',
      options: elementOptions,
    };
    fixture = TestBed.createComponent(TestKitChoiceFormControl);
    fixture.componentRef.setInput('uiElement', element);
    fixture.detectChanges();
  };

  beforeEach(async () => {
    logger = { warn: vi.fn(), error: vi.fn() };
    formDataApi = {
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
      clearValue: vi.fn(),
    } as unknown as Mocked<FormDataApi>;
    schemaApi = {
      validateElementOptions: vi.fn(),
      getPropertySchema: vi.fn().mockReturnValue({ type: JsonSchemaType.String }),
    } as unknown as Mocked<SchemaApi>;
    dataSourceApi = {
      getAsync: vi.fn().mockReturnValue(undefined),
      getMulti: vi.fn(),
    } as unknown as Mocked<DataSourceApi>;

    await TestBed.configureTestingModule({
      imports: [TestKitChoiceFormControl],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: FormDataApi, useValue: formDataApi },
        { provide: SchemaApi, useValue: schemaApi },
        { provide: DataSourceApi, useValue: dataSourceApi },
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
          useValue: { debug: vi.fn(), error: logger.error, warn: logger.warn, trace: vi.fn() },
        },
      ],
    }).compileComponents();
  });

  describe('toKitChoices', () => {
    it('should keep the insertion order of the option map', () => {
      const result = toKitChoices(options(['pe', 'Peru'], ['cl', 'Chile']));

      expect(result).toEqual([
        { value: 'pe', label: label('Peru') },
        { value: 'cl', label: label('Chile') },
      ]);
    });

    it('should return an empty list for an empty map', () => {
      expect(toKitChoices(new Map())).toEqual([]);
    });
  });

  describe('choicesSource', () => {
    test.each([
      { source: undefined, expected: ChoiceSource.Async },
      { source: 'unknown', expected: ChoiceSource.Async },
      { source: ChoiceSource.Async, expected: ChoiceSource.Async },
      { source: ChoiceSource.Enum, expected: ChoiceSource.Enum },
      { source: ChoiceSource.Multi, expected: ChoiceSource.Multi },
    ])('should resolve $source to $expected', ({ source, expected }) => {
      render(source === undefined ? undefined : { [KitFormControlOption.ChoicesSource]: source });

      expect((fixture.nativeElement as HTMLElement).querySelector('.source')?.textContent).toBe(
        expected,
      );
    });
  });

  describe('choices', () => {
    it('should stay empty when no async data source is registered', () => {
      render();

      expect(dataSourceApi.getAsync).toHaveBeenCalledWith(ControlId);
      expect(choiceValues()).toEqual([]);
    });

    it('should load choices from the async data source', () => {
      dataSourceApi.getAsync.mockReturnValue(of(options(['pe', 'Peru'], ['cl', 'Chile'])));

      render();

      expect(choiceValues()).toEqual(['pe', 'cl']);
      expect(choiceLabels()).toEqual(['Peru', 'Chile']);
    });

    it('should keep a translation object label from the async data source', () => {
      dataSourceApi.getAsync.mockReturnValue(
        of(
          new Map([
            [
              'pe',
              {
                type: TranslatableType.TranslationObject,
                translation: { en: 'Peru', es: 'Perú' },
              },
            ],
          ]),
        ),
      );

      render();

      expect(choiceLabels()).toEqual(['Peru']);
    });

    it('should log and keep choices empty when the async data source fails', () => {
      const source$ = new Subject<DataSourceOptions>();
      dataSourceApi.getAsync.mockReturnValue(source$);
      render();

      source$.error(new Error('offline'));

      expect(logger.error).toHaveBeenCalledWith(
        'Failed to load choices from the async data source for control "country": offline',
      );
      expect(choiceValues()).toEqual([]);
    });

    it('should stringify a non-error failure from the async data source', () => {
      const source$ = new Subject<DataSourceOptions>();
      dataSourceApi.getAsync.mockReturnValue(source$);
      render();

      source$.error('offline');

      expect(logger.error).toHaveBeenCalledWith(
        'Failed to load choices from the async data source for control "country": offline',
      );
    });

    it('should leave choices empty for a multi data source until a subclass loads them', () => {
      render({ [KitFormControlOption.ChoicesSource]: ChoiceSource.Multi });

      expect(dataSourceApi.getAsync).not.toHaveBeenCalled();
      expect(choiceValues()).toEqual([]);
    });

    it('should stop applying async choices after the source changes', () => {
      const source$ = new Subject<DataSourceOptions>();
      dataSourceApi.getAsync.mockReturnValue(source$);
      schemaApi.getPropertySchema.mockReturnValue({
        type: JsonSchemaType.String,
        enum: ['pe'],
        enumNames: ['Peru'],
      });
      render();
      source$.next(options(['cl', 'Chile']));
      fixture.detectChanges();

      fixture.componentRef.setInput('uiElement', {
        elementType: ElementType.Control,
        controlId: ControlId,
        controlSelector: 'test-choice',
        options: { [KitFormControlOption.ChoicesSource]: ChoiceSource.Enum },
      });
      fixture.detectChanges();
      source$.next(options(['br', 'Brazil']));
      fixture.detectChanges();

      expect(choiceValues()).toEqual(['pe']);
    });

    it('should load the async source for the new control id', () => {
      dataSourceApi.getAsync.mockImplementation((controlId: string) =>
        controlId === 'region' ? of(options(['lima', 'Lima'])) : of(options(['pe', 'Peru'])),
      );
      render();

      fixture.componentRef.setInput('uiElement', {
        elementType: ElementType.Control,
        controlId: 'region',
        controlSelector: 'test-choice',
      });
      fixture.detectChanges();

      expect(choiceValues()).toEqual(['lima']);
    });
  });

  describe('loadChoicesFromSchemaEnum', () => {
    it('should pair enum values with enum names', () => {
      schemaApi.getPropertySchema.mockReturnValue({
        type: JsonSchemaType.String,
        enum: ['pe', 1],
        enumNames: ['Peru', 'One'],
      });

      render({ [KitFormControlOption.ChoicesSource]: ChoiceSource.Enum });

      expect(choiceValues()).toEqual(['pe', '1']);
      expect(choiceLabels()).toEqual(['Peru', 'One']);
      expect(logger.warn).not.toHaveBeenCalled();
    });

    it('should pair enum values from the items schema of an array property', () => {
      schemaApi.getPropertySchema.mockReturnValue({
        type: JsonSchemaType.Array,
        items: {
          type: JsonSchemaType.String,
          enum: ['pe', 'cl'],
          enumNames: ['Peru', 'Chile'],
        },
      });

      render({ [KitFormControlOption.ChoicesSource]: ChoiceSource.Enum });

      expect(choiceValues()).toEqual(['pe', 'cl']);
    });

    it('should warn and return no choices when enum and enum names differ in length', () => {
      schemaApi.getPropertySchema.mockReturnValue({
        type: JsonSchemaType.String,
        enum: ['pe', 'cl'],
        enumNames: ['Peru'],
      });

      render({ [KitFormControlOption.ChoicesSource]: ChoiceSource.Enum });

      expect(choiceValues()).toEqual([]);
      expect(logger.warn).toHaveBeenCalledWith(
        'Control "country" enum and enumNames must have the same length.',
      );
    });

    it('should warn and return no choices when the array items schema is missing', () => {
      schemaApi.getPropertySchema.mockReturnValue({ type: JsonSchemaType.Array });

      render({ [KitFormControlOption.ChoicesSource]: ChoiceSource.Enum });

      expect(choiceValues()).toEqual([]);
      expect(logger.warn).toHaveBeenCalledWith(
        'Control "country" enum and enumNames must have the same length.',
      );
    });
  });

  describe('setChoicesFromDataSource', () => {
    const renderMulti = (): void => {
      render({ [KitFormControlOption.ChoicesSource]: ChoiceSource.Multi });
    };

    test.each([
      { value: null },
      { value: undefined },
      { value: '' },
      { value: 'pe' },
      { value: [] },
      { value: ['pe', 'cl'] },
    ])('should keep the current value $value when it is still allowed', ({ value }) => {
      formDataApi.getValue.mockReturnValue(value);
      renderMulti();

      fixture.componentInstance.replaceChoices(options(['pe', 'Peru'], ['cl', 'Chile']));
      fixture.detectChanges();

      expect(formDataApi.clearValue).not.toHaveBeenCalled();
      expect(choiceValues()).toEqual(['pe', 'cl']);
    });

    test.each([{ value: 'br' }, { value: ['pe', 'br'] }, { value: ['pe', 1] }, { value: 1 }])(
      'should clear the current value $value when it is no longer allowed',
      ({ value }) => {
        formDataApi.getValue.mockReturnValue(value);
        renderMulti();

        fixture.componentInstance.replaceChoices(options(['pe', 'Peru'], ['cl', 'Chile']));
        fixture.detectChanges();

        expect(formDataApi.clearValue).toHaveBeenCalledWith(ControlId);
        expect(choiceValues()).toEqual(['pe', 'cl']);
      },
    );
  });
});
