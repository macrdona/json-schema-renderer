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
import { BulletList } from './bullet-list';

describe('BulletListTests', () => {
  let fixture: ComponentFixture<BulletList>;
  let schemaApi: Mocked<SchemaApi>;
  let systemConfigurationApi: Mocked<SystemConfigurationApi>;

  const translationKey = (translation: string) => ({
    type: TranslatableType.TranslationKey,
    translation,
  });

  const render = (options?: Record<string, unknown>): void => {
    const element: ContentElement = {
      elementType: ElementType.Content,
      contentSelector: BulletList.contentSelector,
      options,
    };
    fixture = TestBed.createComponent(BulletList);
    fixture.componentRef.setInput('uiElement', element);
    fixture.detectChanges();
  };

  const itemTexts = (): (string | null)[] =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('ul > li')).map(
      (item) => item.textContent,
    );

  beforeEach(async () => {
    schemaApi = {
      validateElementOptions: vi.fn(),
    } as unknown as Mocked<SchemaApi>;
    systemConfigurationApi = {
      getLanguageCode: vi.fn().mockReturnValue('en'),
    } as unknown as Mocked<SystemConfigurationApi>;

    await TestBed.configureTestingModule({
      imports: [BulletList],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: SchemaApi, useValue: schemaApi },
        { provide: SystemConfigurationApi, useValue: systemConfigurationApi },
      ],
    }).compileComponents();
  });

  it('should render an empty list when no options are provided', () => {
    render();

    expect(itemTexts()).toEqual([]);
  });

  it('should render an empty list when the options are empty', () => {
    render({});

    expect(itemTexts()).toEqual([]);
  });

  it('should render the custom items in order', () => {
    render({
      items: [translationKey('Alpha'), translationKey('Beta'), translationKey('Gamma')],
    });

    expect(itemTexts()).toEqual(['Alpha', 'Beta', 'Gamma']);
  });

  it('should translate items using the current language', () => {
    systemConfigurationApi.getLanguageCode.mockReturnValue('es');
    render({
      items: [
        {
          type: TranslatableType.TranslationObject,
          translation: { en: 'Review your details', es: 'Revise sus datos' },
        },
      ],
    });

    expect(itemTexts()).toEqual(['Revise sus datos']);
  });

  it('should render duplicate items', () => {
    render({ items: [translationKey('Same'), translationKey('Same')] });

    expect(itemTexts()).toEqual(['Same', 'Same']);
  });

  it('should render an empty list when the items array is empty', () => {
    render({ items: [] });

    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelectorAll('ul').length).toBe(1);
    expect(root.querySelectorAll('li').length).toBe(0);
  });

  test.each([
    { name: 'a string', items: 'Alpha' },
    { name: 'a number', items: 5 },
    { name: 'null', items: null },
    { name: 'an object', items: { 0: 'Alpha' } },
    { name: 'an array containing a number', items: [translationKey('Alpha'), 1] },
    { name: 'an array containing null', items: [translationKey('Alpha'), null] },
    { name: 'an array containing a string', items: ['Alpha'] },
  ])('should render an empty list for $name', ({ items }) => {
    render({ items });

    expect(itemTexts()).toEqual([]);
  });

  it('should require items in the options schema', () => {
    render({ items: [translationKey('Alpha')] });

    expect(fixture.componentInstance.optionsSchema.required).toEqual(['items']);
  });
});
