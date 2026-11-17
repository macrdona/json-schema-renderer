import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it, type Mocked, vi } from 'vitest';
import { TranslatableType } from '../../../domain/constants';
import { type Translatable } from '../../../domain/models';
import { TranslationService } from '../../../domain/services';
import { TranslatePipe } from './translate-pipe';

describe('TranslatePipeTests', () => {
  let translationService: Mocked<TranslationService>;
  let pipe: TranslatePipe;

  beforeEach(async () => {
    translationService = {
      resolve: vi.fn(),
    } as unknown as Mocked<TranslationService>;

    await TestBed.configureTestingModule({
      schemas: [NO_ERRORS_SCHEMA],
      providers: [TranslatePipe, { provide: TranslationService, useValue: translationService }],
    }).compileComponents();

    pipe = TestBed.inject(TranslatePipe);
  });

  describe('transform', () => {
    it('should return an empty string for null', () => {
      expect(pipe.transform(null, 'en')).toBe('');
    });

    it('should return an empty string for undefined', () => {
      expect(pipe.transform(undefined, 'en')).toBe('');
    });

    it('should delegate to TranslationService with the language code', () => {
      const translatable: Translatable = {
        type: TranslatableType.TranslationKey,
        translation: 'form.firstName.placeholder',
      };
      translationService.resolve.mockReturnValue('form.firstName.placeholder');

      const result = pipe.transform(translatable, 'en');

      expect(result).toBe('form.firstName.placeholder');
      expect(translationService.resolve).toHaveBeenCalledWith(translatable, 'en');
    });

    it('should delegate TranslationObject resolution with the language code', () => {
      const translatable: Translatable = {
        type: TranslatableType.TranslationObject,
        translation: { en: 'Required', es: 'Requerido' },
      };
      translationService.resolve.mockReturnValue('Requerido');

      const result = pipe.transform(translatable, 'es');

      expect(result).toBe('Requerido');
      expect(translationService.resolve).toHaveBeenCalledWith(translatable, 'es');
    });
  });
});
