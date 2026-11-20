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
import { StatusKind } from '../../shared';
import { StatusIcon } from './status-icon';

describe('StatusIconTests', () => {
  let fixture: ComponentFixture<StatusIcon>;
  let schemaApi: Mocked<SchemaApi>;
  let systemConfigurationApi: Mocked<SystemConfigurationApi>;

  const translationKey = (translation: string) => ({
    type: TranslatableType.TranslationKey,
    translation,
  });

  const textClasses = ['text-info', 'text-warning', 'text-success', 'text-danger'];

  const render = (options?: Record<string, unknown>): void => {
    const element: ContentElement = {
      elementType: ElementType.Content,
      contentSelector: StatusIcon.contentSelector,
      options,
    };
    fixture = TestBed.createComponent(StatusIcon);
    fixture.componentRef.setInput('uiElement', element);
    fixture.detectChanges();
  };

  const query = <T extends Element>(selector: string): T | null =>
    (fixture.nativeElement as HTMLElement).querySelector<T>(selector);

  const appliedTextClasses = (): string[] => {
    const classList = query('.status-msg')?.classList;
    return textClasses.filter((name) => classList?.contains(name));
  };

  beforeEach(async () => {
    schemaApi = {
      validateElementOptions: vi.fn(),
    } as unknown as Mocked<SchemaApi>;
    systemConfigurationApi = {
      getLanguageCode: vi.fn().mockReturnValue('en'),
    } as unknown as Mocked<SystemConfigurationApi>;

    await TestBed.configureTestingModule({
      imports: [StatusIcon],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: SchemaApi, useValue: schemaApi },
        { provide: SystemConfigurationApi, useValue: systemConfigurationApi },
      ],
    }).compileComponents();
  });

  it('should default to the info kind with an empty message when no options are provided', () => {
    render();

    expect(appliedTextClasses()).toEqual(['text-info']);
    expect(query('.status-msg span')?.textContent).toBe('');
  });

  test.each([
    { kind: StatusKind.Info, textClass: 'text-info' },
    { kind: StatusKind.Warning, textClass: 'text-warning' },
    { kind: StatusKind.Success, textClass: 'text-success' },
    { kind: StatusKind.Error, textClass: 'text-danger' },
  ])('should apply only the $textClass class for the $kind kind', ({ kind, textClass }) => {
    render({ kind });

    expect(appliedTextClasses()).toEqual([textClass]);
  });

  test.each([{ kind: 'unknown' }, { kind: '' }, { kind: 3 }, { kind: null }])(
    'should fall back to the info kind for $kind',
    ({ kind }) => {
      render({ kind });

      expect(appliedTextClasses()).toEqual(['text-info']);
    },
  );

  it('should render the message', () => {
    render({ kind: StatusKind.Success, message: translationKey('Saved successfully') });

    expect(query('.status-msg span')?.textContent).toBe('Saved successfully');
  });

  it('should translate the message using the current language', () => {
    systemConfigurationApi.getLanguageCode.mockReturnValue('es');
    render({
      message: {
        type: TranslatableType.TranslationObject,
        translation: {
          en: 'Draft changes stay on this page only.',
          es: 'Los cambios en borrador permanecen solo en esta página.',
        },
      },
    });

    expect(query('.status-msg span')?.textContent).toBe(
      'Los cambios en borrador permanecen solo en esta página.',
    );
  });

  test.each([{ message: 5 }, { message: null }, { message: ['a'] }])(
    'should render an empty message for $message',
    ({ message }) => {
      render({ message });

      expect(query('.status-msg span')?.textContent).toBe('');
    },
  );

  it('should render a decorative glyph next to the message', () => {
    render({ kind: StatusKind.Error, message: translationKey('Failed') });

    const glyph = query('.status-msg svg');
    expect(glyph?.getAttribute('aria-hidden')).toBe('true');
    expect(glyph?.querySelector('path')?.getAttribute('d')).toBe(
      'm7.25 7.25 5.5 5.5m0-5.5-5.5 5.5',
    );
  });
});
