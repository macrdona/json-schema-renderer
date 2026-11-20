import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  ContentElement,
  ElementType,
  SchemaApi,
  SystemConfigurationApi,
  TranslatableType,
} from '@macrdona/json-schema-renderer-core';
import { type Mocked, vi } from 'vitest';
import { Paragraph } from './paragraph';

describe('ParagraphTests', () => {
  let fixture: ComponentFixture<Paragraph>;
  let schemaApi: Mocked<SchemaApi>;
  let systemConfigurationApi: Mocked<SystemConfigurationApi>;

  const translationKey = (translation: string) => ({
    type: TranslatableType.TranslationKey,
    translation,
  });

  const render = (options?: Record<string, unknown>): void => {
    const element: ContentElement = {
      elementType: ElementType.Content,
      contentSelector: Paragraph.contentSelector,
      options,
    };
    fixture = TestBed.createComponent(Paragraph);
    fixture.componentRef.setInput('uiElement', element);
    fixture.detectChanges();
  };

  const paragraphs = (): NodeListOf<HTMLParagraphElement> =>
    (fixture.nativeElement as HTMLElement).querySelectorAll('p');

  beforeEach(async () => {
    schemaApi = {
      validateElementOptions: vi.fn(),
    } as unknown as Mocked<SchemaApi>;
    systemConfigurationApi = {
      getLanguageCode: vi.fn().mockReturnValue('en'),
    } as unknown as Mocked<SystemConfigurationApi>;

    await TestBed.configureTestingModule({
      imports: [Paragraph],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: SchemaApi, useValue: schemaApi },
        { provide: SystemConfigurationApi, useValue: systemConfigurationApi },
      ],
    }).compileComponents();
  });

  it('should render an empty paragraph when no options are provided', () => {
    render();

    expect(paragraphs().length).toBe(1);
    expect(paragraphs()[0].textContent).toBe('');
  });

  it('should render an empty paragraph when the options are empty', () => {
    render({});

    expect(paragraphs()[0].textContent).toBe('');
  });

  it('should render the custom text', () => {
    render({ text: translationKey('Hello world') });

    expect(paragraphs()[0].textContent).toBe('Hello world');
  });

  it('should translate a TranslationObject using the current language', () => {
    systemConfigurationApi.getLanguageCode.mockReturnValue('es');
    render({
      text: {
        type: TranslatableType.TranslationObject,
        translation: { en: 'Help text', es: 'Texto de ayuda' },
      },
    });

    expect(paragraphs()[0].textContent).toBe('Texto de ayuda');
  });

  it('should render an empty paragraph when the translation is an empty string', () => {
    render({ text: translationKey('') });

    expect(paragraphs()[0].textContent).toBe('');
  });

  test.each([{ text: 5 }, { text: true }, { text: null }, { text: ['a'] }, { text: {} }])(
    'should render an empty paragraph for $text',
    ({ text }) => {
      render({ text });

      expect(paragraphs()[0].textContent).toBe('');
    },
  );

  it('should require text in the options schema', () => {
    render({ text: translationKey('Hello') });

    expect(fixture.componentInstance.optionsSchema.required).toEqual(['text']);
  });
});
