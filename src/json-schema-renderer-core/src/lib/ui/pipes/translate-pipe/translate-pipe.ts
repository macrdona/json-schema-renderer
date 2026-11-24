import { inject, Pipe, PipeTransform } from '@angular/core';
import { type Translatable } from '../../../domain/models';
import { TranslationService } from '../../../domain/services';

/**
 * Resolves a translatable value into display text using the provided translation service.
 *
 * Methods:
 * - `transform(value, languageCode)` (public): resolves a translatable value into display text
 *
 * @example
 * {{ uiElement().options?.label | translate: languageCode() }}
 */
@Pipe({
  name: 'translate',
})
export class TranslatePipe implements PipeTransform {
  private readonly translationService = inject(TranslationService);

  /**
   * Resolves a translatable value into display text for the given language.
   *
   * @param value - the translatable value to resolve
   * @param languageCode - the language code to resolve the translation for
   * @returns the resolved display text, or an empty string when the value is null or undefined
   * @see TranslationService
   */
  transform(value: Translatable | null | undefined, languageCode: string): string {
    if (value == null) {
      return '';
    }

    return this.translationService.resolve(value, languageCode);
  }
}
