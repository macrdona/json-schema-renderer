import { Injectable, NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, test } from 'vitest';
import { TranslatableType } from '../../constants';
import { JsonSchemaRendererError, type Translatable } from '../../models';
import { DefaultTranslationService, TranslationService } from './translation-service';

describe('DefaultTranslationServiceTests', () => {
  let service: DefaultTranslationService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
      providers: [DefaultTranslationService],
    }).compileComponents();

    service = TestBed.inject(DefaultTranslationService);
  });

  describe('resolve', () => {
    it('should return a TranslationKey value as-is', () => {
      const translatable: Translatable = {
        type: TranslatableType.TranslationKey,
        translation: 'form.firstName.placeholder',
      };

      expect(service.resolve(translatable, 'en')).toBe('form.firstName.placeholder');
    });

    it('should resolve a TranslationObject using the language code', () => {
      const translatable: Translatable = {
        type: TranslatableType.TranslationObject,
        translation: {
          en: 'First Name',
          es: 'Nombre',
        },
      };

      expect(service.resolve(translatable, 'es')).toBe('Nombre');
    });

    test.each([{ languageCode: 'fr' }, { languageCode: 'de' }])(
      'should throw when language code $languageCode is missing',
      ({ languageCode }) => {
        const translatable: Translatable = {
          type: TranslatableType.TranslationObject,
          translation: {
            en: 'First Name',
            es: 'Nombre',
          },
        };

        expect(() => service.resolve(translatable, languageCode)).toThrow(
          new JsonSchemaRendererError(`No translation found for language code "${languageCode}".`),
        );
      },
    );

    it('should throw when a TranslationObject has no translations', () => {
      const translatable: Translatable = {
        type: TranslatableType.TranslationObject,
        translation: {},
      };

      expect(() => service.resolve(translatable, 'en')).toThrow(
        new JsonSchemaRendererError('No translation found for language code "en".'),
      );
    });
  });
});

describe('TranslationServiceTests', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('should resolve TranslationService to DefaultTranslationService', async () => {
    await TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    const service = TestBed.inject(TranslationService);

    expect(service).toBeInstanceOf(DefaultTranslationService);
  });

  it('should allow consumers to override TranslationService', async () => {
    @Injectable()
    class CustomTranslationService extends TranslationService {
      override resolve(translatable: Translatable, _languageCode: string): string {
        return `custom:${translatable.type}`;
      }
    }

    await TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
    TestBed.overrideProvider(TranslationService, { useValue: new CustomTranslationService() });

    const service = TestBed.inject(TranslationService);
    const result = service.resolve(
      { type: TranslatableType.TranslationKey, translation: 'key' },
      'en',
    );

    expect(service).toBeInstanceOf(CustomTranslationService);
    expect(result).toBe(`custom:${TranslatableType.TranslationKey}`);
  });
});
