import { inject, Injectable } from '@angular/core';
import { TranslatableType } from '../../constants';
import { type Translatable } from '../../models';

const EmptyString = '';

/**
 * Resolves translatable values into display text. Consumers can provide their own implementation (e.g. to integrate with
 * a translation library) by providing a class that extends this service. Defaults to {@link DefaultTranslationService}.
 */
@Injectable({
  providedIn: 'root',
  useFactory: () => inject(DefaultTranslationService),
})
export abstract class TranslationService {
  /**
   * Resolves a translatable value into display text for the given language.
   *
   * @param translatable - the translatable value to resolve
   * @param languageCode - the language code to resolve the translation for
   * @returns the resolved display text
   */
  abstract resolve(translatable: Translatable, languageCode: string): string;
}

/**
 * The default {@link TranslationService} implementation. Translation keys are returned as is, and translation objects
 * are resolved by their language code.
 */
@Injectable({ providedIn: 'root' })
export class DefaultTranslationService extends TranslationService {
  /**
   * Resolves a translatable value into display text for the given language. Translation keys are returned as is, and
   * translation objects return the entry for the language code, or an empty string when no entry exists.
   *
   * @param translatable - the translatable value to resolve
   * @param languageCode - the language code to resolve the translation for
   * @returns the resolved display text
   */
  override resolve(translatable: Translatable, languageCode: string): string {
    if (translatable.type === TranslatableType.TranslationKey) {
      return translatable.translation;
    }

    const localized = translatable.translation[languageCode];
    return typeof localized === 'string' ? localized : EmptyString;
  }
}
