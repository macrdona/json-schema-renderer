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
import { Headings } from './headings';

describe('HeadingsTests', () => {
  let fixture: ComponentFixture<Headings>;
  let schemaApi: Mocked<SchemaApi>;
  let systemConfigurationApi: Mocked<SystemConfigurationApi>;

  const translationKey = (translation: string) => ({
    type: TranslatableType.TranslationKey,
    translation,
  });

  const render = (options?: Record<string, unknown>): void => {
    const element: ContentElement = {
      elementType: ElementType.Content,
      contentSelector: Headings.contentSelector,
      options,
    };
    fixture = TestBed.createComponent(Headings);
    fixture.componentRef.setInput('uiElement', element);
    fixture.detectChanges();
  };

  const headingTags = (): string[] =>
    Array.from((fixture.nativeElement as HTMLElement).children).map((child) =>
      child.tagName.toLowerCase(),
    );

  const query = <T extends Element>(selector: string): T | null =>
    (fixture.nativeElement as HTMLElement).querySelector<T>(selector);

  beforeEach(async () => {
    schemaApi = {
      validateElementOptions: vi.fn(),
    } as unknown as Mocked<SchemaApi>;
    systemConfigurationApi = {
      getLanguageCode: vi.fn().mockReturnValue('en'),
    } as unknown as Mocked<SystemConfigurationApi>;

    await TestBed.configureTestingModule({
      imports: [Headings],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: SchemaApi, useValue: schemaApi },
        { provide: SystemConfigurationApi, useValue: systemConfigurationApi },
      ],
    }).compileComponents();
  });

  it('should render an empty h2 when no options are provided', () => {
    render();

    expect(headingTags()).toEqual(['h2']);
    expect(query('h2')?.textContent).toBe('');
  });

  test.each([
    { level: 1, tag: 'h1' },
    { level: 2, tag: 'h2' },
    { level: 3, tag: 'h3' },
    { level: 4, tag: 'h4' },
    { level: 5, tag: 'h5' },
    { level: 6, tag: 'h6' },
  ])('should render an $tag for level $level', ({ level, tag }) => {
    render({ level, text: translationKey('Title') });

    expect(headingTags()).toEqual([tag]);
  });

  test.each([
    { level: 0, tag: 'h1' },
    { level: -3, tag: 'h1' },
    { level: 7, tag: 'h6' },
    { level: 99, tag: 'h6' },
  ])('should clamp the out of range level $level to $tag', ({ level, tag }) => {
    render({ level, text: translationKey('Title') });

    expect(headingTags()).toEqual([tag]);
  });

  test.each([
    { name: 'a fractional level', level: 3.5 },
    { name: 'a string level', level: '3' },
    { name: 'a null level', level: null },
    { name: 'a NaN level', level: Number.NaN },
  ])('should fall back to an h2 for $name', ({ level }) => {
    render({ level, text: translationKey('Title') });

    expect(headingTags()).toEqual(['h2']);
  });

  it('should render the custom text', () => {
    render({ level: 4, text: translationKey('Custom title') });

    expect(query('h4')?.textContent).toBe('Custom title');
  });

  it('should translate a TranslationObject using the current language', () => {
    systemConfigurationApi.getLanguageCode.mockReturnValue('es');
    render({
      text: {
        type: TranslatableType.TranslationObject,
        translation: { en: 'Contact details', es: 'Datos de contacto' },
      },
    });

    expect(query('h2')?.textContent).toBe('Datos de contacto');
  });

  it('should render an empty heading when the translation is an empty string', () => {
    render({ text: translationKey('') });

    expect(query('h2')?.textContent).toBe('');
  });

  test.each([{ text: 5 }, { text: null }, { text: ['a'] }])(
    'should render an empty heading for $text',
    ({ text }) => {
      render({ text });

      expect(query('h2')?.textContent).toBe('');
    },
  );

  it('should require text in the options schema', () => {
    render({ text: translationKey('Title') });

    expect(fixture.componentInstance.optionsSchema.required).toEqual(['text']);
  });
});
