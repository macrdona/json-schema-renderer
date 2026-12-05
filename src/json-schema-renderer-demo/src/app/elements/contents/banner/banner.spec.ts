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
import { Banner, BannerVariant } from './banner';

describe('BannerTests', () => {
  let fixture: ComponentFixture<Banner>;
  let schemaApi: Mocked<SchemaApi>;
  let systemConfigurationApi: Mocked<SystemConfigurationApi>;

  const translationKey = (translation: string) => ({
    type: TranslatableType.TranslationKey,
    translation,
  });

  const glyphMarkers = {
    info: 'M10 9v5',
    warning: 'M10 2.75 18 16.5H2Z',
    success: 'm6.5 10.25 2.5 2.5 4.5-5',
    error: 'm7.25 7.25 5.5 5.5m0-5.5-5.5 5.5',
  };

  const render = (options?: Record<string, unknown>): void => {
    const element: ContentElement = {
      elementType: ElementType.Content,
      contentSelector: Banner.contentSelector,
      options,
    };
    fixture = TestBed.createComponent(Banner);
    fixture.componentRef.setInput('uiElement', element);
    fixture.detectChanges();
  };

  const query = <T extends Element>(selector: string): T | null =>
    (fixture.nativeElement as HTMLElement).querySelector<T>(selector);

  const glyphPaths = (): (string | null)[] =>
    Array.from(query('svg')?.querySelectorAll('path') ?? []).map((path) => path.getAttribute('d'));

  beforeEach(async () => {
    schemaApi = {
      validateElementOptions: vi.fn(),
    } as unknown as Mocked<SchemaApi>;
    systemConfigurationApi = {
      getLanguageCode: vi.fn().mockReturnValue('en'),
    } as unknown as Mocked<SystemConfigurationApi>;

    await TestBed.configureTestingModule({
      imports: [Banner],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: SchemaApi, useValue: schemaApi },
        { provide: SystemConfigurationApi, useValue: systemConfigurationApi },
      ],
    }).compileComponents();
  });

  it('should default to the info variant when no options are provided', () => {
    render();

    const alert = query('.alert');
    expect(alert?.classList.contains('alert-info')).toBe(true);
    expect(alert?.getAttribute('role')).toBe('status');
    expect(glyphPaths()).toContain(glyphMarkers.info);
  });

  test.each(Object.values(BannerVariant))('should apply the alert-%s class', (variant) => {
    render({ variant });

    const alert = query('.alert');
    expect(alert?.classList.contains(`alert-${variant}`)).toBe(true);
  });

  test.each([{ variant: 'unknown' }, { variant: '' }, { variant: 1 }, { variant: null }])(
    'should fall back to the info variant for $variant',
    ({ variant }) => {
      render({ variant });

      expect(query('.alert')?.classList.contains('alert-info')).toBe(true);
      expect(query('.alert')?.className).not.toContain('alert-unknown');
    },
  );

  test.each([
    { variant: BannerVariant.Info, glyph: glyphMarkers.info },
    { variant: BannerVariant.Warning, glyph: glyphMarkers.warning },
    { variant: BannerVariant.Success, glyph: glyphMarkers.success },
    { variant: BannerVariant.Danger, glyph: glyphMarkers.error },
  ])('should render the matching glyph for the $variant variant', ({ variant, glyph }) => {
    render({ variant });

    expect(glyphPaths()).toContain(glyph);
  });

  test.each([
    { variant: BannerVariant.Info, role: 'status' },
    { variant: BannerVariant.Success, role: 'status' },
    { variant: BannerVariant.Warning, role: 'alert' },
    { variant: BannerVariant.Danger, role: 'alert' },
  ])('should use the $role role for the $variant variant', ({ variant, role }) => {
    render({ variant });

    expect(query('.alert')?.getAttribute('role')).toBe(role);
  });

  it('should render the title and message when provided', () => {
    render({ title: translationKey('Careful'), message: translationKey('Details here') });

    expect(query('.alert-heading')?.textContent?.trim()).toBe('Careful');
    expect(query('.alert-body p')?.textContent?.trim()).toBe('Details here');
  });

  it('should translate title and message using the current language', () => {
    systemConfigurationApi.getLanguageCode.mockReturnValue('es');
    render({
      title: {
        type: TranslatableType.TranslationObject,
        translation: { en: 'Translations demo', es: 'Demostración de traducciones' },
      },
      message: {
        type: TranslatableType.TranslationObject,
        translation: { en: 'Details here', es: 'Detalles aquí' },
      },
    });

    expect(query('.alert-heading')?.textContent?.trim()).toBe('Demostración de traducciones');
    expect(query('.alert-body p')?.textContent?.trim()).toBe('Detalles aquí');
  });

  test.each([
    { name: 'no options', options: undefined },
    { name: 'an empty title', options: { title: '' } },
    { name: 'a non-string title', options: { title: 5 } },
  ])('should not render the title for $name', ({ options }) => {
    render(options);

    expect(query('.alert-heading')).toBeNull();
  });

  test.each([
    { name: 'no options', options: undefined },
    { name: 'an empty message', options: { message: '' } },
    { name: 'a non-string message', options: { message: 5 } },
  ])('should not render the message for $name', ({ options }) => {
    render(options);

    expect(query('.alert-body p')).toBeNull();
  });

  it('should render only the title when the message is empty', () => {
    render({ title: translationKey('Heads up'), message: '' });

    expect(query('.alert-heading')?.textContent?.trim()).toBe('Heads up');
    expect(query('.alert-body p')).toBeNull();
  });

  it('should render only the message when the title is empty', () => {
    render({ title: '', message: translationKey('Only message') });

    expect(query('.alert-heading')).toBeNull();
    expect(query('.alert-body p')?.textContent?.trim()).toBe('Only message');
  });

  it('should require title and message in the options schema', () => {
    render({ title: translationKey('Careful'), message: translationKey('Details') });

    expect(fixture.componentInstance.optionsSchema.required).toEqual(['title', 'message']);
  });

  it('should render the status glyph as a decorative icon', () => {
    render({ variant: BannerVariant.Warning });

    expect(query('svg')?.getAttribute('aria-hidden')).toBe('true');
  });
});
